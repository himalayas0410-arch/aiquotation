from fastapi import APIRouter, Depends, HTTPException, UploadFile, File, status
from sqlalchemy.orm import Session
from app.database import get_db
from app import schemas, crud, auth, models, ocr, matching
from app.config import settings
from app.agents.extraction_agent import extract_document_data_with_ai
from app.agents.matching_agent import match_product_with_ai
import os
import uuid
import re
import openpyxl
from typing import Dict, Any, List

router = APIRouter(
    prefix="/ocr",
    tags=["ocr"]
)

# Upload directory
UPLOAD_DIR = settings.UPLOAD_DIR
os.makedirs(UPLOAD_DIR, exist_ok=True)

def detect_excel_sheets_and_headers(file_path: str):
    wb = openpyxl.load_workbook(file_path, read_only=True, data_only=True)
    sheets = wb.sheetnames
    
    # Heuristics keywords for selected sheet
    keywords = {"particulars", "description", "qty", "quantity", "rate", "price", "amount", "gst", "tax", "hsn"}
    selected_sheet = sheets[0]
    max_matches = -1
    
    sheet_data = {}
    
    for sheet_name in sheets:
        try:
            sheet = wb[sheet_name]
            rows_to_check = []
            # Look at first 15 rows for header identification
            for row in sheet.iter_rows(max_row=15, values_only=True):
                if row and any(row):
                    rows_to_check.append(row)
        except Exception:
            continue
            
        best_row_headers = []
        best_row_matches = 0
        best_row_index = -1
        
        for idx, row in enumerate(rows_to_check):
            matches = 0
            row_headers = []
            for cell in row:
                if cell is not None:
                    cell_str = str(cell).lower().strip()
                    row_headers.append(str(cell))
                    if any(k in cell_str for k in keywords):
                        matches += 1
            if matches > best_row_matches:
                best_row_matches = matches
                best_row_headers = row_headers
                best_row_index = idx
                
        if best_row_matches > max_matches:
            max_matches = best_row_matches
            selected_sheet = sheet_name
            
        sheet_data[sheet_name] = {
            "headers": best_row_headers or [f"Col {i}" for i in range(1, 10)],
            "header_row_index": best_row_index if best_row_index != -1 else 0
        }
        
    return sheets, selected_sheet, sheet_data

def suggest_column_mapping(headers: List[str]) -> Dict[str, str]:
    mapping = {
        "product_name": "",
        "qty": "",
        "unit_rate": "",
        "gst_percentage": "",
        "hsn_sac": ""
    }
    
    mapped_indices = set()
    
    def find_best_header(candidates):
        for idx, h in enumerate(headers):
            if idx in mapped_indices:
                continue
            h_clean = h.lower().strip()
            if any(c in h_clean for c in candidates):
                mapped_indices.add(idx)
                return h
        return ""
        
    mapping["product_name"] = find_best_header(["product name", "item description", "particulars", "description", "item name", "name", "desc"])
    if not mapping["product_name"] and headers:
        mapping["product_name"] = headers[0]
        mapped_indices.add(0)
        
    mapping["qty"] = find_best_header(["qty", "quantity", "qty req", "quantity requested", "quantity req", "nos", "units", "count"])
    mapping["unit_rate"] = find_best_header(["unit rate", "rate", "unit price", "price", "unit cost", "cost", "basic price"])
    mapping["gst_percentage"] = find_best_header(["gst %", "gst percentage", "gst rate", "tax", "tax %", "tax percentage"])
    mapping["hsn_sac"] = find_best_header(["hsn", "sac", "hsn/sac", "hsn code", "sac code"])
    
    return mapping

