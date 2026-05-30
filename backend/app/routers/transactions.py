from fastapi import APIRouter, Depends, HTTPException, UploadFile, File as FastAPIFile
from sqlalchemy.orm import Session
from app.database import get_db
from app import schemas, auth, models
from app.config import settings
import os
import datetime
import shutil
from typing import Optional

router = APIRouter(
    prefix="/transactions",
    tags=["transactions"]
)

UPLOAD_DIR = settings.UPLOAD_DIR
os.makedirs(UPLOAD_DIR, exist_ok=True)


def _next_relationship_id(db: Session) -> str:
    """Generate the next REL-XXXX id."""
    last = db.query(models.TransactionRecord).order_by(models.TransactionRecord.id.desc()).first()
    next_num = 1 if not last else last.id + 1
    return f"REL-{next_num:04d}"


def _add_timeline(db: Session, transaction_id: int, event_type: str, description: str, user_id: int = None):
    evt = models.TransactionTimeline(
        transaction_id=transaction_id,
        event_type=event_type,
        description=description,
        created_by=user_id,
    )
    db.add(evt)


def _build_overview(db: Session, txn: models.TransactionRecord) -> schemas.TransactionOverview:
    pq_count = 0
    sq_count = 0
    for tq in txn.quotations:
        qt = tq.quotation
        q_type = qt.quotation_type if qt else "sales"
        if q_type == "purchase":
            pq_count += 1
        else:
            sq_count += 1

    docs_count = db.query(models.UploadedFile).filter(models.UploadedFile.transaction_id == txn.id).count()
    matches_count = db.query(models.QuotationRelationship).filter(
        models.QuotationRelationship.transaction_id == txn.id,
        models.QuotationRelationship.purchase_qodata_id.isnot(None),
    ).count()

    return schemas.TransactionOverview(
        id=txn.id,
        relationship_id=txn.relationship_id,
        vendor_name=txn.vendor.name if txn.vendor else None,
        customer_name=txn.customer.name if txn.customer else None,
        vendor_id=txn.vendor_id,
        customer_id=txn.customer_id,
        status=txn.status or "Active",
        created_at=txn.created_at.isoformat() if txn.created_at else None,
        updated_at=txn.updated_at.isoformat() if txn.updated_at else None,
        purchase_quotes_count=pq_count,
        sales_quotes_count=sq_count,
        products_matched=matches_count,
        documents_attached=docs_count,
    )


# ---------- CRUD ----------

@router.get("/", response_model=schemas.TransactionListResponse)
def list_transactions(
    search: Optional[str] = "",
    status: Optional[str] = "",
    skip: int = 0,
    limit: int = 50,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(auth.get_current_user),
):
    q = db.query(models.TransactionRecord)
    if search:
        q = q.filter(models.TransactionRecord.relationship_id.ilike(f"%{search}%"))
    if status:
        q = q.filter(models.TransactionRecord.status == status)
    total = q.count()
    txns = q.order_by(models.TransactionRecord.id.desc()).offset(skip).limit(limit).all()

    items = []
    for txn in txns:
        ov = _build_overview(db, txn)
        items.append(schemas.TransactionListItem(
            id=ov.id,
            relationship_id=ov.relationship_id,
            vendor_name=ov.vendor_name,
            customer_name=ov.customer_name,
            status=ov.status,
            created_at=ov.created_at,
            purchase_quotes_count=ov.purchase_quotes_count,
            sales_quotes_count=ov.sales_quotes_count,
            products_matched=ov.products_matched,
            documents_attached=ov.documents_attached,
        ))
    return schemas.TransactionListResponse(transactions=items, total=total)


@router.post("/", response_model=schemas.TransactionOverview)
def create_transaction(
    payload: schemas.TransactionCreate,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(auth.get_current_user),
):
    rel_id = _next_relationship_id(db)
    txn = models.TransactionRecord(
        relationship_id=rel_id,
        vendor_id=payload.vendor_id,
        customer_id=payload.customer_id,
        status=payload.status or "Active",
    )
    db.add(txn)
    db.flush()
    _add_timeline(db, txn.id, "created", f"Relationship {rel_id} created", current_user.id)
    db.commit()
    db.refresh(txn)
    return _build_overview(db, txn)


