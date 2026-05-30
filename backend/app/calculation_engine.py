import math
import uuid

def ensure_row_ids(items: list) -> list:
    """
    Stamps every line item with a stable unique ID if it doesn't already have one.
    Idempotent — existing IDs are never overwritten.
    Called before any AI processing so all rows are addressable by ID.
    """
    for item in items:
        if not item.get("id"):
            item["id"] = str(uuid.uuid4())[:12]
    return items


def num_to_words_india(num: float) -> str:
    """
    Converts a number into Indian currency word representation (Rupees and Paise)
    e.g., 1,50,000 -> One Lakh Fifty Thousand Rupees Only.
    """
    # Round to 2 decimal places
    num = round(num, 2)
    rupees = int(num)
    paise = int(round((num - rupees) * 100))

    def convert_chunk(n: int) -> str:
        units = ["", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine", "Ten",
                 "Eleven", "Twelve", "Thirteen", "Fourteen", "Fifteen", "Sixteen", "Seventeen", "Eighteen", "Nineteen"]
        tens = ["", "", "Twenty", "Thirty", "Forty", "Fifty", "Sixty", "Seventy", "Eighty", "Ninety"]
        
        if n < 20:
            return units[n]
        else:
            return tens[n // 10] + (" " + units[n % 10] if n % 10 != 0 else "")

    def convert_integer(n: int) -> str:
        if n == 0:
            return "Zero"
        
        words = []
        # Crores (1,00,00,000)
        crores = n // 10000000
        if crores > 0:
            words.append(convert_integer(crores) + " Crore")
            n %= 10000000
            
        # Lakhs (1,00,000)
        lakhs = n // 100000
        if lakhs > 0:
            words.append(convert_chunk(lakhs) + " Lakh")
            n %= 100000
            
        # Thousands (1,000)
        thousands = n // 1000
        if thousands > 0:
            words.append(convert_chunk(thousands) + " Thousand")
            n %= 1000
            
        # Hundreds (100)
        hundreds = n // 100
        if hundreds > 0:
            words.append(convert_chunk(hundreds) + " Hundred")
            n %= 100
            
        # Tens and Units
        if n > 0:
            if len(words) > 0:
                words.append("and")
            words.append(convert_chunk(n))
            
        return " ".join(words)

    rupee_str = convert_integer(rupees) + " Rupees"
    paise_str = ""
    if paise > 0:
        paise_str = " and " + convert_chunk(paise) + " Paise"
        
    return f"{rupee_str}{paise_str} Only"

def calculate_quotation(doc_data: dict) -> dict:
    """
    Performs deterministic calculations on quotation block data.
    Updates the blocks content and top-level fields:
    - subtotal
    - cgst_total, sgst_total, igst_total
    - tcs_amount
    - grand_total
    - amount_in_words
    """
    blocks = doc_data.get("blocks_json", [])
    tax_type = doc_data.get("tax_type", "CGST_SGST")
    discount_amount = doc_data.get("discount_amount", 0.0)
    discount_type = doc_data.get("discount_type", "absolute")
    freight_charges = doc_data.get("freight_charges", 0.0)
    tcs_percentage = doc_data.get("tcs_percentage", 0.0)

    # 1. Find the table block(s) and calculate pre-discount subtotal
    table_block = None
    for block in blocks:
        if block.get("type") == "table":
            table_block = block
            break

    if not table_block:
        # If no table block exists, set all financial fields to zero
        doc_data["subtotal"] = 0.0
        doc_data["cgst_total"] = 0.0
        doc_data["sgst_total"] = 0.0
        doc_data["igst_total"] = 0.0
        doc_data["tcs_amount"] = 0.0
        doc_data["grand_total"] = 0.0
        doc_data["amount_in_words"] = "Zero Rupees Only"
        return doc_data

    content = table_block.get("content", {})
    items = content.get("items", [])

    # Calculate item base totals
    pre_discount_subtotal = 0.0
    for item in items:
        qty = float(item.get("qty", 0.0))
        rate = float(item.get("unit_rate", 0.0))
        taxable = qty * rate
        item["taxable_amount"] = round(taxable, 2)
        pre_discount_subtotal += item["taxable_amount"]

    pre_discount_subtotal = round(pre_discount_subtotal, 2)
    doc_data["subtotal"] = pre_discount_subtotal

    # Calculate discount
    discount_val = 0.0
    if discount_type == "percentage":
        discount_val = pre_discount_subtotal * (discount_amount / 100.0)
    else:
        discount_val = discount_amount
    
    discount_val = min(round(discount_val, 2), pre_discount_subtotal)
    
    # Calculate discount factor for line item distribution
    discount_factor = 1.0
    if pre_discount_subtotal > 0:
        discount_factor = (pre_discount_subtotal - discount_val) / pre_discount_subtotal

    # Recalculate line-item taxes and totals
    total_taxable = 0.0
    total_cgst = 0.0
    total_sgst = 0.0
    total_igst = 0.0

    for idx, item in enumerate(items):
        item["sn"] = idx + 1
        qty = float(item.get("qty", 0.0))
        rate = float(item.get("unit_rate", 0.0))
        gst_pct = float(item.get("gst_percentage", 18.0))
        
        # Apply discount factor to item taxable value
        item_pre_discount_taxable = qty * rate
        item_discounted_taxable = round(item_pre_discount_taxable * discount_factor, 2)
        item["discounted_taxable"] = item_discounted_taxable
        total_taxable += item_discounted_taxable

        # GST Math
        if tax_type == "CGST_SGST":
            cgst = round(item_discounted_taxable * (gst_pct / 200.0), 2)
            sgst = round(item_discounted_taxable * (gst_pct / 200.0), 2)
            igst = 0.0
        else: # IGST
            cgst = 0.0
            sgst = 0.0
            igst = round(item_discounted_taxable * (gst_pct / 100.0), 2)

        item["cgst_amount"] = cgst
        item["sgst_amount"] = sgst
        item["igst_amount"] = igst
        item["tax_amount"] = round(cgst + sgst + igst, 2)
        item["total_amount"] = round(item_discounted_taxable + item["tax_amount"], 2)

        total_cgst += cgst
        total_sgst += sgst
        total_igst += igst

    # Round aggregations
    total_taxable = round(total_taxable, 2)
    total_cgst = round(total_cgst, 2)
    total_sgst = round(total_sgst, 2)
    total_igst = round(total_igst, 2)

    # TCS calculation
    base_for_tcs = total_taxable + total_cgst + total_sgst + total_igst + freight_charges
    tcs_amount = round(base_for_tcs * (tcs_percentage / 100.0), 2)
    
    # Grand Total
    grand_total = round(base_for_tcs + tcs_amount, 2)

    # Update doc_data fields
    doc_data["subtotal"] = pre_discount_subtotal
    doc_data["discount_val"] = discount_val # Helper field
    doc_data["cgst_total"] = total_cgst
    doc_data["sgst_total"] = total_sgst
    doc_data["igst_total"] = total_igst
    doc_data["tcs_amount"] = tcs_amount
    doc_data["grand_total"] = grand_total
    doc_data["amount_in_words"] = num_to_words_india(grand_total)

    # Put details inside the table block content so the frontend sees them
    content["items"] = items
    content["subtotal"] = pre_discount_subtotal
    content["discount_val"] = discount_val
    content["cgst_total"] = total_cgst
    content["sgst_total"] = total_sgst
    content["igst_total"] = total_igst
    content["freight_charges"] = freight_charges
    content["tcs_percentage"] = tcs_percentage
    content["tcs_amount"] = tcs_amount
    content["grand_total"] = grand_total
    content["amount_in_words"] = doc_data["amount_in_words"]
    table_block["content"] = content

    return doc_data