def parse_excel_with_mapping(file_path: str, sheet_name: str, mapping: Dict[str, str]):
    wb = openpyxl.load_workbook(file_path, read_only=True, data_only=True)
    if sheet_name not in wb.sheetnames:
        raise ValueError(f"Sheet {sheet_name} not found in workbook.")
        
    sheet = wb[sheet_name]
    
    prod_header = mapping.get("product_name")
    header_row_idx = 1
    headers = []
    
    # Scan first 20 rows to locate header row
    for r_idx, row in enumerate(sheet.iter_rows(max_row=20, values_only=True), 1):
        if row and any(str(cell).strip() == prod_header for cell in row if cell is not None):
            header_row_idx = r_idx
            headers = [str(c).strip() if c is not None else "" for c in row]
            break
            
    if not headers:
        for row in sheet.iter_rows(max_row=1, values_only=True):
            headers = [str(c).strip() if c is not None else "" for c in row]
            
    col_indices = {}
    for key, header_name in mapping.items():
        if header_name in headers:
            col_indices[key] = headers.index(header_name)
        else:
            col_indices[key] = -1
            
    extracted_items = []
    
    for row in sheet.iter_rows(min_row=header_row_idx + 1, values_only=True):
        if not row or not any(row):
            continue
            
        p_idx = col_indices.get("product_name", -1)
        if p_idx == -1 or p_idx >= len(row) or row[p_idx] is None:
            continue
            
        p_name = str(row[p_idx]).strip()
        if not p_name or p_name.lower() in ["total", "subtotal", "grand total", "total amount", "taxable value"]:
            continue
            
        qty = 1.0
        unit_rate = 0.0
        hsn = ""
        gst_val = 18.0
        
        q_idx = col_indices.get("qty", -1)
        if q_idx != -1 and q_idx < len(row) and row[q_idx] is not None:
            try:
                qty_str = re.sub(r"[^\d\.]", "", str(row[q_idx]))
                qty = float(qty_str) if qty_str else 1.0
            except ValueError:
                pass
                
        r_idx_col = col_indices.get("unit_rate", -1)
        if r_idx_col != -1 and r_idx_col < len(row) and row[r_idx_col] is not None:
            try:
                rate_str = re.sub(r"[^\d\.]", "", str(row[r_idx_col]))
                unit_rate = float(rate_str) if rate_str else 0.0
            except ValueError:
                pass
                
        h_idx = col_indices.get("hsn_sac", -1)
        if h_idx != -1 and h_idx < len(row) and row[h_idx] is not None:
            hsn = str(row[h_idx]).strip()
            
        g_idx = col_indices.get("gst_percentage", -1)
        if g_idx != -1 and g_idx < len(row) and row[g_idx] is not None:
            try:
                gst_str = re.sub(r"[^\d\.]", "", str(row[g_idx]))
                gst_val = float(gst_str) if gst_str else 18.0
            except ValueError:
                pass
                
        extracted_items.append({
            "product_name": p_name,
            "technical_description": p_name,
            "hsn_sac": hsn,
            "qty": qty,
            "unit": "Nos",
            "unit_rate": unit_rate,
            "gst_percentage": gst_val
        })
        
    return extracted_items


