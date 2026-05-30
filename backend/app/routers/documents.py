from fastapi import APIRouter, Depends, HTTPException, status, Response
from fastapi.responses import FileResponse, HTMLResponse
from sqlalchemy.orm import Session
from app.database import get_db
from app import schemas, crud, auth, models, calculation_engine, llm, pdf_generator, graph_engine, mutation_solver
from app.config import settings
import os
import datetime
from typing import List, Optional, Dict, Any
import uuid

router = APIRouter(
    prefix="/documents",
    tags=["documents"]
)

# Export directory — resolved relative to user Documents directory
EXPORT_DIR = settings.EXPORT_DIR
os.makedirs(EXPORT_DIR, exist_ok=True)

@router.get("/", response_model=List[schemas.QuotationDocumentResponse])
def read_quotations(
    search: Optional[str] = "",
    status: Optional[str] = "",
    skip: int = 0,
    limit: int = 50,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(auth.get_current_user)
):
    return crud.get_quotations(db, skip=skip, limit=limit, search=search, status=status)

@router.get("/{quotation_id}", response_model=schemas.QuotationDocumentResponse)
def read_quotation(
    quotation_id: int, 
    db: Session = Depends(get_db),
    current_user: models.User = Depends(auth.get_current_user)
):
    q_doc = crud.get_quotation(db, quotation_id=quotation_id)
    if not q_doc:
        raise HTTPException(status_code=404, detail="Document not found")
    return q_doc

@router.post("/", response_model=schemas.QuotationDocumentResponse)
def create_quotation(
    q_doc: schemas.QuotationDocumentCreate,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(auth.get_current_user)
):
    # Log audit
    crud.create_audit_log(
        db,
        action="create_quotation",
        details=f"Created quotation document: {q_doc.quotation_number}",
        user_id=current_user.id,
        username=current_user.username
    )
    return crud.create_quotation(db=db, q_doc=q_doc)

@router.put("/{quotation_id}", response_model=schemas.QuotationDocumentResponse)
def update_quotation(
    quotation_id: int,
    q_update: schemas.QuotationDocumentUpdate,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(auth.get_current_user)
):
    updated = crud.update_quotation(db, quotation_id=quotation_id, q_update=q_update)
    if not updated:
        raise HTTPException(status_code=404, detail="Document not found")
        
    crud.create_audit_log(
        db,
        action="update_quotation",
        details=f"Updated details on document {updated.quotation_number} to version {updated.version}.",
        user_id=current_user.id,
        username=current_user.username
    )
    return updated

@router.post("/{quotation_id}/duplicate", response_model=schemas.QuotationDocumentResponse)
def duplicate_quotation(
    quotation_id: int,
    new_number: str,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(auth.get_current_user)
):
    # Check if number already exists
    existing = crud.get_quotation_by_number(db, quotation_number=new_number)
    if existing:
        raise HTTPException(status_code=400, detail="Quotation number already in use.")
        
    dup = crud.duplicate_quotation(db, quotation_id=quotation_id, new_number=new_number)
    if not dup:
        raise HTTPException(status_code=404, detail="Original document not found")
        
    crud.create_audit_log(
        db,
        action="duplicate_quotation",
        details=f"Duplicated quotation {quotation_id} to new quotation {new_number}.",
        user_id=current_user.id,
        username=current_user.username
    )
    return dup

# --- A4 PDF Export Subsystem ---
@router.get("/{quotation_id}/pdf")
def get_compiled_pdf(
    quotation_id: int,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(auth.get_current_user)
):
    q_doc = crud.get_quotation(db, quotation_id=quotation_id)
    if not q_doc:
        raise HTTPException(status_code=404, detail="Quotation document not found")
        
    pdf_filename = f"Quotation_{q_doc.quotation_number.replace('/', '_')}.pdf"
    pdf_path = os.path.join(EXPORT_DIR, pdf_filename)
    
    # Serialize DB model to dict
    doc_dict = {
        "quotation_number": q_doc.quotation_number,
        "customer_name": q_doc.customer_name,
        "customer_address": q_doc.customer_address,
        "customer_gstin": q_doc.customer_gstin,
        "date": q_doc.date,
        "subject": q_doc.subject,
        "subtotal": q_doc.subtotal,
        "discount_amount": q_doc.discount_amount,
        "discount_type": q_doc.discount_type,
        "tax_type": q_doc.tax_type,
        "cgst_total": q_doc.cgst_total,
        "sgst_total": q_doc.sgst_total,
        "igst_total": q_doc.igst_total,
        "tcs_percentage": q_doc.tcs_percentage,
        "tcs_amount": q_doc.tcs_amount,
        "freight_charges": q_doc.freight_charges,
        "grand_total": q_doc.grand_total,
        "amount_in_words": calculation_engine.num_to_words_india(q_doc.grand_total),
        "blocks_json": q_doc.blocks_json
    }
    
    success = pdf_generator.compile_pdf(doc_dict, pdf_path)
    if not success:
         raise HTTPException(status_code=500, detail="Puppeteer PDF engine failed to compile document.")
         
    crud.create_audit_log(
        db,
        action="export_pdf",
        details=f"Exported PDF for quotation {q_doc.quotation_number}.",
        user_id=current_user.id,
        username=current_user.username
    )
    
    return FileResponse(
        pdf_path, 
        media_type="application/pdf", 
        filename=pdf_filename
    )

