from pydantic import BaseModel, Field
from typing import List, Dict, Any, Optional
from datetime import datetime

# --- Token / Authentication ---
class Token(BaseModel):
    access_token: str
    token_type: str
    role: str
    username: str

class TokenData(BaseModel):
    username: Optional[str] = None
    role: Optional[str] = None

class UserLogin(BaseModel):
    username: str
    password: str

class UserCreate(BaseModel):
    username: str
    email: Optional[str] = None
    password: str
    role: Optional[str] = "staff"

class UserResponse(BaseModel):
    id: int
    username: str
    email: Optional[str] = None
    role: str
    created_at: datetime

    class Config:
        from_attributes = True

# --- Customer ---
class CustomerBase(BaseModel):
    name: str
    address: Optional[str] = None
    gstin: Optional[str] = None
    phone: Optional[str] = None
    email: Optional[str] = None

class CustomerCreate(CustomerBase):
    pass

class CustomerResponse(CustomerBase):
    id: int
    created_at: datetime

    class Config:
        from_attributes = True

# --- Product ---
class ProductBase(BaseModel):
    name: str
    brand: Optional[str] = None
    hsn: Optional[str] = None
    gst: float = 18.0
    price: float = 0.0
    category: Optional[str] = None
    description_template: Optional[str] = None
    specifications: Optional[str] = None
    aliases: Optional[List[str]] = None
    keywords: Optional[str] = None
    stock: float = 0.0

class ProductCreate(ProductBase):
    pass

class ProductResponse(ProductBase):
    id: int
    created_at: datetime

    class Config:
        from_attributes = True

# --- Product Dependency ---
class ProductDependencyBase(BaseModel):
    product_id: int
    required_product_id: int
    quantity_ratio: float = 1.0

class ProductDependencyCreate(ProductDependencyBase):
    pass

class ProductDependencyResponse(ProductDependencyBase):
    id: int
    product: ProductResponse
    required_product: ProductResponse

    class Config:
        from_attributes = True

# --- Document Blocks ---
# Standard Block Structure: {id: str, type: str, content: dict}
class DocumentBlock(BaseModel):
    id: str
    type: str  # "header" | "customer" | "text" | "table" | "terms" | "signature"
    content: Dict[str, Any]

# --- Quotation / Proposal Document ---
class QuotationDocumentBase(BaseModel):
    quotation_number: str
    customer_name: str
    customer_id: Optional[int] = None
    customer_address: Optional[str] = None
    customer_gstin: Optional[str] = None
    date: str
    subject: Optional[str] = None
    
    # Financial modifiers
    discount_amount: float = 0.0
    discount_type: str = "absolute"  # percentage, absolute
    tax_type: str = "CGST_SGST"  # CGST_SGST, IGST
    tcs_percentage: float = 0.0
    freight_charges: float = 0.0
    
    status: str = "draft"
    blocks_json: List[Dict[str, Any]] # Represents the Notion-style block tree
    version: int = 1

class QuotationDocumentCreate(QuotationDocumentBase):
    pass

class QuotationDocumentUpdate(BaseModel):
    customer_name: Optional[str] = None
    customer_id: Optional[int] = None
    customer_address: Optional[str] = None
    customer_gstin: Optional[str] = None
    date: Optional[str] = None
    subject: Optional[str] = None
    
    discount_amount: Optional[float] = None
    discount_type: Optional[str] = None
    tax_type: Optional[str] = None
    tcs_percentage: Optional[float] = None
    freight_charges: Optional[float] = None
    
    status: Optional[str] = None
    blocks_json: Optional[List[Dict[str, Any]]] = None
    version: Optional[int] = None

class QuotationDocumentResponse(QuotationDocumentBase):
    id: int
    subtotal: float
    cgst_total: float
    sgst_total: float
    igst_total: float
    tcs_amount: float
    grand_total: float
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True

# --- AI Intent Engine (NEW architecture) ---

class LiveLineItem(BaseModel):
    """Snapshot of a single row sent to the AI — includes live computed values."""
    id: str
    product_name: str
    qty: float
    unit_rate: float
    gst_percentage: float
    taxable_amount: float
    tax_amount: float
    total_amount: float
    hsn_sac: Optional[str] = None
    unit: Optional[str] = "Nos"

