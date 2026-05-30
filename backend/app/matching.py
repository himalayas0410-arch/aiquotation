import difflib
from sqlalchemy.orm import Session
from app import models

def calculate_similarity(s1: str, s2: str) -> float:
    """
    Computes ratio of similarity between two strings (case-insensitive).
    """
    s1 = s1.lower().strip()
    s2 = s2.lower().strip()
    
    # Check for exact substring match
    if s1 == s2:
        return 1.0
    if s1 in s2 or s2 in s1:
        # Give higher weight if one is a subpart of another
        return 0.85 + (min(len(s1), len(s2)) / max(len(s1), len(s2))) * 0.14
        
    return difflib.SequenceMatcher(None, s1, s2).ratio()

def match_single_product(raw_name: str, db: Session) -> dict:
    """
    Tries to match a raw product string to an internal product catalog item.
    Returns matched Product info or None.
    """
    if not raw_name:
        return None
        
    all_products = db.query(models.Product).all()
    best_match = None
    highest_score = 0.0
    
    # Clean raw name for token checking
    raw_cleaned = raw_name.lower().strip()
    
    for prod in all_products:
        prod_name = prod.name.lower().strip()
        
        # Calculate text similarity
        score = calculate_similarity(raw_cleaned, prod_name)
        
        # Check database keywords/aliases for matching
        if prod.keywords:
            keywords_list = [kw.lower().strip() for kw in prod.keywords.split(",")]
            for kw in keywords_list:
                if kw and kw in raw_cleaned:
                    score = max(score, 0.75) # High matching score if keyword matches
        
        if score > highest_score:
            highest_score = score
            best_match = prod
            
    # Set a threshold for match acceptance
    THRESHOLD = 0.55
    if best_match and highest_score >= THRESHOLD:
        return {
            "matched": True,
            "score": highest_score,
            "product_id": best_match.id,
            "name": best_match.name,
            "brand": best_match.brand,
            "hsn": best_match.hsn,
            "gst_percentage": best_match.gst,
            "unit_rate": best_match.price, # Standard pricing
            "category": best_match.category,
            "technical_description": best_match.description_template or best_match.name
        }
        
    return {
        "matched": False,
        "score": highest_score,
        "product_id": None,
        "name": raw_name,
        "brand": "",
        "hsn": "",
        "gst_percentage": 18.0,
        "unit_rate": 0.0,
        "category": "Unmapped",
        "technical_description": raw_name
    }

def match_extracted_items(items: list, db: Session) -> list:
    """
    Runs match_single_product on a list of raw extracted items.
    Updates names, HSNs, rates, and GSTs where matching catalog items exist.
    """
    matched_items = []
    for item in items:
        raw_name = item.get("product_name", "")
        match_result = match_single_product(raw_name, db)
        
        qty = float(item.get("qty", 1.0))
        unit = item.get("unit", "Nos")
        
        # If matched, we can inherit rates and HSN but preserve the quantity
        if match_result and match_result["matched"]:
            matched_items.append({
                "product_name": match_result["name"],
                "technical_description": match_result["technical_description"],
                "hsn_sac": match_result["hsn"] or item.get("hsn_sac", ""),
                "qty": qty,
                "unit": unit,
                # Use standard database rate if the extracted rate is 0.0,
                # otherwise keep extracted rate (to respect vendor pricing files)
                "unit_rate": item.get("unit_rate") if float(item.get("unit_rate", 0.0)) > 0 else match_result["unit_rate"],
                "gst_percentage": match_result["gst_percentage"] or item.get("gst_percentage", 18.0)
            })
        else:
            # Fallback to preserving the exact extracted row
            matched_items.append({
                "product_name": item.get("product_name", ""),
                "technical_description": item.get("technical_description", item.get("product_name", "")),
                "hsn_sac": item.get("hsn_sac", ""),
                "qty": qty,
                "unit": unit,
                "unit_rate": item.get("unit_rate", 0.0),
                "gst_percentage": item.get("gst_percentage", 18.0)
            })
            
    return matched_items