@router.get("/{quotation_id}/preview-html", response_class=HTMLResponse)
def get_preview_html(
    quotation_id: int,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(auth.get_current_user)
):
    q_doc = crud.get_quotation(db, quotation_id=quotation_id)
    if not q_doc:
        raise HTTPException(status_code=404, detail="Quotation document not found")
        
    doc_dict = {
        "quotation_number": q_doc.quotation_number,
        "customer_name": q_doc.customer_name,
        "customer_address": q_doc.customer_address,
        "customer_gstin": q_doc.customer_gstin,
        "date": q_doc.date,
        "subject": q_doc.subject,
        "subtotal": q_doc.subtotal,
        "discount_amount": q_doc.discount_amount,
        "discount_type": q_doc.discount_type,
        "tax_type": q_doc.tax_type,
        "cgst_total": q_doc.cgst_total,
        "sgst_total": q_doc.sgst_total,
        "igst_total": q_doc.igst_total,
        "tcs_percentage": q_doc.tcs_percentage,
        "tcs_amount": q_doc.tcs_amount,
        "freight_charges": q_doc.freight_charges,
        "grand_total": q_doc.grand_total,
        "amount_in_words": calculation_engine.num_to_words_india(q_doc.grand_total),
        "blocks_json": q_doc.blocks_json
    }
    return pdf_generator.get_pdf_html_preview(doc_dict)

# --- Graph Suggestion Resolver ---
@router.post("/resolve-dependencies", response_model=List[Dict[str, Any]])
def resolve_dependencies(
    blocks: List[Dict[str, Any]],
    db: Session = Depends(get_db),
    current_user: models.User = Depends(auth.get_current_user)
):
    """
    Returns missing related products/accessories based on Graph Engine.
    """
    return graph_engine.resolve_document_dependencies(blocks, db)

# ─────────────────────────────────────────────────────────────────────────────
# NEW: AI Intent Endpoint — Enterprise Intent → Mutation → Preview Pipeline
# ─────────────────────────────────────────────────────────────────────────────