@router.post("/upload")
async def upload_document(
    file: UploadFile = File(...),
    db: Session = Depends(get_db),
    current_user: models.User = Depends(auth.get_current_user)
):
    """
    Unified analysis endpoint. Accepts PDF/Images (OCR) or Excel/CSV (Tabular).
    - PDF/Images: Returns ExtractionReviewResponse
    - Excel/CSV: Returns ExcelAnalysisResponse
    """
    file_ext = os.path.splitext(file.filename)[1].lower()
    if file_ext not in [".pdf", ".docx", ".xlsx", ".xls", ".csv", ".png", ".jpg", ".jpeg"]:
        raise HTTPException(status_code=400, detail="Unsupported file format.")

    safe_filename = f"{uuid.uuid4()}{file_ext}"
    file_path = os.path.join(UPLOAD_DIR, safe_filename)
    
    try:
        contents = await file.read()
        with open(file_path, "wb") as f:
            f.write(contents)
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to save file: {str(e)}")

    # Audit log
    crud.create_audit_log(
        db,
        action="upload_document",
        details=f"Uploaded and analyzing file: {file.filename} as {safe_filename}."
    )

    # 1. Excel / CSV pipeline
    if file_ext in [".xlsx", ".xls", ".csv"]:
        try:
            sheets, selected_sheet, sheet_data = detect_excel_sheets_and_headers(file_path)
            headers = sheet_data[selected_sheet]["headers"]
            suggested = suggest_column_mapping(headers)
            
            # Read first 15 rows as preview dataset
            wb = openpyxl.load_workbook(file_path, read_only=True, data_only=True)
            sheet = wb[selected_sheet]
            raw_rows = []
            for row in sheet.iter_rows(max_row=20, values_only=True):
                if row and any(row):
                    raw_rows.append([str(c) if c is not None else "" for c in row])
            
            return {
                "file_type": "excel_csv",
                "filename": safe_filename,
                "sheets": sheets,
                "selected_sheet": selected_sheet,
                "headers": headers,
                "suggested_mapping": suggested,
                "raw_rows": raw_rows
            }
        except Exception as e:
            raise HTTPException(status_code=500, detail=f"Failed to analyze Excel: {str(e)}")

    # 2. PDF / Image OCR pipeline
    try:
        extraction = {
            "customer": {"name": "Extracted Customer", "address": "", "gstin": "", "phone": "", "email": ""},
            "items": [],
            "is_scanned": False,
            "raw_text": ""
        }
        
        if file_ext == ".pdf":
            extraction = ocr.extract_pdf_data(file_path)
        else:
            extraction["is_scanned"] = True
            extraction["raw_text"] = ocr.extract_image_text(file_path)
            
        # If it is scanned or an image, use the AI Extraction Agent to structure the OCR raw text
        if extraction.get("is_scanned", False) and extraction.get("raw_text", "").strip():
            ai_data = await extract_document_data_with_ai(extraction["raw_text"], settings.OLLAMA_MODEL)
            if ai_data.get("customer"):
                extraction["customer"] = ai_data["customer"]
            if ai_data.get("items"):
                extraction["items"] = ai_data["items"]
            
        review_items = []
        for item in extraction.get("items", []):
            raw_name = item.get("product_name", "")
            qty = float(item.get("qty", 1.0))
            gst_percentage = float(item.get("gst_percentage", 18.0))
            unit_rate = float(item.get("unit_rate", 0.0))
            
            # 1. Deterministic/fuzzy lookup
            match_res = matching.match_single_product(raw_name, db)
            
            # 2. AI Product Matching Agent fallback if low confidence or not matched
            if not match_res["matched"] or match_res["score"] < 0.85:
                ai_match = await match_product_with_ai(raw_name, db, settings.OLLAMA_MODEL)
                if ai_match["matched"]:
                    match_res = ai_match
            
            if match_res["matched"]:
                review_items.append({
                    "raw_name": raw_name,
                    "matched_product_id": match_res["product_id"],
                    "matched_name": match_res["name"],
                    "confidence": round(match_res["score"] * 100, 1),
                    "qty": qty,
                    "unit_rate": unit_rate if unit_rate > 0 else match_res["unit_rate"],
                    "gst_percentage": gst_percentage,
                    "hsn_sac": match_res["hsn"] or item.get("hsn_sac", ""),
                    "technical_description": match_res["technical_description"],
                    "ignored": False
                })
            else:
                review_items.append({
                    "raw_name": raw_name,
                    "matched_product_id": None,
                    "matched_name": None,
                    "confidence": round(match_res["score"] * 100, 1),
                    "qty": qty,
                    "unit_rate": unit_rate,
                    "gst_percentage": gst_percentage,
                    "hsn_sac": item.get("hsn_sac", ""),
                    "technical_description": item.get("technical_description") or raw_name,
                    "ignored": False
                })
                
        return {
            "file_type": "pdf_image",
            "filename": safe_filename,
            "customer": extraction["customer"],
            "items": review_items,
            "is_scanned": extraction.get("is_scanned", False)
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to process OCR: {str(e)}")


@router.post("/process-excel-mapping")
async def process_excel_mapping(
    req: schemas.ExcelMappingRequest,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(auth.get_current_user)
):
    """
    Parses and matches products on a selected Excel sheet using a user-approved column mapping.
    Returns ExtractionReviewResponse.
    """
    file_path = os.path.join(UPLOAD_DIR, req.filename)
    if not os.path.exists(file_path):
        raise HTTPException(status_code=404, detail="Uploaded file context not found.")
        
    try:
        extracted = parse_excel_with_mapping(file_path, req.sheet_name, req.column_mapping)
        
        review_items = []
        for item in extracted:
            raw_name = item.get("product_name", "")
            qty = float(item.get("qty", 1.0))
            gst_percentage = float(item.get("gst_percentage", 18.0))
            unit_rate = float(item.get("unit_rate", 0.0))
            
            # 1. Deterministic/fuzzy lookup
            match_res = matching.match_single_product(raw_name, db)
            
            # 2. AI Product Matching Agent fallback if low confidence or not matched
            if not match_res["matched"] or match_res["score"] < 0.85:
                ai_match = await match_product_with_ai(raw_name, db, settings.OLLAMA_MODEL)
                if ai_match["matched"]:
                    match_res = ai_match
            
            if match_res["matched"]:
                review_items.append({
                    "raw_name": raw_name,
                    "matched_product_id": match_res["product_id"],
                    "matched_name": match_res["name"],
                    "confidence": round(match_res["score"] * 100, 1),
                    "qty": qty,
                    "unit_rate": unit_rate if unit_rate > 0 else match_res["unit_rate"],
                    "gst_percentage": gst_percentage,
                    "hsn_sac": match_res["hsn"] or item.get("hsn_sac", ""),
                    "technical_description": match_res["technical_description"],
                    "ignored": False
                })
            else:
                review_items.append({
                    "raw_name": raw_name,
                    "matched_product_id": None,
                    "matched_name": None,
                    "confidence": round(match_res["score"] * 100, 1),
                    "qty": qty,
                    "unit_rate": unit_rate,
                    "gst_percentage": gst_percentage,
                    "hsn_sac": item.get("hsn_sac", ""),
                    "technical_description": item.get("technical_description") or raw_name,
                    "ignored": False
                })
                
        return {
            "file_type": "excel_csv",
            "filename": req.filename,
            "customer": {"name": "Extracted Customer", "address": "", "gstin": "", "phone": "", "email": ""},
            "items": review_items
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to process sheet mappings: {str(e)}")


@router.post("/process-local-file")
async def process_local_file(
    req: schemas.LocalFileProcessRequest,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(auth.get_current_user)
):
    """
    Directly processes a local file path (from file associations or local double-clicks).
    """
    if not os.path.exists(req.file_path):
        raise HTTPException(status_code=404, detail="Local file not found on disk.")
        
    file_ext = os.path.splitext(req.file_path)[1].lower()
    if file_ext not in [".pdf", ".docx", ".xlsx", ".xls", ".csv", ".png", ".jpg", ".jpeg"]:
        raise HTTPException(status_code=400, detail="Unsupported file format.")

    safe_filename = f"{uuid.uuid4()}{file_ext}"
    dest_path = os.path.join(UPLOAD_DIR, safe_filename)
    
    try:
        import shutil
        shutil.copy2(req.file_path, dest_path)
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to copy local file: {str(e)}")

    # Audit log
    crud.create_audit_log(
        db,
        action="process_local_file",
        details=f"Processing local file: {req.file_path} copied to {safe_filename}."
    )

    # 1. Excel / CSV pipeline
    if file_ext in [".xlsx", ".xls", ".csv"]:
        try:
            sheets, selected_sheet, sheet_data = detect_excel_sheets_and_headers(dest_path)
            headers = sheet_data[selected_sheet]["headers"]
            suggested = suggest_column_mapping(headers)
            
            # Read first 15 rows as preview dataset
            wb = openpyxl.load_workbook(dest_path, read_only=True, data_only=True)
            sheet = wb[selected_sheet]
            raw_rows = []
            for row in sheet.iter_rows(max_row=20, values_only=True):
                if row and any(row):
                    raw_rows.append([str(c) if c is not None else "" for c in row])
            
            return {
                "file_type": "excel_csv",
                "filename": safe_filename,
                "sheets": sheets,
                "selected_sheet": selected_sheet,
                "headers": headers,
                "suggested_mapping": suggested,
                "raw_rows": raw_rows
            }
        except Exception as e:
            raise HTTPException(status_code=500, detail=f"Failed to analyze Excel: {str(e)}")

    # 2. PDF / Image OCR pipeline
    try:
        extraction = {
            "customer": {"name": "Extracted Customer", "address": "", "gstin": "", "phone": "", "email": ""},
            "items": [],
            "is_scanned": False,
            "raw_text": ""
        }
        
        if file_ext == ".pdf":
            extraction = ocr.extract_pdf_data(dest_path)
        else:
            extraction["is_scanned"] = True
            extraction["raw_text"] = ocr.extract_image_text(dest_path)
            
        # If it is scanned or an image, use the AI Extraction Agent to structure the OCR raw text
        if extraction.get("is_scanned", False) and extraction.get("raw_text", "").strip():
            ai_data = await extract_document_data_with_ai(extraction["raw_text"], settings.OLLAMA_MODEL)
            if ai_data.get("customer"):
                extraction["customer"] = ai_data["customer"]
            if ai_data.get("items"):
                extraction["items"] = ai_data["items"]
            
        review_items = []
        for item in extraction.get("items", []):
            raw_name = item.get("product_name", "")
            qty = float(item.get("qty", 1.0))
            gst_percentage = float(item.get("gst_percentage", 18.0))
            unit_rate = float(item.get("unit_rate", 0.0))
            
            # 1. Deterministic/fuzzy lookup
            match_res = matching.match_single_product(raw_name, db)
            
            # 2. AI Product Matching Agent fallback if low confidence or not matched
            if not match_res["matched"] or match_res["score"] < 0.85:
                ai_match = await match_product_with_ai(raw_name, db, settings.OLLAMA_MODEL)
                if ai_match["matched"]:
                    match_res = ai_match
            
            if match_res["matched"]:
                review_items.append({
                    "raw_name": raw_name,
                    "matched_product_id": match_res["product_id"],
                    "matched_name": match_res["name"],
                    "confidence": round(match_res["score"] * 100, 1),
                    "qty": qty,
                    "unit_rate": unit_rate if unit_rate > 0 else match_res["unit_rate"],
                    "gst_percentage": gst_percentage,
                    "hsn_sac": match_res["hsn"] or item.get("hsn_sac", ""),
                    "technical_description": match_res["technical_description"],
                    "ignored": False
                })
            else:
                review_items.append({
                    "raw_name": raw_name,
                    "matched_product_id": None,
                    "matched_name": None,
                    "confidence": round(match_res["score"] * 100, 1),
                    "qty": qty,
                    "unit_rate": unit_rate,
                    "gst_percentage": gst_percentage,
                    "hsn_sac": item.get("hsn_sac", ""),
                    "technical_description": item.get("technical_description") or raw_name,
                    "ignored": False
                })
                
        return {
            "file_type": "pdf_image",
            "filename": safe_filename,
            "customer": extraction["customer"],
            "items": review_items,
            "is_scanned": extraction.get("is_scanned", False)
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to process OCR: {str(e)}")
