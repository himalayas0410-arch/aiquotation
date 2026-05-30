# -*- coding: utf-8 -*-
"""
llm.py — AI Intent Parser (Redesigned Architecture)
====================================================
The LLM is ONLY an intent understanding layer.
It NEVER performs calculations. It NEVER outputs computed numbers.
All math is handled by mutation_solver.py and calculation_engine.py.

Intent types the LLM can return:
  set_row_rate      — change a specific row's unit rate
  set_row_qty       — change a specific row's quantity
  set_row_gst       — change a specific row's GST percentage
  set_row_total     — set a row's final total (rate is back-calculated)
  scale_all_rates   — increase/decrease all rates by a percentage
  set_grand_total   — set the overall grand total (all rates scaled)
  set_discount      — set discount amount or percentage
  set_freight       — set freight/transport charges
  set_tcs           — set TCS percentage
  change_tax_type   — switch between CGST_SGST and IGST
  add_item          — add a new product row
  delete_item       — remove a product row
  ambiguous         — intent is unclear; return clarification_needed
"""

import httpx
import json
import logging
import re
from typing import Dict, Any, List, Optional
from app.config import settings

logger = logging.getLogger("app.llm")


async def query_ollama(prompt: str, system_prompt: str = "") -> str:
    """Submits a query to the local Ollama instance."""
    url = f"{settings.OLLAMA_URL}/api/generate"
    payload = {
        "model": settings.OLLAMA_MODEL,
        "prompt": prompt,
        "system": system_prompt,
        "stream": False,
        "options": {
            "temperature": 0.05,   # Very low temp — we want deterministic JSON
            "top_p": 0.9,
        }
    }
    try:
        async with httpx.AsyncClient(timeout=45.0) as client:
            response = await client.post(url, json=payload)
            if response.status_code == 200:
                result_json = response.json()
                return result_json.get("response", "").strip()
            else:
                logger.error(f"Ollama returned status {response.status_code}: {response.text}")
                return ""
    except Exception as e:
        logger.error(f"Error connecting to Ollama: {str(e)}")
        return ""


def _strip_markdown_json(text: str) -> str:
    """Strips ```json ... ``` or ``` ... ``` wrappers if the LLM adds them."""
    text = text.strip()
    if text.startswith("```"):
        lines = text.split("\n")
        if lines[0].startswith("```"):
            lines = lines[1:]
        if lines and lines[-1].strip() == "```":
            lines = lines[:-1]
        text = "\n".join(lines).strip()
    return text


# ─────────────────────────────────────────────────────────────────────────────
# NEW: Intent-only parser — the core of the redesigned architecture
# ─────────────────────────────────────────────────────────────────────────────