@router.post("/ai/intent", response_model=schemas.AIIntentResponse)
async def process_ai_intent(
    req: schemas.AIIntentRequest,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(auth.get_current_user)
):
    """
    Enterprise-grade AI quotation mutation pipeline:
    1. Stamp stable IDs on all rows
    2. Send full live state to LLM — get ONLY intent JSON back (no math)
    3. Validate intent (row exists, value sane)
    4. Deterministic mutation solver computes the change
    5. Recalculate all totals
    6. Return proposal diff (frontend shows preview before applying)
    """
    blocks = req.blocks
    qs = req.quotation_state
    selected_row_id = req.selected_row_id

    # 1. Stamp stable IDs on all table rows
    table_block = next((b for b in blocks if b.get("type") == "table"), None)
    if table_block:
        items = table_block.get("content", {}).get("items", [])
        calculation_engine.ensure_row_ids(items)
        table_block["content"]["items"] = items

    # 2. Parse intent using LLM (intent-only — no math)
    qs_dict = qs.model_dump()
    intent = await llm.parse_ai_intent(
        req.prompt, qs_dict, selected_row_id,
        customer_name=req.customer_name,
        conversation_history=req.conversation_history,
    )

    # 3. Handle ambiguous intent immediately
    if intent.get("intent") == "ambiguous":
        return schemas.AIIntentResponse(
            success=False,
            proposal=None,
            message="I need a bit more context.",
            clarification_needed=intent.get("clarification_needed", "Please clarify your request."),
            raw_intent=intent
        )

    # 4. Validate and apply intent via mutation solver
    try:
        (new_blocks, new_tax_type, new_discount_type, new_discount_amount,
         new_freight, new_tcs) = mutation_solver.apply_intent(
            intent=intent,
            blocks=blocks,
            tax_type=qs.tax_type,
            discount_amount=qs.discount_amount,
            discount_type=qs.discount_type,
            freight_charges=qs.freight_charges,
            tcs_percentage=qs.tcs_percentage,
        )
    except ValueError as e:
        return schemas.AIIntentResponse(
            success=False,
            proposal=None,
            message=f"Could not apply that change: {str(e)}",
            clarification_needed=str(e),
            raw_intent=intent
        )

    # 5. Recalculate totals on original blocks
    orig_result = calculation_engine.calculate_quotation({
        "blocks_json": blocks,
        "tax_type": qs.tax_type,
        "discount_amount": qs.discount_amount,
        "discount_type": qs.discount_type,
        "freight_charges": qs.freight_charges,
        "tcs_percentage": qs.tcs_percentage,
    })

    # 6. Recalculate totals on new blocks
    new_result = calculation_engine.calculate_quotation({
        "blocks_json": new_blocks,
        "tax_type": new_tax_type,
        "discount_amount": new_discount_amount,
        "discount_type": new_discount_type,
        "freight_charges": new_freight,
        "tcs_percentage": new_tcs,
    })

    # 7. Build human-readable description
    intent_type = intent.get("intent", "unknown")
    product_name = intent.get("product_name", "")
    value = intent.get("value", "")
    scope_descs = {
        "set_row_rate":    f"Set unit rate of {product_name} to ₹{value:,.2f}" if isinstance(value, (int,float)) else f"Set rate of {product_name}",
        "set_row_qty":     f"Set quantity of {product_name} to {value}",
        "set_row_gst":     f"Set GST of {product_name} to {value}%",
        "set_row_total":   f"Set row total of {product_name} to ₹{value:,.2f}" if isinstance(value, (int,float)) else f"Set total of {product_name}",
        "scale_all_rates": f"{'Increase' if intent.get('operation','') == 'increase_pct' else 'Decrease'} all rates by {value}%",
        "set_grand_total": f"Set grand total to ₹{value:,.2f}" if isinstance(value, (int,float)) else "Set grand total",
        "set_discount":    f"Set discount to {value}{'%' if intent.get('type') == 'percentage' else ' ₹'}",
        "set_freight":     f"Set freight charges to ₹{value}",
        "set_tcs":         f"Set TCS to {value}%",
        "change_tax_type": f"Switch tax type to {value}",
        "add_item":        f"Add new item: {product_name}",
        "delete_item":     f"Delete item: {product_name}",
    }
    description = scope_descs.get(intent_type, f"Apply: {intent_type}")

    # 8. Build diff proposal
    proposal_dict = mutation_solver.build_proposal(
        intent=intent,
        original_blocks=blocks,
        new_blocks=new_result.get("blocks_json", new_blocks),
        original_totals=orig_result,
        new_totals=new_result,
        new_tax_type=new_tax_type,
        new_discount_amount=new_discount_amount,
        new_discount_type=new_discount_type,
        new_freight=new_freight,
        new_tcs=new_tcs,
        description=description,
    )

    # Log audit
    crud.create_audit_log(
        db,
        action="ai_intent",
        details=f"AI intent: {description} | Grand total: {orig_result.get('grand_total', 0):.2f} → {new_result.get('grand_total', 0):.2f}",
        user_id=current_user.id,
        username=current_user.username
    )

    return schemas.AIIntentResponse(
        success=True,
        proposal=schemas.MutationProposal(**proposal_dict),
        message=description,
        clarification_needed=None,
        raw_intent=intent
    )


# ─────────────────────────────────────────────────────────────────────────────
# LEGACY: AI Command Endpoint — kept for backward compat
# ─────────────────────────────────────────────────────────────────────────────

