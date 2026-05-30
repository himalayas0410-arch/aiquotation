# -*- coding: utf-8 -*-
"""
mutation_solver.py — Deterministic Quotation Mutation Solver
============================================================
ALL business math lives here. The LLM never computes anything —
it only returns intent JSON. This module does the actual solving.

Supported solvers:
  - set_row_rate       → directly set unit_rate
  - set_row_qty        → directly set qty
  - set_row_gst        → directly set gst_percentage
  - set_row_total      → REVERSE-SOLVE: back-calculate rate from target row total
  - scale_all_rates    → multiply all rates by (1 ± pct/100)
  - set_grand_total    → REVERSE-SOLVE: scale all rates proportionally to hit exact grand total
  - set_discount       → set discount_amount / discount_type
  - set_freight        → set freight_charges
  - set_tcs            → set tcs_percentage
  - change_tax_type    → swap CGST_SGST ↔ IGST
  - add_item           → append a new row with stable ID
  - delete_item        → remove row by ID (never by index)
"""

import copy
import uuid
import logging
from typing import List, Dict, Any, Optional, Tuple

from app import calculation_engine

logger = logging.getLogger("app.mutation_solver")


# ─────────────────────────────────────────────────────────────────────────────
# Internal helpers
# ─────────────────────────────────────────────────────────────────────────────

def _find_row_by_id(items: List[Dict], row_id: str) -> Optional[Dict]:
    for item in items:
        if item.get("id") == row_id:
            return item
    return None


def _find_row_by_name(items: List[Dict], name: str) -> Optional[Dict]:
    """Fuzzy match: case-insensitive substring search."""
    name_lower = name.lower().strip()
    for item in items:
        if name_lower in item.get("product_name", "").lower():
            return item
    return None


def _deep_copy_blocks(blocks: List[Dict]) -> List[Dict]:
    return copy.deepcopy(blocks)


def _get_table_items(blocks: List[Dict]) -> Tuple[Optional[Dict], List[Dict]]:
    """Returns (table_block, items_list) or (None, [])."""
    for block in blocks:
        if block.get("type") == "table":
            items = block.get("content", {}).get("items", [])
            return block, items
    return None, []


def _recalculate(blocks: List[Dict], tax_type: str, discount_amount: float,
                 discount_type: str, freight_charges: float, tcs_percentage: float) -> Dict:
    """Run the deterministic calculation engine on a block set."""
    doc = {
        "blocks_json": blocks,
        "tax_type": tax_type,
        "discount_amount": discount_amount,
        "discount_type": discount_type,
        "freight_charges": freight_charges,
        "tcs_percentage": tcs_percentage,
    }
    return calculation_engine.calculate_quotation(doc)


# ─────────────────────────────────────────────────────────────────────────────
# Reverse-Math Solvers
# ─────────────────────────────────────────────────────────────────────────────

def solve_set_row_total(row: Dict, target_total: float, discount_amount: float = 0.0,
                        discount_type: str = "absolute", items: List[Dict] = None) -> float:
    """
    Back-calculate unit_rate so that a row's total_amount equals target_total.
    Handles both percentage and absolute discount types exactly.
    """
    import math
    qty = float(row.get("qty", 1.0))
    gst_pct = float(row.get("gst_percentage", 18.0))
    if qty <= 0:
        raise ValueError("qty must be > 0 to solve for rate")

    if discount_type == "percentage":
        discount_factor = 1.0 - (discount_amount / 100.0)
        rate = target_total / ((1.0 + gst_pct / 100.0) * qty * max(discount_factor, 1e-9))
    else:
        # Absolute discount: solve the quadratic equation
        # A * r^2 + B * r + C = 0
        # A = q
        # B = S_other - D - K * q
        # C = -K * S_other
        # where K = T / (q * (1 + g))
        other_subtotal = 0.0
        if items:
            for item in items:
                if item.get("id") != row.get("id"):
                    other_subtotal += float(item.get("qty", 0.0)) * float(item.get("unit_rate", 0.0))
        
        g = gst_pct / 100.0
        K = target_total / (qty * (1.0 + g))
        
        A = qty
        B = other_subtotal - discount_amount - K * qty
        C = -K * other_subtotal
        
        discriminant = B**2 - 4.0 * A * C
        if discriminant < 0:
            discriminant = 0.0
        
        rate = (-B + math.sqrt(discriminant)) / (2.0 * A)

    return round(rate, 2)


