from fastapi import APIRouter, Depends, HTTPException, UploadFile, File, Form, status
from sqlalchemy.orm import Session
from app.database import get_db
from app import schemas, crud, auth, models
import pandas as pd
import io
from typing import List, Optional

router = APIRouter(
    prefix="/products",
    tags=["products"]
)

@router.get("/", response_model=List[schemas.ProductResponse])
def read_products(
    search: Optional[str] = "",
    category: Optional[str] = "",
    skip: int = 0,
    limit: int = 200,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(auth.get_current_user)
):
    return crud.get_products(db, skip=skip, limit=limit, search=search, category=category)

@router.get("/{product_id}", response_model=schemas.ProductResponse)
def read_product(
    product_id: int, 
    db: Session = Depends(get_db),
    current_user: models.User = Depends(auth.get_current_user)
):
    product = crud.get_product(db, product_id=product_id)
    if not product:
        raise HTTPException(status_code=404, detail="Product not found")
    return product

@router.post("/", response_model=schemas.ProductResponse)
def create_product(
    product: schemas.ProductCreate,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(auth.get_admin_user) # Only admin can add products manually
):
    # Log audit
    crud.create_audit_log(
        db,
        action="create_product",
        details=f"Created product: {product.name}",
        user_id=current_user.id,
        username=current_user.username
    )
    return crud.create_product(db=db, product=product)

@router.post("/import-excel", status_code=status.HTTP_201_CREATED)
async def import_products_excel(
    file: UploadFile = File(...),
    db: Session = Depends(get_db),
    current_user: models.User = Depends(auth.get_admin_user)
):
    """
    Imports catalog list from Excel or CSV files.
    """
    filename = file.filename.lower()
    contents = await file.read()
    
    try:
        if filename.endswith(".csv"):
            df = pd.read_csv(io.BytesIO(contents))
        elif filename.endswith((".xlsx", ".xls")):
            df = pd.read_excel(io.BytesIO(contents))
        else:
            raise HTTPException(status_code=400, detail="Invalid file type. Please upload Excel (.xlsx) or CSV (.csv).")
        
        # Standardize Columns Map
        col_map = {
            "product name": "name", "product_name": "name", "name": "name",
            "brand": "brand", "company": "brand",
            "hsn": "hsn", "hsn/sac": "hsn", "hsn_sac": "hsn",
            "gst": "gst", "gst%": "gst", "gst_percentage": "gst", "tax": "gst",
            "price": "price", "rate": "price", "unit price": "price", "unit_rate": "price", "standard price": "price",
            "category": "category", "type": "category",
            "description": "description_template", "description template": "description_template", "specs": "description_template",
            "keywords": "keywords", "alias": "keywords", "tags": "keywords",
            "stock": "stock", "qty in stock": "stock"
        }
        
        # Rename available columns
        rename_dict = {}
        for col in df.columns:
            cleaned_col = str(col).lower().strip()
            if cleaned_col in col_map:
                rename_dict[col] = col_map[cleaned_col]
        
        df = df.rename(columns=rename_dict)
        
        # Required columns check
        if "name" not in df.columns:
            raise HTTPException(status_code=400, detail="Missing required column: 'Product Name' or 'Name'.")
            
        imported_count = 0
        for _, row in df.iterrows():
            prod_name = str(row["name"]).strip()
            if not prod_name or pd.isna(row["name"]):
                continue
                
            # Populate defaults for optional fields
            brand = str(row["brand"]).strip() if "brand" in df.columns and not pd.isna(row["brand"]) else ""
            hsn = str(row["hsn"]).strip() if "hsn" in df.columns and not pd.isna(row["hsn"]) else ""
            
            try:
                gst = float(row["gst"]) if "gst" in df.columns and not pd.isna(row["gst"]) else 18.0
            except Exception:
                gst = 18.0
                
            try:
                price = float(row["price"]) if "price" in df.columns and not pd.isna(row["price"]) else 0.0
            except Exception:
                price = 0.0
                
            category = str(row["category"]).strip() if "category" in df.columns and not pd.isna(row["category"]) else "General"
            desc = str(row["description_template"]).strip() if "description_template" in df.columns and not pd.isna(row["description_template"]) else ""
            keywords = str(row["keywords"]).strip() if "keywords" in df.columns and not pd.isna(row["keywords"]) else ""
            
            try:
                stock = float(row["stock"]) if "stock" in df.columns and not pd.isna(row["stock"]) else 0.0
            except Exception:
                stock = 0.0
                
            # Check if product already exists to update price/stock or skip
            existing = db.query(models.Product).filter(models.Product.name.ilike(prod_name)).first()
            if existing:
                existing.price = price
                existing.stock = stock
                existing.gst = gst
                if brand: existing.brand = brand
                if hsn: existing.hsn = hsn
                if keywords: existing.keywords = keywords
            else:
                db_prod = models.Product(
                    name=prod_name,
                    brand=brand,
                    hsn=hsn,
                    gst=gst,
                    price=price,
                    category=category,
                    description_template=desc,
                    keywords=keywords,
                    stock=stock
                )
                db.add(db_prod)
            imported_count += 1
            
        db.commit()
        
        crud.create_audit_log(
            db,
            action="import_products",
            details=f"Imported/Updated {imported_count} products from file: {file.filename}.",
            user_id=current_user.id,
            username=current_user.username
        )
        
        return {"message": f"Successfully imported/updated {imported_count} products."}
        
    except Exception as e:
        db.rollback()
        raise HTTPException(status_code=500, detail=f"Failed to process sheet: {str(e)}")

# --- Dependencies Config ---
@router.post("/dependencies", response_model=schemas.ProductDependencyResponse)
def create_dependency(
    dep: schemas.ProductDependencyCreate,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(auth.get_admin_user)
):
    return crud.create_product_dependency(db, dep)

@router.get("/{product_id}/dependencies", response_model=List[schemas.ProductDependencyResponse])
def get_dependencies(
    product_id: int,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(auth.get_current_user)
):
    return crud.get_product_dependencies_list(db, product_id)
