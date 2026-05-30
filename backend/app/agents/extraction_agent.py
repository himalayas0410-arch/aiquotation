# -*- coding: utf-8 -*-
import json
import logging
from typing import Dict, Any, List
import httpx
from app.config import settings

logger = logging.getLogger("app.agents.extraction_agent")

EXTRACTION_SYSTEM_PROMPT = """You are an AI Extraction Agent for TRANSOFT INFOTECH.
Your job is to take raw, unstructured text extracted from a PDF, image OCR, or spreadsheet copy-paste, and parse it into a clean, structured JSON format.

Identify and extract:
1. Customer Details:
   - Name (Company or contact name)
   - Billing/Shipping Address
   - GSTIN (Indian GST Tax Registration Number, 15 characters, e.g., 09AAXPA1234N1Z2)
   - Phone and Email (if visible)

2. Line Items:
   - Description/Product Name
   - Quantity (qty, default to 1.0 if not found)
   - Unit (e.g. "Nos", "Mtr", "Set", default to "Nos")
   - Unit Rate (exclusive of GST, default to 0.0 if not found)
   - GST Percentage (e.g. 18.0, 12.0, 5.0, 28.0, default to 18.0)
   - HSN/SAC Code (if visible)

CRITICAL RULES:
- Never invent information. If a field is not present, return null or empty string.
- Output ONLY a single valid JSON block, with no explanations, no markdown wrappers (no ```json).
- If the text is completely empty or junk, return an empty customer and an empty items list.

JSON Response Shape:
{
  "customer": {
    "name": "Customer Name or null",
    "address": "Address or null",
    "gstin": "15-char GSTIN or null",
    "phone": "Phone or null",
    "email": "Email or null"
  },
  "items": [
    {
      "product_name": "Product Name/Description",
      "technical_description": "Additional specifications or specifications listed in the text, or empty string",
      "qty": 1.0,
      "unit": "Nos",
      "unit_rate": 0.0,
      "gst_percentage": 18.0,
      "hsn_sac": "HSN code or empty string"
    }
  ]
}
"""

async def extract_document_data_with_ai(raw_text: str, model_name: str) -> Dict[str, Any]:
    """
    Submits raw OCR or copy-paste text to the local LLM to extract customer and line items.
    """
    if not raw_text.strip():
        return {
            "customer": {"name": "", "address": "", "gstin": "", "phone": "", "email": ""},
            "items": []
        }

    url = f"{settings.OLLAMA_URL}/api/generate"
    payload = {
        "model": model_name,
        "prompt": f"Raw Extracted Text:\n{raw_text}",
        "system": EXTRACTION_SYSTEM_PROMPT,
        "stream": False,
        "options": {
            "temperature": 0.0,
            "top_p": 0.9,
        }
    }
    
    try:
        async with httpx.AsyncClient(timeout=45.0) as client:
            response = await client.post(url, json=payload)
            if response.status_code == 200:
                resp_text = response.json().get("response", "").strip()
                # Clean markdown blocks
                if resp_text.startswith("```"):
                    lines = resp_text.split("\n")
                    if lines[0].startswith("```"):
                        lines = lines[1:]
                    if lines[-1].strip() == "```":
                        lines = lines[:-1]
                    resp_text = "\n".join(lines).strip()
                
                try:
                    return json.loads(resp_text)
                except Exception as e:
                    logger.error(f"Failed to parse LLM JSON: {resp_text}, error: {e}")
                    # Try a regex extraction of JSON if there's text wrapper
                    match = re.search(r"\{.*\}", resp_text, re.DOTALL)
                    if match:
                        return json.loads(match.group(0))
                    raise e
            else:
                logger.error(f"Ollama Extraction status code {response.status_code}")
                raise Exception("Failed to query Ollama model.")
    except Exception as e:
        logger.error(f"Error in ExtractionAgent: {e}")
        # Fallback empty structure
        return {
            "customer": {"name": None, "address": None, "gstin": None, "phone": None, "email": None},
            "items": []
        }