def solve_set_grand_total(items: List[Dict], target_grand_total: float,
                          tax_type: str, discount_amount: float, discount_type: str,
                          freight_charges: float, tcs_percentage: float) -> List[Dict]:
    """
    Scale ALL unit_rates proportionally so the grand total hits the target.
    Uses a numerical root-finding algorithm (secant method) to find the exact multiplier
    required to hit target_grand_total, factoring in freight, flat/percentage discounts,
    TCS, CGST/SGST, and rounding.
    """
    if not items:
        raise ValueError("No items to scale")

    # Define function to compute grand total for a given scale multiplier m
    def get_grand_total(m: float) -> float:
        temp_items = copy.deepcopy(items)
        for item in temp_items:
            item["unit_rate"] = round(float(item.get("unit_rate", 0.0)) * m, 2)
        temp_blocks = [{"id": "tmp_tbl", "type": "table", "content": {"items": temp_items}}]
        res = _recalculate(temp_blocks, tax_type, discount_amount, discount_type,
                           freight_charges, tcs_percentage)
        return res.get("grand_total", 0.0)

    m0 = 1.0
    g0 = get_grand_total(m0)
    if abs(g0 - target_grand_total) < 0.01:
        return items

    if g0 > 0:
        m1 = target_grand_total / g0
    else:
        m1 = 2.0
    
    g1 = get_grand_total(m1)

    for _ in range(15):
        if abs(g1 - g0) < 1e-6:
            break
        # Secant step
        m_next = m1 - (g1 - target_grand_total) * (m1 - m0) / (g1 - g0)
        m_next = max(m_next, 0.0)
        
        g_next = get_grand_total(m_next)
        
        m0, g0 = m1, g1
        m1, g1 = m_next, g_next
        
        if abs(g1 - target_grand_total) < 0.02:
            break

    # Construct the scaled items
    scaled = copy.deepcopy(items)
    for item in scaled:
        item["unit_rate"] = round(float(item.get("unit_rate", 0.0)) * m1, 2)
    return scaled



# ─────────────────────────────────────────────────────────────────────────────
# Main Intent Dispatcher
# ─────────────────────────────────────────────────────────────────────────────

def apply_intent(
    intent: Dict[str, Any],
    blocks: List[Dict],
    tax_type: str,
    discount_amount: float,
    discount_type: str,
    freight_charges: float,
    tcs_percentage: float,
) -> Tuple[List[Dict], str, str, float, str, float, float]:
    """
    Applies a parsed intent to the block tree.
    Returns:
        (new_blocks, new_tax_type, new_discount_type,
         new_discount_amount, new_discount_type, new_freight, new_tcs)

    Raises ValueError with a user-friendly message if intent cannot be applied.
    """
    intent_type = intent.get("intent", "")
    new_blocks = _deep_copy_blocks(blocks)
    new_tax_type = tax_type
    new_discount_amount = discount_amount
    new_discount_type = discount_type
    new_freight = freight_charges
    new_tcs = tcs_percentage

    table_block, items = _get_table_items(new_blocks)

    # ── Stamp IDs on all items first ──────────────────────────────────────────
    calculation_engine.ensure_row_ids(items)

    # ── Compute current discount factor for reverse-math ─────────────────────
    pre_disc_subtotal = sum(float(i.get("qty", 0)) * float(i.get("unit_rate", 0)) for i in items)
    if discount_type == "percentage":
        disc_val = pre_disc_subtotal * (discount_amount / 100.0)
    else:
        disc_val = discount_amount
    discount_factor = ((pre_disc_subtotal - disc_val) / pre_disc_subtotal) if pre_disc_subtotal > 0 else 1.0

    # ─────────────────────────────────────────────────────────────────────────
    if intent_type == "set_row_rate":
        row_id = intent.get("row_id") or ""
        name = intent.get("product_name", "")
        row = _find_row_by_id(items, row_id) or _find_row_by_name(items, name)
        if not row:
            raise ValueError(f"Could not find row '{name or row_id}' in the quotation.")
        row["unit_rate"] = round(float(intent["value"]), 2)

    elif intent_type == "set_row_qty":
        row_id = intent.get("row_id") or ""
        name = intent.get("product_name", "")
        row = _find_row_by_id(items, row_id) or _find_row_by_name(items, name)
        if not row:
            raise ValueError(f"Could not find row '{name or row_id}'.")
        row["qty"] = round(float(intent["value"]), 3)

    elif intent_type == "set_row_gst":
        row_id = intent.get("row_id") or ""
        name = intent.get("product_name", "")
        row = _find_row_by_id(items, row_id) or _find_row_by_name(items, name)
        if not row:
            raise ValueError(f"Could not find row '{name or row_id}'.")
        row["gst_percentage"] = round(float(intent["value"]), 2)

    elif intent_type == "set_row_total":
        # Reverse-solve: what rate gives us exactly this row total?
        row_id = intent.get("row_id") or ""
        name = intent.get("product_name", "")
        row = _find_row_by_id(items, row_id) or _find_row_by_name(items, name)
        if not row:
            raise ValueError(f"Could not find row '{name or row_id}'.")
        target = float(intent["value"])
        if target <= 0:
            raise ValueError("Target row total must be greater than zero.")
        new_rate = solve_set_row_total(row, target, new_discount_amount, new_discount_type, items)
        row["unit_rate"] = new_rate

    elif intent_type == "scale_all_rates":
        pct = float(intent.get("value", 0))
        operation = intent.get("operation", "increase_pct")
        if not items:
            raise ValueError("No items in the quotation to scale.")
        for item in items:
            rate = float(item.get("unit_rate", 0.0))
            if operation == "increase_pct":
                item["unit_rate"] = round(rate * (1.0 + pct / 100.0), 2)
            else:
                item["unit_rate"] = round(rate * (1.0 - pct / 100.0), 2)

    elif intent_type == "set_grand_total":
        target = float(intent["value"])
        if target <= 0:
            raise ValueError("Target grand total must be greater than zero.")
        scaled_items = solve_set_grand_total(
            items, target, new_tax_type, new_discount_amount,
            new_discount_type, new_freight, new_tcs
        )
        if table_block:
            table_block["content"]["items"] = scaled_items
            items = scaled_items


    elif intent_type == "set_discount":
        new_discount_amount = float(intent.get("value", 0))
        new_discount_type = str(intent.get("type", "absolute"))

    elif intent_type == "set_freight":
        new_freight = float(intent.get("value", 0))

    elif intent_type == "set_tcs":
        new_tcs = float(intent.get("value", 0))

    elif intent_type == "change_tax_type":
        val = str(intent.get("value", "CGST_SGST")).upper()
        new_tax_type = "IGST" if "IGST" in val else "CGST_SGST"

    elif intent_type == "add_item":
        if not table_block:
            new_tb = {"id": "b-tbl", "type": "table", "content": {"items": []}}
            new_blocks.append(new_tb)
            table_block = new_tb
            items = []
        new_item = {
            "id": str(uuid.uuid4())[:12],
            "product_name": intent.get("product_name", "New Item"),
            "technical_description": intent.get("technical_description", ""),
            "hsn_sac": intent.get("hsn_sac", "8471"),
            "qty": float(intent.get("qty", 1.0)),
            "unit": intent.get("unit", "Nos"),
            "unit_rate": float(intent.get("unit_rate", 0.0)),
            "gst_percentage": float(intent.get("gst_percentage", 18.0)),
        }
        items.append(new_item)
        table_block["content"]["items"] = items

    elif intent_type == "delete_item":
        row_id = intent.get("row_id") or ""
        name = intent.get("product_name", "")
        row = _find_row_by_id(items, row_id) or _find_row_by_name(items, name)
        if not row:
            raise ValueError(f"Could not find row '{name or row_id}' to delete.")
        items.remove(row)
        if table_block:
            table_block["content"]["items"] = items

    else:
        raise ValueError(f"Unknown intent type: '{intent_type}'")

    return new_blocks, new_tax_type, new_discount_type, new_discount_amount, new_freight, new_tcs


