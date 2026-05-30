from sqlalchemy.orm import Session
from app import models

def get_product_dependencies(product_id: int, quantity: float, db: Session):
    """
    Looks up dependency rules for a specific product and recommends additions
    with appropriate quantities.
    """
    dependencies = db.query(models.ProductDependency).filter(
        models.ProductDependency.product_id == product_id
    ).all()
    
    suggestions = []
    for dep in dependencies:
        req_product = dep.required_product
        suggested_qty = quantity * dep.quantity_ratio
        suggestions.append({
            "product_id": req_product.id,
            "name": req_product.name,
            "brand": req_product.brand,
            "hsn": req_product.hsn,
            "gst_percentage": req_product.gst,
            "unit_rate": req_product.price,
            "qty": suggested_qty,
            "unit": "Nos" if dep.quantity_ratio % 1 == 0 else "Mtr",
            "category": req_product.category,
            "technical_description": req_product.description_template or f"Standard accessory for {dep.product.name}"
        })
    return suggestions

def resolve_document_dependencies(blocks: list, db: Session) -> list:
    """
    Scans a document's table block items and returns a list of accessory suggestions.
    Checks which dependencies are already present to avoid duplicate warnings.
    """
    table_block = None
    for block in blocks:
        if block.get("type") == "table":
            table_block = block
            break
            
    if not table_block:
        return []
        
    items = table_block.get("content", {}).get("items", [])
    if not items:
        return []
        
    # Map existing items by name or product_id for checking duplicates
    existing_names = {item.get("product_name", "").lower().strip() for item in items}
    
    suggestions = []
    for item in items:
        # Resolve by fuzzy-matching or looking up product in DB
        prod_name = item.get("product_name", "")
        qty = float(item.get("qty", 1.0))
        
        # Simple DB lookup by exact name
        db_product = db.query(models.Product).filter(
            models.Product.name.ilike(prod_name)
        ).first()
        
        if db_product:
            deps = get_product_dependencies(db_product.id, qty, db)
            for dep in deps:
                # Suggest only if not already added to the document table
                if dep["name"].lower().strip() not in existing_names:
                    suggestions.append(dep)
                    
    return suggestions