@router.post("/ai/command", response_model=schemas.AICommandResponse)
async def process_ai_document_command(
    req: schemas.AICommandRequest,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(auth.get_current_user)
):
    tax_settings = {
        "tax_type": req.tax_type,
        "discount_amount": req.discount_amount,
        "discount_type": req.discount_type,
        "freight_charges": req.freight_charges,
        "tcs_percentage": req.tcs_percentage
    }
    ai_response = await llm.parse_ai_command(req.command, req.blocks, tax_settings)
    actions = ai_response.get("actions", [])
    message = ai_response.get("message", "Processed command.")
    blocks = req.blocks
    tax_type = req.tax_type or "CGST_SGST"
    discount_amount = req.discount_amount or 0.0
    discount_type = req.discount_type or "absolute"
    freight_charges = req.freight_charges or 0.0
    tcs_percentage = req.tcs_percentage or 0.0
    table_block = next((b for b in blocks if b["type"] == "table"), None)
    if not table_block and any(a["action"] in ["increase_prices", "decrease_prices", "set_gst", "add_item"] for a in actions):
        table_block = {"id": str(uuid.uuid4())[:8], "type": "table", "content": {"items": []}}
        blocks.append(table_block)
    executed_actions = []
    for act in actions:
        action_type = act.get("action")
        target = act.get("target")
        val = act.get("value")
        if action_type == "increase_prices" and table_block:
            pct = float(val)
            for item in table_block["content"].get("items", []):
                item["unit_rate"] = round(float(item.get("unit_rate", 0)) * (1 + pct / 100), 2)
            executed_actions.append(act)
        elif action_type == "decrease_prices" and table_block:
            pct = float(val)
            for item in table_block["content"].get("items", []):
                item["unit_rate"] = round(float(item.get("unit_rate", 0)) * (1 - pct / 100), 2)
            executed_actions.append(act)
        elif action_type == "set_gst" and table_block:
            for item in table_block["content"].get("items", []):
                item["gst_percentage"] = float(val)
            executed_actions.append(act)
        elif action_type == "change_tax_type":
            tax_type = str(val)
            executed_actions.append(act)
        elif action_type == "set_discount":
            discount_amount = float(val)
            if act.get("type"):
                discount_type = str(act.get("type"))
            executed_actions.append(act)
        elif action_type == "set_freight":
            freight_charges = float(val)
            executed_actions.append(act)
        elif action_type == "set_tcs":
            tcs_percentage = float(val)
            executed_actions.append(act)
        elif action_type == "add_item" and table_block:
            item_data = val if isinstance(val, dict) else {}
            matched = db.query(models.Product).filter(models.Product.name.ilike(item_data.get("product_name", ""))).first()
            new_item = {
                "product_name": item_data.get("product_name", "New Item"),
                "technical_description": item_data.get("technical_description") or (matched.description_template if matched else ""),
                "hsn_sac": item_data.get("hsn_sac") or (matched.hsn if matched else "8471"),
                "qty": float(item_data.get("qty", 1.0)),
                "unit": item_data.get("unit") or "Nos",
                "unit_rate": float(item_data.get("unit_rate") or (matched.price if matched else 0.0)),
                "gst_percentage": float(item_data.get("gst_percentage") or (matched.gst if matched else 18.0)),
            }
            table_block["content"]["items"].append(new_item)
            executed_actions.append(act)
        elif action_type == "delete_item" and table_block:
            items = table_block["content"].get("items", [])
            idx = int(val)
            if 0 <= idx < len(items):
                items.pop(idx)
            executed_actions.append(act)
    doc_state = {
        "blocks_json": blocks, "tax_type": tax_type, "discount_amount": discount_amount,
        "discount_type": discount_type, "freight_charges": freight_charges, "tcs_percentage": tcs_percentage
    }
    recalculated = calculation_engine.calculate_quotation(doc_state)
    return {
        "blocks": recalculated["blocks_json"], "tax_type": recalculated["tax_type"],
        "discount_amount": recalculated["discount_amount"], "discount_type": recalculated["discount_type"],
        "freight_charges": freight_charges, "tcs_percentage": tcs_percentage,
        "message": message, "actions": executed_actions
    }

@router.post("/proposal/generate", response_model=schemas.ProposalGenerateResponse)
async def generate_proposal(
    req: schemas.ProposalGenerateRequest,
    current_user: models.User = Depends(auth.get_current_user)
):
    from app.agents.proposal_agent import generate_proposal_text_with_ai
    from app.config import settings
    res = await generate_proposal_text_with_ai(
        instruction=req.instruction,
        customer_info=req.customer_info,
        items=req.items,
        totals=req.totals,
        model_name=settings.OLLAMA_MODEL
    )
    return res