@router.get("/{transaction_id}", response_model=schemas.TransactionDetailResponse)
def get_transaction_detail(
    transaction_id: int,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(auth.get_current_user),
):
    txn = db.query(models.TransactionRecord).filter(models.TransactionRecord.id == transaction_id).first()
    if not txn:
        raise HTTPException(status_code=404, detail="Relationship not found")

    overview = _build_overview(db, txn)

    purchase_quotes = []
    sales_quotes = []
    for tq in txn.quotations:
        qt = tq.quotation
        if not qt:
            continue
        q_type = qt.quotation_type if qt else "sales"
        item = schemas.TransactionQuotationItem(
            qoid=qt.id,
            quotation_number=qt.quotation_number or "",
            quotation_type=q_type,
            party_name=qt.customer_name,
            grand_total=qt.grand_total or 0.0,
            date=qt.date,
            attached_at=tq.attached_at.isoformat() if tq.attached_at else None,
        )
        if q_type == "purchase":
            purchase_quotes.append(item)
        else:
            sales_quotes.append(item)

    # Files
    files_db = db.query(models.UploadedFile).filter(models.UploadedFile.transaction_id == txn.id).all()
    files = [
        schemas.TransactionFileItem(
            id=f.id,
            filename=f.filename,
            upload_date=f.upload_date.isoformat() if f.upload_date else None,
        )
        for f in files_db
    ]

    # Timeline
    timeline_db = db.query(models.TransactionTimeline).filter(
        models.TransactionTimeline.transaction_id == txn.id
    ).order_by(models.TransactionTimeline.created_date.desc()).all()
    timeline = [
        schemas.TransactionTimelineItem(
            id=t.id,
            event_type=t.event_type,
            description=t.description,
            created_date=t.created_date.isoformat() if t.created_date else None,
        )
        for t in timeline_db
    ]

    # Product matches
    matches_db = db.query(models.QuotationRelationship).filter(
        models.QuotationRelationship.transaction_id == txn.id,
        models.QuotationRelationship.purchase_qodata_id.isnot(None),
    ).all()
    product_matches = []
    for m in matches_db:
        p_name = None
        s_name = None
        p_qty = None
        s_qty = None
        p_cost = None
        s_cost = None
        if m.purchase_qodata:
            p_name = m.purchase_qodata.product_alias or (m.purchase_qodata.product.name if m.purchase_qodata.product else None)
            p_qty = m.purchase_qodata.quantity
            p_cost = m.purchase_qodata.cost
        if m.sales_qodata:
            s_name = m.sales_qodata.product_alias or (m.sales_qodata.product.name if m.sales_qodata.product else None)
            s_qty = m.sales_qodata.quantity
            s_cost = m.sales_qodata.cost
        product_matches.append(schemas.TransactionProductMatch(
            id=m.id,
            purchase_product=p_name,
            sales_product=s_name,
            purchase_qty=p_qty,
            sales_qty=s_qty,
            purchase_cost=p_cost,
            sales_cost=s_cost,
            status=m.status or "linked",
        ))

    return schemas.TransactionDetailResponse(
        overview=overview,
        purchase_quotes=purchase_quotes,
        sales_quotes=sales_quotes,
        files=files,
        timeline=timeline,
        product_matches=product_matches,
    )


@router.put("/{transaction_id}", response_model=schemas.TransactionOverview)
def update_transaction(
    transaction_id: int,
    payload: schemas.TransactionUpdate,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(auth.get_current_user),
):
    txn = db.query(models.TransactionRecord).filter(models.TransactionRecord.id == transaction_id).first()
    if not txn:
        raise HTTPException(status_code=404, detail="Relationship not found")
    if payload.vendor_id is not None:
        txn.vendor_id = payload.vendor_id
    if payload.customer_id is not None:
        txn.customer_id = payload.customer_id
    if payload.status is not None:
        old_status = txn.status
        txn.status = payload.status
        _add_timeline(db, txn.id, "status_changed", f"Status changed from {old_status} to {payload.status}", current_user.id)
    txn.updated_at = datetime.datetime.utcnow()
    db.commit()
    db.refresh(txn)
    return _build_overview(db, txn)


@router.delete("/{transaction_id}")
def delete_transaction(
    transaction_id: int,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(auth.get_current_user),
):
    txn = db.query(models.TransactionRecord).filter(models.TransactionRecord.id == transaction_id).first()
    if not txn:
        raise HTTPException(status_code=404, detail="Relationship not found")
    db.delete(txn)
    db.commit()
    return {"detail": "Relationship deleted"}


# ---------- Quotation Attachment ----------

@router.post("/{transaction_id}/quotations")
def attach_quotation(
    transaction_id: int,
    qoid: int,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(auth.get_current_user),
):
    txn = db.query(models.TransactionRecord).filter(models.TransactionRecord.id == transaction_id).first()
    if not txn:
        raise HTTPException(status_code=404, detail="Relationship not found")
    qt = db.query(models.QuotOrder).filter(models.QuotOrder.id == qoid).first()
    if not qt:
        raise HTTPException(status_code=404, detail="Quotation not found")

    # Already attached?
    existing = db.query(models.TransactionQuotation).filter(
        models.TransactionQuotation.transaction_id == transaction_id,
        models.TransactionQuotation.qoid == qoid,
    ).first()
    if existing:
        raise HTTPException(status_code=400, detail="Quotation already attached to this relationship")

    tq = models.TransactionQuotation(transaction_id=transaction_id, qoid=qoid)
    db.add(tq)

    q_type = qt.quotation_type
    party_name = qt.customer_name

    # Auto-populate vendor/customer
    if q_type == "purchase" and not txn.vendor_id and qt.customer_id:
        txn.vendor_id = qt.customer_id
    elif q_type != "purchase" and not txn.customer_id and qt.customer_id:
        txn.customer_id = qt.customer_id
    txn.updated_at = datetime.datetime.utcnow()

    _add_timeline(
        db, txn.id, "quotation_attached",
        f"{q_type.capitalize()} Quote {qt.quotation_number or qoid} ({party_name}) attached",
        current_user.id,
    )
    db.commit()
    return {"detail": "Quotation attached", "relationship_id": txn.relationship_id}


