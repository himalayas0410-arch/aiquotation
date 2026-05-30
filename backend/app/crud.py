from sqlalchemy.orm import Session
from sqlalchemy import or_
from app import models, schemas, auth, calculation_engine
import datetime
from typing import List, Optional, Dict, Any
import json

# --- User CRUD ---
def get_user_by_username(db: Session, username: str) -> Optional[models.User]:
    return db.query(models.User).filter(models.User.username == username).first()

def create_user(db: Session, user_in: schemas.UserCreate) -> models.User:
    hashed_password = auth.get_password_hash(user_in.password)
    db_user = models.User(
        username=user_in.username,
        email=user_in.email,
        password_hash=hashed_password,
        role=user_in.role or "staff"
    )
    db.add(db_user)
    db.commit()
    db.refresh(db_user)
    return db_user

# --- Customer CRUD ---
def get_customer(db: Session, customer_id: int) -> Optional[models.Customer]:
    return db.query(models.Customer).filter(models.Customer.id == customer_id).first()

def get_customers(db: Session, skip: int = 0, limit: int = 100, search: str = "") -> List[models.Customer]:
    query = db.query(models.Customer)
    if search:
        query = query.filter(
            or_(
                models.Customer.name.ilike(f"%{search}%"),
                models.Customer.gstin.ilike(f"%{search}%"),
                models.Customer.email.ilike(f"%{search}%")
            )
        )
    return query.offset(skip).limit(limit).all()

def create_customer(db: Session, customer: schemas.CustomerCreate) -> models.Customer:
    db_customer = models.Customer(**customer.model_dump())
    db.add(db_customer)
    db.commit()
    db.refresh(db_customer)
    return db_customer

# --- Product CRUD ---
def get_product(db: Session, product_id: int) -> Optional[models.Product]:
    return db.query(models.Product).filter(models.Product.id == product_id).first()

def get_products(db: Session, skip: int = 0, limit: int = 200, search: str = "", category: str = "") -> List[models.Product]:
    query = db.query(models.Product)
    if search:
        query = query.filter(
            or_(
                models.Product.name.ilike(f"%{search}%"),
                models.Product.brand.ilike(f"%{search}%"),
                models.Product.keywords.ilike(f"%{search}%")
            )
        )
    if category:
        query = query.filter(models.Product.category == category)
    return query.offset(skip).limit(limit).all()

def create_product(db: Session, product: schemas.ProductCreate) -> models.Product:
    db_product = models.Product(**product.model_dump())
    db.add(db_product)
    db.commit()
    db.refresh(db_product)
    return db_product

# --- Product Dependencies CRUD ---
def create_product_dependency(db: Session, dep: schemas.ProductDependencyCreate) -> models.ProductDependency:
    db_dep = models.ProductDependency(
        product_id=dep.product_id,
        required_product_id=dep.required_product_id,
        quantity_ratio=dep.quantity_ratio
    )
    db.add(db_dep)
    db.commit()
    db.refresh(db_dep)
    return db_dep

def get_product_dependencies_list(db: Session, product_id: int) -> List[models.ProductDependency]:
    return db.query(models.ProductDependency).filter(models.ProductDependency.product_id == product_id).all()

# --- Quotation Documents CRUD ---
def get_quotation(db: Session, quotation_id: int) -> Optional[models.QuotationDocument]:
    return db.query(models.QuotationDocument).filter(models.QuotationDocument.id == quotation_id).first()

def get_quotation_by_number(db: Session, quotation_number: str) -> Optional[models.QuotationDocument]:
    return db.query(models.QuotationDocument).filter(models.QuotationDocument.quotation_number == quotation_number).first()

def get_quotations(db: Session, skip: int = 0, limit: int = 50, search: str = "", status: str = "") -> List[models.QuotationDocument]:
    query = db.query(models.QuotationDocument)
    if search:
        query = query.filter(
            or_(
                models.QuotationDocument.quotation_number.ilike(f"%{search}%"),
                models.QuotationDocument.customer_name.ilike(f"%{search}%"),
                models.QuotationDocument.subject.ilike(f"%{search}%")
            )
        )
    if status:
        query = query.filter(models.QuotationDocument.status == status)
    return query.order_by(models.QuotationDocument.created_at.desc()).offset(skip).limit(limit).all()

