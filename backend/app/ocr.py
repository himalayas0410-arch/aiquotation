# -*- coding: utf-8 -*-
import re
import pdfplumber
import fitz  # PyMuPDF
import os
import json
import logging
from typing import Dict, Any, List
from app.config import settings

logger = logging.getLogger("app.ocr")

# Setup Tesseract path on Windows if it exists
try:
    import pytesseract
    from PIL import Image
    tess_path = r"C:\Program Files\Tesseract-OCR\tesseract.exe"
    if os.path.exists(tess_path):
        pytesseract.pytesseract.tesseract_cmd = tess_path
except ImportError:
    pytesseract = None

GSTIN_REGEX = r"\b[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}\b"
EMAIL_REGEX = r"\b[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}\b"
PHONE_REGEX = r"\b(?:\+91[\-\s]?)?[0-9]{4,5}[\-\s]?[0-9]{4,6}\b"

def extract_image_text(image_path: str) -> str:
    """Runs Tesseract OCR on a local image file."""
    if pytesseract is None:
        logger.warning("pytesseract is not installed or available.")
        return ""
    try:
        img = Image.open(image_path)
        return pytesseract.image_to_string(img)
    except Exception as e:
        logger.error(f"Failed to OCR image: {e}")
        return ""

def extract_scanned_pdf_text(pdf_path: str) -> str:
    """Renders PDF pages to images and runs Tesseract OCR on each page."""
    if pytesseract is None:
        logger.warning("pytesseract is not installed. Scanned PDF fallback skipped.")
        return ""
    
    text_runs = []
    try:
        doc = fitz.open(pdf_path)
        for page in doc:
            pix = page.get_pixmap(dpi=150)
            temp_img_path = f"{pdf_path}_page_{page.number}.png"
            pix.save(temp_img_path)
            
            # OCR the page image
            page_text = extract_image_text(temp_img_path)
            text_runs.append(f"\n--- Page {page.number + 1} (OCR) ---\n" + page_text)
            
            # Clean up temp file
            if os.path.exists(temp_img_path):
                os.remove(temp_img_path)
        return "\n".join(text_runs)
    except Exception as e:
        logger.error(f"Failed to extract scanned PDF text: {e}")
        return ""

