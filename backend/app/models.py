import datetime
from sqlalchemy import Column, Integer, String, Float, DateTime, Text, ForeignKey, JSON
from sqlalchemy.orm import relationship
from app.database import Base

class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True)
    username = Column(String, unique=True, index=True, nullable=False)
    email = Column(String, unique=True, index=True, nullable=True)
    password_hash = Column(String, nullable=False)
    role = Column(String, default="staff")  # admin, staff
    created_at = Column(DateTime, default=datetime.datetime.utcnow)

class Customer(Base):
    __tablename__ = "customers"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String, index=True, nullable=False)
    address = Column(Text, nullable=True)
    gstin = Column(String, index=True, nullable=True)
    phone = Column(String, nullable=True)
    email = Column(String, nullable=True)
    created_at = Column(DateTime, default=datetime.datetime.utcnow)

class Product(Base):
    __tablename__ = "products"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String, index=True, nullable=False)
    brand = Column(String, index=True, nullable=True)
    hsn = Column(String, nullable=True)
    gst = Column(Float, default=18.0)  # default 18% GST
    price = Column(Float, default=0.0)
    category = Column(String, index=True, nullable=True)
    description_template = Column(Text, nullable=True)
    specifications = Column(Text, nullable=True)
    aliases = Column(JSON, nullable=True) # JSON list of string aliases/synonyms
    keywords = Column(String, nullable=True)  # comma separated list for matching
    stock = Column(Float, default=0.0)
    created_at = Column(DateTime, default=datetime.datetime.utcnow)

class ProductDependency(Base):
    __tablename__ = "product_dependencies"

    id = Column(Integer, primary_key=True, index=True)
    product_id = Column(Integer, ForeignKey("products.id", ondelete="CASCADE"), nullable=False)
    required_product_id = Column(Integer, ForeignKey("products.id", ondelete="CASCADE"), nullable=False)
    quantity_ratio = Column(Float, default=1.0) # e.g. 1 camera needs 1 connector or 1.5 meters cable

    # Relationships
    product = relationship("Product", foreign_keys=[product_id])
    required_product = relationship("Product", foreign_keys=[required_product_id])

class QuotationDocument(Base):
    __tablename__ = "quotation_documents"

    id = Column(Integer, primary_key=True, index=True)
    quotation_number = Column(String, unique=True, index=True, nullable=False)
    customer_id = Column(Integer, ForeignKey("customers.id", ondelete="SET NULL"), nullable=True)
    customer_name = Column(String, index=True, nullable=False)
    customer_address = Column(Text, nullable=True)
    customer_gstin = Column(String, index=True, nullable=True)
    date = Column(String, nullable=False) # Store as string YYYY-MM-DD
    subject = Column(String, nullable=True)
    
    # Financial summary (Calculated deterministically)
    subtotal = Column(Float, default=0.0) # Sum of line taxables
    discount_amount = Column(Float, default=0.0)
    discount_type = Column(String, default="absolute") # percentage, absolute
    tax_type = Column(String, default="CGST_SGST") # CGST_SGST, IGST
    cgst_total = Column(Float, default=0.0)
    sgst_total = Column(Float, default=0.0)
    igst_total = Column(Float, default=0.0)
    tcs_percentage = Column(Float, default=0.0)
    tcs_amount = Column(Float, default=0.0)
    freight_charges = Column(Float, default=0.0)
    grand_total = Column(Float, default=0.0)
    
    status = Column(String, default="draft")  # draft, finalized, revision
    
    # Dynamic document blocks stored as JSON structure (list of blocks)
    # Each block: {id, type: "header"|"customer"|"text"|"table"|"terms"|"signature", content: {...}}
    blocks_json = Column(JSON, nullable=False)
    
    version = Column(Integer, default=1)
    
    created_at = Column(DateTime, default=datetime.datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.datetime.utcnow, onupdate=datetime.datetime.utcnow)

class AuditLog(Base):
    __tablename__ = "audit_logs"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, nullable=True)
    username = Column(String, nullable=True)
    action = Column(String, nullable=False) # e.g. "create_quotation", "update_block", "pdf_export"
    details = Column(Text, nullable=True)
    created_at = Column(DateTime, default=datetime.datetime.utcnow)