def create_quotation(db: Session, q_doc: schemas.QuotationDocumentCreate) -> models.QuotationDocument:
    # 1. Prepare data dictionary
    doc_data = q_doc.model_dump()
    
    # 2. Run calculations to generate totals deterministically
    calculated_data = calculation_engine.calculate_quotation(doc_data)
    
    # Remove helpers that are not columns in the DB model
    calculated_data.pop("discount_val", None)
    calculated_data.pop("amount_in_words", None)
    
    # 3. Create ORM Model
    db_q_doc = models.QuotationDocument(**calculated_data)
    
    db.add(db_q_doc)
    db.commit()
    db.refresh(db_q_doc)
    return db_q_doc

def update_quotation(db: Session, quotation_id: int, q_update: schemas.QuotationDocumentUpdate) -> Optional[models.QuotationDocument]:
    db_q_doc = get_quotation(db, quotation_id)
    if not db_q_doc:
        return None
        
    # Standard field mapping
    update_data = q_update.model_dump(exclude_unset=True)
    
    # Merge existing model fields into a dict to rerun calculation
    doc_dict = {
        "quotation_number": db_q_doc.quotation_number,
        "customer_name": db_q_doc.customer_name,
        "customer_id": db_q_doc.customer_id,
        "customer_address": db_q_doc.customer_address,
        "customer_gstin": db_q_doc.customer_gstin,
        "date": db_q_doc.date,
        "subject": db_q_doc.subject,
        "discount_amount": db_q_doc.discount_amount,
        "discount_type": db_q_doc.discount_type,
        "tax_type": db_q_doc.tax_type,
        "tcs_percentage": db_q_doc.tcs_percentage,
        "freight_charges": db_q_doc.freight_charges,
        "status": db_q_doc.status,
        "blocks_json": db_q_doc.blocks_json,
        "version": db_q_doc.version
    }
    
    # Apply updates to temporary dict
    for key, val in update_data.items():
        doc_dict[key] = val
        
    # Increment version if updating block details
    if "blocks_json" in update_data:
        doc_dict["version"] = doc_dict.get("version", 1) + 1
        
    # Rerun calculation engine
    calculated_data = calculation_engine.calculate_quotation(doc_dict)
    
    # Remove helpers that are not columns in the DB model
    calculated_data.pop("discount_val", None)
    calculated_data.pop("amount_in_words", None)
    
    # Save back to database
    for key, val in calculated_data.items():
        setattr(db_q_doc, key, val)
        
    db_q_doc.updated_at = datetime.datetime.utcnow()
    db.commit()
    db.refresh(db_q_doc)
    return db_q_doc

def duplicate_quotation(db: Session, quotation_id: int, new_number: str) -> Optional[models.QuotationDocument]:
    db_q_doc = get_quotation(db, quotation_id)
    if not db_q_doc:
        return None
        
    # Copy all fields, overwrite quotation number and reset metadata
    dup_q = models.QuotationDocument(
        quotation_number=new_number,
        customer_id=db_q_doc.customer_id,
        customer_name=db_q_doc.customer_name,
        customer_address=db_q_doc.customer_address,
        customer_gstin=db_q_doc.customer_gstin,
        date=datetime.date.today().isoformat(),
        subject=f"Copy of {db_q_doc.subject}" if db_q_doc.subject else "Duplicate Quotation",
        
        subtotal=db_q_doc.subtotal,
        discount_amount=db_q_doc.discount_amount,
        discount_type=db_q_doc.discount_type,
        tax_type=db_q_doc.tax_type,
        cgst_total=db_q_doc.cgst_total,
        sgst_total=db_q_doc.sgst_total,
        igst_total=db_q_doc.igst_total,
        tcs_percentage=db_q_doc.tcs_percentage,
        tcs_amount=db_q_doc.tcs_amount,
        freight_charges=db_q_doc.freight_charges,
        grand_total=db_q_doc.grand_total,
        status="draft",
        blocks_json=db_q_doc.blocks_json,
        version=1
    )
    
    db.add(dup_q)
    db.commit()
    db.refresh(dup_q)
    return dup_q

# --- Audit Logs CRUD ---
def create_audit_log(db: Session, action: str, details: str, user_id: Optional[int] = None, username: Optional[str] = None) -> models.AuditLog:
    log = models.AuditLog(
        user_id=user_id,
        username=username,
        action=action,
        details=details
    )
    db.add(log)
    db.commit()
    db.refresh(log)
    return log

def get_audit_logs(db: Session, skip: int = 0, limit: int = 100) -> List[models.AuditLog]:
    return db.query(models.AuditLog).order_by(models.AuditLog.created_at.desc()).offset(skip).limit(limit).all()