class LiveQuotationState(BaseModel):
    """Full live quotation snapshot sent with every AI intent request."""
    items: List[LiveLineItem]
    tax_type: str = "CGST_SGST"
    discount_amount: float = 0.0
    discount_type: str = "absolute"
    freight_charges: float = 0.0
    tcs_percentage: float = 0.0
    subtotal: float = 0.0
    cgst_total: float = 0.0
    sgst_total: float = 0.0
    igst_total: float = 0.0
    grand_total: float = 0.0

class AIIntentRequest(BaseModel):
    """New: sends full structured quotation state alongside the user's prompt."""
    prompt: str
    quotation_state: LiveQuotationState
    selected_row_id: Optional[str] = None   # The row currently highlighted in the UI
    blocks: List[Dict[str, Any]]             # Full block tree for non-table mutations
    customer_name: Optional[str] = None      # Active customer name for context
    conversation_history: Optional[List[Dict[str, str]]] = None  # [{"role":"user","content":"..."},{"role":"ai","content":"..."}]

class RowMutationDiff(BaseModel):
    """Before/after diff for a single row."""
    row_id: str
    product_name: str
    field: str          # "unit_rate" | "qty" | "gst_percentage" | "row_total"
    before: float
    after: float

class MutationProposal(BaseModel):
    """
    The proposed change computed by the mutation solver.
    Frontend shows this as a preview card before applying.
    """
    intent: str                             # e.g. "set_row_total"
    scope: str                              # "row" | "all" | "discount" | "freight" | "grand_total"
    description: str                        # Human-readable: "Set CP PLUS CAMERA row total to ₹40,000"
    row_diffs: List[RowMutationDiff] = []   # Per-row before/after
    grand_total_before: float = 0.0
    grand_total_after: float = 0.0
    new_blocks: List[Dict[str, Any]] = []   # Updated full block tree after mutation
    new_tax_type: Optional[str] = None
    new_discount_amount: Optional[float] = None
    new_discount_type: Optional[str] = None
    new_freight_charges: Optional[float] = None
    new_tcs_percentage: Optional[float] = None

class AIIntentResponse(BaseModel):
    """Response from /ai/intent endpoint."""
    success: bool
    proposal: Optional[MutationProposal] = None
    message: str                            # User-facing explanation
    clarification_needed: Optional[str] = None  # If LLM returned ambiguous intent
    raw_intent: Optional[Dict[str, Any]] = None  # Debug: the raw parsed intent JSON

# --- AI Commands (LEGACY — kept for backward compat) ---
class AICommandRequest(BaseModel):
    command: str
    blocks: List[Dict[str, Any]]
    tax_type: Optional[str] = "CGST_SGST"
    discount_amount: Optional[float] = 0.0
    discount_type: Optional[str] = "absolute"
    freight_charges: Optional[float] = 0.0
    tcs_percentage: Optional[float] = 0.0

class AICommandResponse(BaseModel):
    blocks: List[Dict[str, Any]]
    tax_type: str
    discount_amount: float
    discount_type: str
    freight_charges: float
    tcs_percentage: float
    message: str
    actions: List[Dict[str, Any]]


# --- Audit Logs ---
class AuditLogResponse(BaseModel):
    id: int
    user_id: Optional[int]
    username: Optional[str]
    action: str
    details: Optional[str]
    created_at: datetime

    class Config:
        from_attributes = True

# --- Excel Ingestion & Extraction Review ---
class ExcelMappingRequest(BaseModel):
    filename: str
    sheet_name: str
    column_mapping: Dict[str, str]

class ExtractionReviewItem(BaseModel):
    raw_name: str
    matched_product_id: Optional[int] = None
    matched_name: Optional[str] = None
    confidence: float
    qty: float
    unit_rate: float
    gst_percentage: float
    hsn_sac: str
    technical_description: str
    ignored: bool = False

class ExtractionReviewResponse(BaseModel):
    file_type: str  # "pdf_image" | "excel_csv"
    filename: str
    customer: CustomerBase
    items: List[ExtractionReviewItem]

class ExcelAnalysisResponse(BaseModel):
    file_type: str = "excel_csv"
    filename: str
    sheets: List[str]
    selected_sheet: str
    headers: List[str]
    suggested_mapping: Dict[str, str]
    raw_rows: List[List[Any]]

# --- Proposal Generation ---
class ProposalGenerateRequest(BaseModel):
    instruction: str
    customer_info: Dict[str, Any]
    items: List[Dict[str, Any]]
    totals: Dict[str, float]

class ProposalGenerateResponse(BaseModel):
    subject: str
    introduction: str
    terms_and_conditions: str
    closing: str

class LocalFileProcessRequest(BaseModel):
    file_path: str

