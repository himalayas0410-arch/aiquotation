# -*- coding: utf-8 -*-
import json
import logging
import re
from typing import Dict, Any, List, Optional
import httpx
from app.config import settings

logger = logging.getLogger("app.agents.quotation_agent")

QUOTATION_SYSTEM_PROMPT = """You are an AI Quotation Agent for TRANSOFT INFOTECH.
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
- "tax type" or "change tax" or "apply IGST" -> change_tax_type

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

async def parse_quotation_intent_with_ai(
    prompt: str,
    quotation_state: Dict[str, Any],
    selected_row_id: Optional[str] = None,
    customer_name: Optional[str] = None,
    conversation_history: Optional[List[Dict[str, str]]] = None,
    model_name: str = ""
) -> Dict[str, Any]:
    """
    Parses a user command prompt into a structured mathematical intent using Ollama.
    """
    if not model_name:
        model_name = settings.OLLAMA_MODEL

    items = quotation_state.get("items", [])
    items_summary = []
    for item in items:
        items_summary.append({
            "id": item.get("id", ""),
            "product": item.get("product_name", ""),
            "qty": item.get("qty", 0),
            "rate": item.get("unit_rate", 0),
            "gst%": item.get("gst_percentage", 18),
            "taxable": item.get("taxable_amount", 0),
            "tax": item.get("tax_amount", 0),
            "row_total": item.get("total_amount", 0),
        })

    state_for_llm = {
        "rows": items_summary,
        "subtotal": quotation_state.get("subtotal", 0),
        "discount": {
            "amount": quotation_state.get("discount_amount", 0),
            "type": quotation_state.get("discount_type", "absolute"),
        },
        "tax_type": quotation_state.get("tax_type", "CGST_SGST"),
        "freight": quotation_state.get("freight_charges", 0),
        "tcs%": quotation_state.get("tcs_percentage", 0),
        "grand_total": quotation_state.get("grand_total", 0),
    }

    context = {
        "current_state": state_for_llm,
        "selected_row_id": selected_row_id,
        "customer_name": customer_name,
        "history": conversation_history or []
    }

    full_prompt = f"User Request: \"{prompt}\"\n\nContext State:\n{json.dumps(context, indent=2)}"

    url = f"{settings.OLLAMA_URL}/api/generate"
    payload = {
        "model": model_name,
        "prompt": full_prompt,
        "system": QUOTATION_SYSTEM_PROMPT,
        "stream": False,
        "options": {
            "temperature": 0.05,
            "top_p": 0.9,
        }
    }

    try:
        async with httpx.AsyncClient(timeout=30.0) as client:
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
                    logger.error(f"Failed parsing LLM intent response: {resp_text}. Error: {e}")
                    # regex fallback
                    match = re.search(r"\{.*\}", resp_text, re.DOTALL)
                    if match:
                        return json.loads(match.group(0))
                    raise e
    except Exception as e:
        logger.error(f"Error in QuotationAgent: {e}")
        
    return {"intent": "ambiguous", "clarification_needed": "Failed to connect to local AI engine. Please verify Ollama status."}