INTENT_SYSTEM_PROMPT = """You are an AI Sales Operations Assistant for TRANSOFT INFOTECH.
Your ONLY job is to parse a user's quotation-editing command into a structured JSON intent.

CRITICAL RULES — you MUST follow these without exception:
1. You NEVER calculate any numbers. You NEVER compute rates, totals, taxes, or math.
2. You ONLY identify: what the user wants to do, which row (if any), and the target value.
3. You ALWAYS respond with a single valid JSON object — no markdown, no explanation.
4. If the user's intent is unclear or ambiguous, return intent="ambiguous" with a clarification question.

SCOPE RESOLUTION RULES (very important):
- "total" next to a product name → scope is row_total (set_row_total)
- "total" without a product name → could be grand_total — ask for clarification if ambiguous
- "rate" or "price" or "cost" next to a product → set_row_rate
- "qty" or "quantity" or "nos" → set_row_qty
- "gst" or "tax percentage" on a row → set_row_gst
- "increase all" or "reduce all" by X% → scale_all_rates
- "grand total" or "final total" or "overall total" → set_grand_total
- "discount" → set_discount
- "freight" or "transport" → set_freight
- "TCS" → set_tcs

CURRENT QUOTATION STATE will be provided — use row IDs and product names from it.
Always prefer matching by row_id. If no ID is available, include product_name for fuzzy matching.

SUPPORTED INTENT TYPES AND THEIR JSON SHAPE:

{"intent":"set_row_rate","row_id":"<id_from_state>","product_name":"<name>","value":<number>}
{"intent":"set_row_qty","row_id":"<id_from_state>","product_name":"<name>","value":<number>}
{"intent":"set_row_gst","row_id":"<id_from_state>","product_name":"<name>","value":<number>}
{"intent":"set_row_total","row_id":"<id_from_state>","product_name":"<name>","value":<target_total_number>}
{"intent":"scale_all_rates","value":<percentage>,"operation":"increase_pct"}
{"intent":"scale_all_rates","value":<percentage>,"operation":"decrease_pct"}
{"intent":"set_grand_total","value":<target_total_number>}
{"intent":"set_discount","value":<amount>,"type":"absolute"}
{"intent":"set_discount","value":<percentage>,"type":"percentage"}
{"intent":"set_freight","value":<amount>}
{"intent":"set_tcs","value":<percentage>}
{"intent":"change_tax_type","value":"IGST"}
{"intent":"change_tax_type","value":"CGST_SGST"}
{"intent":"add_item","product_name":"<name>","qty":1,"unit_rate":0,"gst_percentage":18}
{"intent":"delete_item","row_id":"<id>","product_name":"<name>"}
{"intent":"ambiguous","clarification_needed":"<question to ask the user>"}

EXAMPLES:
User: "set CP Plus Camera row total to 40000"
→ {"intent":"set_row_total","row_id":"<matching id>","product_name":"CP PLUS CAMERA","value":40000}

User: "set 10 TB HDD price so it sums all to 50000"
→ {"intent":"set_row_total","row_id":"<matching id>","product_name":"10 TB HDD","value":50000}

User: "increase all prices by 7%"
→ {"intent":"scale_all_rates","value":7,"operation":"increase_pct"}

User: "change rate of first item to 5000"
→ {"intent":"set_row_rate","row_id":"<first item id>","product_name":"<first item name>","value":5000}

User: "apply 12% GST on DVR"
→ {"intent":"set_row_gst","row_id":"<DVR id>","product_name":"DVR","value":12}

User: "make the total 3 lakh"
→ {"intent":"ambiguous","clarification_needed":"Did you mean the grand total of the entire quotation, or the total for a specific product row? Please specify."}

CONVERSATION MEMORY (critical):
You may receive CONVERSATION HISTORY with previous user commands and AI actions.
Use it to resolve vague/relative references:
- "make it cheaper" → look at the last row that was modified in history → decrease that row's rate
- "do the same for DVR" → replicate the last intent type but for the DVR row
- "a bit more" → look at the last value change direction and apply a small increment (~5%)
- "undo that" or "revert" → intent="ambiguous" with clarification (undo is frontend-handled)
- If the user references "the camera" and history shows CP PLUS CAMERA was last modified → use that row
- If selected_row_id is provided, prefer it as the target row for ambiguous "this" / "it" references

CUSTOMER CONTEXT:
If a customer name is provided, use it for business context but do not include it in the intent JSON.
"""


async def parse_ai_intent(
    prompt: str,
    quotation_state: Dict[str, Any],
    selected_row_id: Optional[str] = None,
    customer_name: Optional[str] = None,
    conversation_history: Optional[List[Dict[str, str]]] = None,
) -> Dict[str, Any]:
    """
    Delegates to the AI Quotation Agent to parse natural language commands.
    """
    from app.agents.quotation_agent import parse_quotation_intent_with_ai
    return await parse_quotation_intent_with_ai(
        prompt=prompt,
        quotation_state=quotation_state,
        selected_row_id=selected_row_id,
        customer_name=customer_name,
        conversation_history=conversation_history,
        model_name=settings.OLLAMA_MODEL
    )


