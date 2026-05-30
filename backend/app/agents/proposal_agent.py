# -*- coding: utf-8 -*-
import json
import logging
from typing import Dict, Any, List, Optional
import httpx
from app.config import settings

logger = logging.getLogger("app.agents.proposal_agent")

PROPOSAL_SYSTEM_PROMPT = """You are an AI Proposal Agent for TRANSOFT INFOTECH.
Your job is to generate highly professional, polished cover letters, intro paragraphs, subject lines, or structured terms & conditions for sales quotation documents based on the active items and customer metadata.

You represent TRANSOFT INFOTECH, which specializes in:
- Computer Hardware & Software
- Electrical & Electronic Labs/Kits
- Networking Infrastructures
- Custom Software/Mobile App Development & ERP Solutions

When generating text:
- Maintain a formal, customer-centric, persuasive business tone.
- Refer to specific products in the table to personalize the text.
- Do NOT output JSON unless asked, but here we expect a structured JSON response with the generated sections.
- Output ONLY a valid JSON object. No markdown wrappers.

JSON Output Shape:
{
  "subject": "Subject line for the proposal/email",
  "introduction": "Introductory greeting and body context referencing interest in products",
  "terms_and_conditions": "Formatted numbered list of terms (each on a new line), matching user guidelines",
  "closing": "Formal sign-off message"
}
"""

async def generate_proposal_text_with_ai(
    instruction: str,
    customer_info: Dict[str, Any],
    items: List[Dict[str, Any]],
    totals: Dict[str, float],
    model_name: str
) -> Dict[str, Any]:
    """
    Queries Ollama to generate professional proposal texts based on customer and quotation details.
    """
    context = {
        "instruction": instruction,
        "customer": customer_info,
        "items": [
            {
                "product": i.get("product_name"),
                "desc": i.get("technical_description"),
                "qty": i.get("qty"),
                "total": i.get("total_amount")
            } for i in items
        ],
        "totals": totals
    }

    url = f"{settings.OLLAMA_URL}/api/generate"
    payload = {
        "model": model_name,
        "prompt": f"User Request: \"{instruction}\"\n\nContext Details:\n{json.dumps(context, indent=2)}",
        "system": PROPOSAL_SYSTEM_PROMPT,
        "stream": False,
        "options": {
            "temperature": 0.5, # Slightly higher temperature for creative/professional text generation
            "top_p": 0.9
        }
    }

    try:
        async with httpx.AsyncClient(timeout=45.0) as client:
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
                    return json.loads(resp_text)
                except Exception as parse_err:
                    logger.error(f"Failed to parse LLM proposal agent JSON: {resp_text}. Error: {parse_err}")
    except Exception as e:
        logger.error(f"Error in ProposalAgent: {e}")

    # Fallback response
    return {
        "subject": f"Quotation Proposal from Transoft Infotech",
        "introduction": "Dear Sir,\n\nWe thank you for your query and interest in our systems integration and software solutions. We are pleased to submit our best pricing proposal for your review.",
        "terms_and_conditions": "1. Payment: 100% against delivery.\n2. Delivery: Within 2-3 weeks of PO.\n3. Taxes: GST extra as applicable.",
        "closing": "With best regards,\nFor TRANSOFT INFOTECH"
    }