# ─────────────────────────────────────────────────────────────────────────────
# Build Mutation Proposal (Diff)
# ─────────────────────────────────────────────────────────────────────────────

def build_proposal(
    intent: Dict[str, Any],
    original_blocks: List[Dict],
    new_blocks: List[Dict],
    original_totals: Dict[str, float],
    new_totals: Dict[str, float],
    new_tax_type: str,
    new_discount_amount: float,
    new_discount_type: str,
    new_freight: float,
    new_tcs: float,
    description: str,
) -> Dict[str, Any]:
    """
    Compares original and new blocks to build the row-level diff payload.
    Returns a dict matching the MutationProposal schema.
    """
    _, orig_items = _get_table_items(original_blocks)
    _, new_items = _get_table_items(new_blocks)

    # Build lookup maps
    orig_map = {i.get("id"): i for i in orig_items if i.get("id")}
    new_map = {i.get("id"): i for i in new_items if i.get("id")}

    row_diffs = []
    FIELDS = [
        ("unit_rate", "unit_rate"),
        ("qty", "qty"),
        ("gst_percentage", "gst_percentage"),
        ("total_amount", "row_total"),
    ]

    for row_id, new_row in new_map.items():
        orig_row = orig_map.get(row_id)
        if not orig_row:
            continue
        for field_key, field_label in FIELDS:
            orig_val = round(float(orig_row.get(field_key, 0)), 2)
            new_val = round(float(new_row.get(field_key, 0)), 2)
            if abs(orig_val - new_val) > 0.001:
                row_diffs.append({
                    "row_id": row_id,
                    "product_name": new_row.get("product_name", ""),
                    "field": field_label,
                    "before": orig_val,
                    "after": new_val,
                })

    intent_type = intent.get("intent", "unknown")
    scope_map = {
        "set_row_rate": "row", "set_row_qty": "row", "set_row_gst": "row",
        "set_row_total": "row", "scale_all_rates": "all", "set_grand_total": "grand_total",
        "set_discount": "discount", "set_freight": "freight", "set_tcs": "tcs",
        "change_tax_type": "tax_type", "add_item": "row", "delete_item": "row",
    }

    return {
        "intent": intent_type,
        "scope": scope_map.get(intent_type, "unknown"),
        "description": description,
        "row_diffs": row_diffs,
        "grand_total_before": round(original_totals.get("grand_total", 0), 2),
        "grand_total_after": round(new_totals.get("grand_total", 0), 2),
        "new_blocks": new_blocks,
        "new_tax_type": new_tax_type,
        "new_discount_amount": new_discount_amount,
        "new_discount_type": new_discount_type,
        "new_freight_charges": new_freight,
        "new_tcs_percentage": new_tcs,
    }
