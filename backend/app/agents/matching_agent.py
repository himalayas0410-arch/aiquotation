# -*- coding: utf-8 -*-
import json
import logging
from typing import Dict, Any, List, Optional
import httpx
from sqlalchemy.orm import Session
from app import models
from app.config import settings

logger = logging.getLogger("app.agents.matching_agent")

MATCHING_SYSTEM_PROMPT = """You are an AI Product Matching Agent for TRANSOFT INFOTECH.
Your job is to match a raw unstructured product description (from an invoice or search query) against a candidate list of catalog products from our inventory.

You must handle:
1. Brand Synonyms (e.g., "CP Camera" or "CPPlus" -> "CP PLUS")
2. Aliases/Shortcodes (e.g., "CCTV" or "bullet cam" -> "CP PLUS 2MP Full HD CCTV Camera")
3. Specs Matching (e.g., matching "2TB hard disk" to Seagate SkyHawk 2TB Internal Surveillance Hard Drive based on capacities)

You will be given:
- Raw Product Name: The raw string to match.
- Candidates: A JSON list of candidate products from our catalog.

Return a single JSON object with:
- "matched": true or false
- "product_id": integer ID of the best matching product, or null if no candidate is a reasonable match.
- "confidence": score from 0 to 100 representing match certainty. A match should have at least 65% confidence.
- "reason": brief explanation (e.g. "Matched CP Camera alias to CP PLUS brand")

Output ONLY valid JSON. No markdown formatting, no ```json wrappers.

JSON Output Shape:
{
  "matched": true,
  "product_id": 1,
  "confidence": 95,
  "reason": "Matched CP Camera to CP PLUS 2MP CCTV Camera via brand and camera alias."
}
"""

async def match_product_with_ai(raw_name: str, db: Session, model_name: str) -> Dict[str, Any]:
    """
    Retrieves candidates from the database, then uses the local LLM to perform semantic matching and reranking.
    """
    if not raw_name or not raw_name.strip():
        return {"matched": False, "product_id": None, "confidence": 0, "reason": "Empty query"}

    # 1. Retrieve candidates (fetch all products since catalog is small, or search with basic filters)
    products = db.query(models.Product).all()
    if not products:
        return {"matched": False, "product_id": None, "confidence": 0, "reason": "No products in database"}

    # Format candidates for LLM context
    candidates_list = []
    for p in products:
        candidates_list.append({
            "id": p.id,
            "name": p.name,
            "brand": p.brand,
            "category": p.category,
            "price": p.price,
            "description": p.description_template,
            "specifications": p.specifications,
            "aliases": p.aliases or []
        })

    prompt_content = {
        "raw_product_name": raw_name,
        "candidates": candidates_list
    }

    url = f"{settings.OLLAMA_URL}/api/generate"
    payload = {
        "model": model_name,
        "prompt": json.dumps(prompt_content),
        "system": MATCHING_SYSTEM_PROMPT,
        "stream": False,
        "options": {
            "temperature": 0.0,
            "top_p": 0.9
        }
    }

    try:
        async with httpx.AsyncClient(timeout=30.0) as client:
            response = await client.post(url, json=payload)
            if response.status_code == 200:
                resp_text = response.json().get("response", "").strip()
                # Clean code blocks
                if resp_text.startswith("```"):
                    lines = resp_text.split("\n")
                    if lines[0].startswith("```"):
                        lines = lines[1:]
                    if lines[-1].strip() == "```":
                        lines = lines[:-1]
                    resp_text = "\n".join(lines).strip()
                
                try:
                    result = json.loads(resp_text)
                    if result.get("matched") and result.get("product_id") is not None:
                        # Double check that product_id exists in our candidates
                        matched_prod = next((p for p in products if p.id == result["product_id"]), None)
                        if matched_prod:
                            return {
                                "matched": True,
                                "score": float(result.get("confidence", 80)) / 100.0,
                                "product_id": matched_prod.id,
                                "name": matched_prod.name,
                                "brand": matched_prod.brand,
                                "hsn": matched_prod.hsn,
                                "gst_percentage": matched_prod.gst,
                                "unit_rate": matched_prod.price,
                                "category": matched_prod.category,
                                "technical_description": matched_prod.description_template or matched_prod.name,
                                "specifications": matched_prod.specifications,
                                "reason": result.get("reason", "")
                            }
                except Exception as parse_err:
                    logger.error(f"Failed to parse LLM product matching JSON: {resp_text}. Error: {parse_err}")
            
    except Exception as e:
        logger.error(f"Ollama connection error in ProductMatchingAgent: {e}")

    # Fallback to deterministic matching
    from app.matching import match_single_product
    fallback = match_single_product(raw_name, db)
    return {
        "matched": fallback["matched"],
        "score": fallback["score"],
        "product_id": fallback["product_id"],
        "name": fallback["name"],
        "brand": fallback["brand"],
        "hsn": fallback["hsn"],
        "gst_percentage": fallback["gst_percentage"],
        "unit_rate": fallback["unit_rate"],
        "category": fallback["category"],
        "technical_description": fallback["technical_description"],
        "specifications": "",
        "reason": "Fallback to fuzzy similarity matching"
    }