def extract_pdf_data(file_path: str) -> Dict[str, Any]:
    """
    Layout-aware extraction from PDF. Uses pdfplumber to pull out 
    text and structured tables from the document.
    """
    raw_text = ""
    tables_found = []
    
    with pdfplumber.open(file_path) as pdf:
        for page_idx, page in enumerate(pdf.pages):
            # Extract page text
            page_text = page.extract_text() or ""
            raw_text += f"\n--- Page {page_idx + 1} ---\n" + page_text
            
            # Extract layout tables
            extracted_tables = page.extract_tables()
            for table in extracted_tables:
                if table:
                    tables_found.append(table)

    # Clean text helper
    lines = [line.strip() for line in raw_text.split("\n") if line.strip()]
    cleaned_text = "\n".join(lines)

    # Check if scanned (very little text extracted)
    scanned_warning = False
    if not cleaned_text.strip() or len(cleaned_text.strip()) < 150:
        scanned_warning = True
        logger.info("PDF appears to be scanned. Running PyMuPDF image rendering + Tesseract OCR...")
        ocr_text = extract_scanned_pdf_text(file_path)
        if ocr_text.strip():
            raw_text = ocr_text
            lines = [line.strip() for line in raw_text.split("\n") if line.strip()]
            cleaned_text = "\n".join(lines)

    # 1. Regex metadata matching
    gstins = re.findall(GSTIN_REGEX, raw_text)
    emails = re.findall(EMAIL_REGEX, raw_text)
    phones = re.findall(PHONE_REGEX, raw_text)

    gstin = gstins[0] if gstins else None
    email = emails[0] if emails else None
    phone = phones[0] if phones else None

    # Guess Customer Name
    customer_name = "Extracted Customer"
    address_lines = []
    
    # Heuristic to extract header details
    lower_lines = [line.lower() for line in lines[:15]]
    for idx, line in enumerate(lower_lines):
        if "to," in line or "to:" in line or "m/s" in line or "customer" in line or "client" in line or "buyer" in line:
            # Look at next lines for name & address
            for offset in range(1, 5):
                if idx + offset < len(lines):
                    cand = lines[idx + offset]
                    if cand and not any(kwd in cand.lower() for kwd in ["invoice", "quotation", "gstin", "date", "phone"]):
                        if customer_name == "Extracted Customer":
                            customer_name = cand
                        else:
                            address_lines.append(cand)
            break

    if customer_name == "Extracted Customer" and len(lines) > 2:
        customer_name = lines[2]

    customer_address = ", ".join(address_lines) if address_lines else None

    # 2. Table Column Matching (Layout-Aware)
    parsed_items = []
    
    for tbl in tables_found:
        if len(tbl) < 2:  # Needs at least a header and a row
            continue
            
        header = [str(cell).lower().strip() if cell else "" for cell in tbl[0]]
        
        # Try to identify column indices
        name_idx, qty_idx, rate_idx, hsn_idx, gst_idx = -1, -1, -1, -1, -1
        desc_idx = -1
        
        for col_idx, col_name in enumerate(header):
            if any(k in col_name for k in ["product", "item", "particulars", "description", "name"]):
                if name_idx == -1:
                    name_idx = col_idx
                else:
                    desc_idx = col_idx
            elif any(k in col_name for k in ["qty", "quantity"]):
                qty_idx = col_idx
            elif any(k in col_name for k in ["rate", "price", "unit cost", "unit rate"]):
                rate_idx = col_idx
            elif any(k in col_name for k in ["hsn", "sac"]):
                hsn_idx = col_idx
            elif any(k in col_name for k in ["gst", "tax %", "cgst", "sgst"]):
                gst_idx = col_idx

        if name_idx == -1:
            name_idx = 0  # default to first column

        for row in tbl[1:]:
            if not row or not any(row):
                continue
                
            p_name = str(row[name_idx]).strip() if name_idx < len(row) and row[name_idx] else ""
            if not p_name or p_name.lower() in ["total", "subtotal", "grand total"]:
                continue
                
            p_desc = str(row[desc_idx]).strip() if (desc_idx != -1 and desc_idx < len(row) and row[desc_idx]) else ""
            
            qty = 1.0
            unit_rate = 0.0
            hsn = ""
            gst_val = 18.0

            if qty_idx != -1 and qty_idx < len(row) and row[qty_idx]:
                try:
                    qty_str = re.sub(r"[^\d\.]", "", str(row[qty_idx]))
                    qty = float(qty_str) if qty_str else 1.0
                except ValueError:
                    pass
                    
            if rate_idx != -1 and rate_idx < len(row) and row[rate_idx]:
                try:
                    rate_str = re.sub(r"[^\d\.]", "", str(row[rate_idx]))
                    unit_rate = float(rate_str) if rate_str else 0.0
                except ValueError:
                    pass

            if hsn_idx != -1 and hsn_idx < len(row) and row[hsn_idx]:
                hsn = str(row[hsn_idx]).strip()

            if gst_idx != -1 and gst_idx < len(row) and row[gst_idx]:
                try:
                    gst_str = re.sub(r"[^\d\.]", "", str(row[gst_idx]))
                    gst_val = float(gst_str) if gst_str else 18.0
                except ValueError:
                    pass

            parsed_items.append({
                "product_name": p_name,
                "technical_description": p_desc or p_name,
                "hsn_sac": hsn,
                "qty": qty,
                "unit": "Nos",
                "unit_rate": unit_rate,
                "gst_percentage": gst_val
            })

    return {
        "customer": {
            "name": customer_name,
            "address": customer_address or "Extracted Address Details",
            "gstin": gstin or "",
            "phone": phone or "",
            "email": email or ""
        },
        "items": parsed_items,
        "raw_text": cleaned_text,
        "is_scanned": scanned_warning
    }