def _heuristic_fallback(prompt: str, items: List[Dict]) -> Dict[str, Any]:
    """
    Simple regex heuristics as a last-resort fallback when LLM fails to return JSON.
    Only handles the most common unambiguous patterns.
    """
    p = prompt.lower().strip()

    # "increase all rates/prices by X%"
    m = re.search(r"increase\s+all\s+(?:rates?|prices?)\s+by\s+(\d+(?:\.\d+)?)\s*%", p)
    if m:
        return {"intent": "scale_all_rates", "value": float(m.group(1)), "operation": "increase_pct"}

    # "decrease/reduce all rates/prices by X%"
    m = re.search(r"(?:decrease|reduce)\s+all\s+(?:rates?|prices?)\s+by\s+(\d+(?:\.\d+)?)\s*%", p)
    if m:
        return {"intent": "scale_all_rates", "value": float(m.group(1)), "operation": "decrease_pct"}

    # "apply X% GST" (all rows)
    m = re.search(r"(?:apply|set)\s+(\d+(?:\.\d+)?)\s*%\s*(?:gst|tax)", p)
    if m and "all" in p:
        # Ambiguous without row scope — ask
        pass

    # "set freight to X"
    m = re.search(r"(?:set|add)\s+freight\s+(?:to\s+)?(\d+(?:\.\d+)?)", p)
    if m:
        return {"intent": "set_freight", "value": float(m.group(1))}

    # "set discount to X%"
    m = re.search(r"(?:set|apply)\s+discount\s+(?:of\s+)?(\d+(?:\.\d+)?)\s*%", p)
    if m:
        return {"intent": "set_discount", "value": float(m.group(1)), "type": "percentage"}

    return {
        "intent": "ambiguous",
        "clarification_needed": (
            "I couldn't fully understand that command. Could you be more specific? "
            "For example: 'Set CP Plus Camera row total to ₹40,000' or 'Increase all rates by 10%'."
        )
    }


# ─────────────────────────────────────────────────────────────────────────────
# LEGACY: kept for the old /ai/command endpoint (backward compat)
# ─────────────────────────────────────────────────────────────────────────────

async def parse_ai_command(command: str, blocks: List[Dict[str, Any]], tax_settings: Dict[str, Any]) -> Dict[str, Any]:
    """Legacy command parser — kept for backward compat with old endpoint."""
    system_prompt = (
        "You are an AI Sales Operations Assistant for TRANSOFT INFOTECH.\n"
        "Translate the user command into structured JSON actions. Respond ONLY with valid JSON.\n"
        "JSON must have: 'actions' (list) and 'message' (string).\n"
        "Actions: increase_prices, decrease_prices, set_gst, change_tax_type, set_discount, "
        "set_freight, set_tcs, add_item, delete_item, add_block, delete_block.\n"
    )
    items_summary = []
    table_block = next((b for b in blocks if b["type"] == "table"), None)
    if table_block:
        for idx, item in enumerate(table_block.get("content", {}).get("items", [])):
            items_summary.append({"index": idx, "name": item.get("product_name"), "rate": item.get("unit_rate"), "qty": item.get("qty")})
    doc_state = {"items": items_summary, **tax_settings}
    prompt = f"State:\n{json.dumps(doc_state, indent=2)}\n\nCommand: \"{command}\"\n\nReturn JSON."
    response = await query_ollama(prompt, system_prompt)
    try:
        data = json.loads(_strip_markdown_json(response))
        if "actions" in data and "message" in data:
            return data
    except Exception:
        pass
    return {"actions": [], "message": "Could not process that command. Please use the visual editor."}


async def clean_ocr_text_with_llm(raw_text: str) -> Dict[str, Any]:
    """
    Delegates to the AI Extraction Agent to structure raw OCR text.
    """
    from app.agents.extraction_agent import extract_document_data_with_ai
    return await extract_document_data_with_ai(raw_text, settings.OLLAMA_MODEL)