@router.delete("/{transaction_id}/quotations/{qoid}")
def detach_quotation(
    transaction_id: int,
    qoid: int,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(auth.get_current_user),
):
    tq = db.query(models.TransactionQuotation).filter(
        models.TransactionQuotation.transaction_id == transaction_id,
        models.TransactionQuotation.qoid == qoid,
    ).first()
    if not tq:
        raise HTTPException(status_code=404, detail="Quotation not attached to this relationship")

    qt = db.query(models.QuotOrder).filter(models.QuotOrder.id == qoid).first()
    q_no = qt.quotation_number if qt else str(qoid)

    db.delete(tq)
    _add_timeline(db, transaction_id, "quotation_removed", f"Quotation {q_no} removed", current_user.id)
    db.commit()
    return {"detail": "Quotation detached"}


# ---------- File Attachment ----------

@router.post("/{transaction_id}/files")
async def attach_file(
    transaction_id: int,
    file: UploadFile = FastAPIFile(...),
    db: Session = Depends(get_db),
    current_user: models.User = Depends(auth.get_current_user),
):
    txn = db.query(models.TransactionRecord).filter(models.TransactionRecord.id == transaction_id).first()
    if not txn:
        raise HTTPException(status_code=404, detail="Relationship not found")

    safe_filename = f"rel_{transaction_id}_{file.filename.replace(' ', '_')}"
    dest_path = os.path.join(UPLOAD_DIR, safe_filename)
    with open(dest_path, "wb") as f:
        shutil.copyfileobj(file.file, f)

    uploaded = models.UploadedFile(
        filename=file.filename,
        file_path=dest_path,
        transaction_id=transaction_id,
    )
    db.add(uploaded)
    _add_timeline(db, txn.id, "document_attached", f"Document '{file.filename}' attached", current_user.id)
    txn.updated_at = datetime.datetime.utcnow()
    db.commit()
    db.refresh(uploaded)
    return {"detail": "File attached", "file_id": uploaded.id, "filename": file.filename}


@router.delete("/{transaction_id}/files/{file_id}")
def remove_file(
    transaction_id: int,
    file_id: int,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(auth.get_current_user),
):
    f = db.query(models.UploadedFile).filter(
        models.UploadedFile.id == file_id,
        models.UploadedFile.transaction_id == transaction_id,
    ).first()
    if not f:
        raise HTTPException(status_code=404, detail="File not found in this relationship")
    fname = f.filename
    _add_timeline(db, transaction_id, "document_removed", f"Document '{fname}' removed", current_user.id)
    db.delete(f)
    db.commit()
    return {"detail": "File removed"}


# ---------- Product Matching ----------

@router.post("/{transaction_id}/product-match")
def create_product_match(
    transaction_id: int,
    purchase_qodata_id: int,
    sales_qodata_id: int,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(auth.get_current_user),
):
    txn = db.query(models.TransactionRecord).filter(models.TransactionRecord.id == transaction_id).first()
    if not txn:
        raise HTTPException(status_code=404, detail="Relationship not found")

    p_item = db.query(models.QOData).filter(models.QOData.id == purchase_qodata_id).first()
    s_item = db.query(models.QOData).filter(models.QOData.id == sales_qodata_id).first()
    if not p_item or not s_item:
        raise HTTPException(status_code=404, detail="Line item(s) not found")

    rel = models.QuotationRelationship(
        purchase_qoid=p_item.quotation_id,
        sales_qoid=s_item.quotation_id,
        purchase_qodata_id=purchase_qodata_id,
        sales_qodata_id=sales_qodata_id,
        product_id=p_item.product_id or s_item.product_id,
        transaction_id=transaction_id,
        status="linked",
    )
    db.add(rel)

    p_name = p_item.product_alias or "Unknown"
    s_name = s_item.product_alias or "Unknown"
    _add_timeline(db, txn.id, "product_matched", f"Matched '{p_name}' ↔ '{s_name}'", current_user.id)
    db.commit()
    db.refresh(rel)
    return {"detail": "Product match created", "match_id": rel.id}


@router.delete("/{transaction_id}/product-match/{match_id}")
def remove_product_match(
    transaction_id: int,
    match_id: int,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(auth.get_current_user),
):
    m = db.query(models.QuotationRelationship).filter(
        models.QuotationRelationship.id == match_id,
        models.QuotationRelationship.transaction_id == transaction_id,
    ).first()
    if not m:
        raise HTTPException(status_code=404, detail="Product match not found")
    _add_timeline(db, transaction_id, "product_unmatched", f"Product match #{match_id} removed", current_user.id)
    db.delete(m)
    db.commit()
    return {"detail": "Product match removed"}
