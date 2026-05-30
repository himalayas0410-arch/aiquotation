from sqlalchemy.orm import Session
from sqlalchemy import or_
from app import models, schemas, calculation_engine
import datetime
import json
import uuid
import difflib
from typing import List, Optional

class CustomerRepository:
    @staticmethod
    def get_by_id(db: Session, customer_id: int) -> Optional[models.Customer]:
        return db.query(models.Customer).filter(models.Customer.id == customer_id).first()

    @staticmethod
    def list(db: Session, skip: int = 0, limit: int = 100, search: str = "", is_vendor: Optional[int] = 0) -> List[models.Customer]:
        query = db.query(models.Customer)
        if is_vendor is not None:
            query = query.filter(models.Customer.is_vendor == is_vendor)
        if search:
            query = query.filter(
                or_(
                    models.Customer.name.ilike(f"%{search}%"),
                    models.Customer.gstin.ilike(f"%{search}%"),
                    models.Customer.email.ilike(f"%{search}%")
                )
            )
        return query.order_by(models.Customer.id.desc()).offset(skip).limit(limit).all()

    @staticmethod
    def create(db: Session, customer: schemas.CustomerCreate) -> models.Customer:
        db_customer = models.Customer(
            name=customer.name,
            address=customer.address,
            gstin=customer.gstin,
            phone=customer.phone,
            email=customer.email,
            is_vendor=customer.is_vendor if customer.is_vendor is not None else 0
        )
        db.add(db_customer)
        db.commit()
        db.refresh(db_customer)
        return db_customer

class ProductRepository:
    @staticmethod
    def get_by_id(db: Session, product_id: int) -> Optional[models.Product]:
        return db.query(models.Product).filter(models.Product.id == product_id).first()

    @staticmethod
    def list(db: Session, skip: int = 0, limit: int = 200, search: str = "", category: str = "") -> List[models.Product]:
        query = db.query(models.Product)
        if search:
            query = query.filter(
                or_(
                    models.Product.name.ilike(f"%{search}%"),
                    models.Product.brand.ilike(f"%{search}%"),
                    models.Product.model_no.ilike(f"%{search}%")
                )
            )
        return query.order_by(models.Product.id.desc()).offset(skip).limit(limit).all()

    @staticmethod
    def create(db: Session, product: schemas.ProductCreate) -> models.Product:
        gst_val = product.gst or 18.0
        gst_tax_id = 1030
        if abs(gst_val - 12.0) < 0.1:
            gst_tax_id = 1026
        elif abs(gst_val - 5.0) < 0.1:
            gst_tax_id = 1022
        elif abs(gst_val - 28.0) < 0.1:
            gst_tax_id = 1034
        elif abs(gst_val - 0.0) < 0.1:
            gst_tax_id = 1018

        db_product = models.Product(
            name=product.name,
            brand=product.brand,
            hsn=product.hsn,
            price=product.price,
            gst_tax_id=gst_tax_id,
            model_no=product.brand,
            specs=product.specifications or product.description_template,
            stock=product.stock or 0.0
        )
        db.add(db_product)
        db.commit()
        db.refresh(db_product)
        return db_product

class QuotationRepository:
    @staticmethod
    def get_by_id(db: Session, quotation_id: int) -> Optional[models.QuotOrder]:
        return db.query(models.QuotOrder).filter(models.QuotOrder.id == quotation_id).first()

    @staticmethod
    def get_by_number(db: Session, quotation_number: str) -> Optional[models.QuotOrder]:
        return db.query(models.QuotOrder).filter(models.QuotOrder.quotation_number == quotation_number).first()

    @staticmethod
    def generate_next_quotation_number(db: Session) -> str:
        now = datetime.datetime.now()
        year = now.year
        month = now.month
        if month >= 4:
            start_yr = year
            end_yr = year + 1
        else:
            start_yr = year - 1
            end_yr = year
        
        prefix = f"Q/{str(start_yr)[2:]}-{str(end_yr)[2:]}/"
        
        existing = db.query(models.QuotOrder.quotation_number).filter(
            models.QuotOrder.quotation_number.like(f"{prefix}%")
        ).all()
        
        max_val = 0
        for row in existing:
            q_num = row[0]
            if not q_num:
                continue
            parts = q_num.split('/')
            if len(parts) == 3:
                try:
                    val = int(parts[2])
                    if val > max_val:
                        max_val = val
                except ValueError:
                    pass
        
        next_val = max_val + 1
        return f"{prefix}{next_val:03d}"

    @staticmethod
    def list(db: Session, skip: int = 0, limit: int = 50, search: str = "", status: str = "", quotation_type: Optional[str] = None) -> List[models.QuotOrder]:
        query = db.query(models.QuotOrder)
        if quotation_type:
            if quotation_type == "sales":
                query = query.outerjoin(models.QuotationExtension).filter(
                    or_(
                        models.QuotationExtension.quotation_type == "sales",
                        models.QuotationExtension.qoid == None
                    )
                )
            else:
                query = query.join(models.QuotationExtension).filter(
                    models.QuotationExtension.quotation_type == quotation_type
                )
        if search:
            query = query.filter(
                or_(
                    models.QuotOrder.quotation_number.ilike(f"%{search}%"),
                    models.QuotOrder.subject.ilike(f"%{search}%"),
                    models.QuotOrder.quot_name.ilike(f"%{search}%")
                )
            )
        if status:
            is_proc = 1 if status == "finalized" else 0
            query = query.filter(models.QuotOrder.is_processed == is_proc)
        return query.order_by(models.QuotOrder.id.desc()).offset(skip).limit(limit).all()

    @staticmethod
    def create(db: Session, q_doc: schemas.QuotationDocumentCreate) -> models.QuotOrder:
        doc_data = q_doc.model_dump()
        calculated_data = calculation_engine.calculate_quotation(doc_data)
        
        cgst = calculated_data.get("cgst_total", 0.0)
        sgst = calculated_data.get("sgst_total", 0.0)
        igst = calculated_data.get("igst_total", 0.0)
        tax_total = cgst + sgst + igst
        
        q_type = q_doc.quotation_type or "sales"
        q_no = q_doc.quotation_number
        if not q_no or q_no.strip() in ("", "AUTO", "Draft", "New"):
            if q_type == "sales":
                q_no = QuotationRepository.generate_next_quotation_number(db)
            else:
                q_no = f"PQ-{datetime.date.today().isoformat()}-{str(uuid.uuid4())[:8].upper()}"
        
        round_off_amount = calculated_data.get("round_off_amount", 0.0)
        db_quot = models.QuotOrder(
            customer_id=q_doc.customer_id,
            date_val=datetime.date.fromisoformat(q_doc.date) if q_doc.date else datetime.date.today(),
            subject=q_doc.subject,
            customer_address=q_doc.customer_address,
            freight_charges=q_doc.freight_charges,
            discount_amount=q_doc.discount_amount,
            tax_total=tax_total,
            round_off=round_off_amount,
            round_off_amount=round_off_amount,
            print_name=q_doc.print_name or q_doc.customer_name,
            grand_total=calculated_data.get("grand_total", 0.0),
            quotation_number=q_no,
            is_processed=1 if q_doc.status == "finalized" else 0,
            remarks=json.dumps(calculated_data.get("blocks_json", q_doc.blocks_json)),
            quot_name=q_doc.subject or f"Quotation {q_no}"
        )
        db.add(db_quot)
        db.commit()
        db.refresh(db_quot)
        
        # Save extension
        db_ext = models.QuotationExtension(
            qoid=db_quot.id,
            quotation_type=q_type
        )
        db.add(db_ext)
        db.commit()
        
        table_block = next((b for b in q_doc.blocks_json if b.get("type") == "table"), None)
        if table_block:
            items = table_block.get("content", {}).get("items", [])
            for idx, item in enumerate(items):
                prod_name = item.get("product_name")
                qty = float(item.get("qty", 1.0))
                rate = float(item.get("unit_rate", 0.0))
                gst_pct = float(item.get("gst_percentage", 18.0))
                line_total = qty * rate
                
                tax_id = 1030
                if abs(gst_pct - 12.0) < 0.1:
                    tax_id = 1026
                elif abs(gst_pct - 5.0) < 0.1:
                    tax_id = 1022
                elif abs(gst_pct - 28.0) < 0.1:
                    tax_id = 1034
                elif abs(gst_pct - 0.0) < 0.1:
                    tax_id = 1018
                    
                tax_amount = line_total * (gst_pct / 100.0)
                net_total = line_total + tax_amount
                
                matched_prod = db.query(models.Product).filter(models.Product.name == prod_name).first()
                prod_id = matched_prod.id if matched_prod else None
                
                db_line = models.QOData(
                    quotation_id=db_quot.id,
                    product_id=prod_id,
                    product_alias=prod_name,
                    model_no=item.get("model_no"),
                    specs=item.get("technical_description") or item.get("specs"),
                    quantity=qty,
                    cost=rate,
                    discount=0.0,
                    total=line_total,
                    tax_id=tax_id,
                    tax_amount=tax_amount,
                    net_total=net_total,
                    serial_no=str(idx + 1)
                )
                db.add(db_line)
                
            db.commit()
        db.refresh(db_quot)
        return db_quot

    @staticmethod
    def update(db: Session, quotation_id: int, q_update: schemas.QuotationDocumentUpdate) -> Optional[models.QuotOrder]:
        db_quot = db.query(models.QuotOrder).filter(models.QuotOrder.id == quotation_id).first()
        if not db_quot:
            return None
            
        update_data = q_update.model_dump(exclude_unset=True)
        blocks = update_data.get("blocks_json", db_quot.blocks_json)
        
        doc_dict = {
            "blocks_json": blocks,
            "tax_type": update_data.get("tax_type", db_quot.tax_type),
            "discount_amount": update_data.get("discount_amount", db_quot.discount_amount),
            "discount_type": update_data.get("discount_type", "absolute"),
            "freight_charges": update_data.get("freight_charges", db_quot.freight_charges),
            "tcs_percentage": update_data.get("tcs_percentage", 0.0),
            "round_off_amount": update_data.get("round_off_amount", db_quot.round_off_amount),
        }
        calculated_data = calculation_engine.calculate_quotation(doc_dict)
        
        if "customer_id" in update_data:
            db_quot.customer_id = update_data["customer_id"]
        if "print_name" in update_data:
            db_quot.print_name = update_data["print_name"]
        if "date" in update_data:
            db_quot.date_val = datetime.date.fromisoformat(update_data["date"])
        if "subject" in update_data:
            db_quot.subject = update_data["subject"]
            db_quot.quot_name = update_data["subject"]
        if "customer_address" in update_data:
            db_quot.customer_address = update_data["customer_address"]
        if "freight_charges" in update_data:
            db_quot.freight_charges = update_data["freight_charges"]
        if "discount_amount" in update_data:
            db_quot.discount_amount = update_data["discount_amount"]
        if "status" in update_data:
            db_quot.is_processed = 1 if update_data["status"] == "finalized" else 0
            
        cgst = calculated_data.get("cgst_total", 0.0)
        sgst = calculated_data.get("sgst_total", 0.0)
        igst = calculated_data.get("igst_total", 0.0)
        db_quot.tax_total = cgst + sgst + igst
        db_quot.round_off_amount = calculated_data.get("round_off_amount", 0.0)
        db_quot.round_off = calculated_data.get("round_off_amount", 0.0)
        db_quot.grand_total = calculated_data.get("grand_total", 0.0)
        
        db_quot.remarks = json.dumps(calculated_data.get("blocks_json", blocks))
        
        if "quotation_type" in update_data:
            q_type = update_data["quotation_type"]
            db_ext = db.query(models.QuotationExtension).filter(models.QuotationExtension.qoid == quotation_id).first()
            if not db_ext:
                db_ext = models.QuotationExtension(qoid=quotation_id, quotation_type=q_type)
                db.add(db_ext)
            else:
                db_ext.quotation_type = q_type
            db.commit()
            
        if "blocks_json" in update_data:
            db.query(models.QOData).filter(models.QOData.quotation_id == quotation_id).delete()
            
            table_block = next((b for b in blocks if b.get("type") == "table"), None)
            if table_block:
                items = table_block.get("content", {}).get("items", [])
                for idx, item in enumerate(items):
                    prod_name = item.get("product_name")
                    qty = float(item.get("qty", 1.0))
                    rate = float(item.get("unit_rate", 0.0))
                    gst_pct = float(item.get("gst_percentage", 18.0))
                    line_total = qty * rate
                    
                    tax_id = 1030
                    if abs(gst_pct - 12.0) < 0.1:
                        tax_id = 1026
                    elif abs(gst_pct - 5.0) < 0.1:
                        tax_id = 1022
                    elif abs(gst_pct - 28.0) < 0.1:
                        tax_id = 1034
                    elif abs(gst_pct - 0.0) < 0.1:
                        tax_id = 1018
                        
                    tax_amount = line_total * (gst_pct / 100.0)
                    net_total = line_total + tax_amount
                    
                    matched_prod = db.query(models.Product).filter(models.Product.name == prod_name).first()
                    prod_id = matched_prod.id if matched_prod else None
                    
                    db_line = models.QOData(
                        quotation_id=db_quot.id,
                        product_id=prod_id,
                        product_alias=prod_name,
                        model_no=item.get("model_no"),
                        specs=item.get("technical_description") or item.get("specs"),
                        quantity=qty,
                        cost=rate,
                        discount=0.0,
                        total=line_total,
                        tax_id=tax_id,
                        tax_amount=tax_amount,
                        net_total=net_total,
                        serial_no=str(idx + 1)
                    )
                    db.add(db_line)
                    
        db.commit()
        db.refresh(db_quot)
        return db_quot

    @staticmethod
    def duplicate(db: Session, quotation_id: int, new_number: str) -> Optional[models.QuotOrder]:
        db_quot = db.query(models.QuotOrder).filter(models.QuotOrder.id == quotation_id).first()
        if not db_quot:
            return None
            
        dup_q = models.QuotOrder(
            customer_id=db_quot.customer_id,
            date_val=datetime.date.today(),
            subject=f"Copy of {db_quot.subject}" if db_quot.subject else "Duplicate Quotation",
            customer_address=db_quot.customer_address,
            freight_charges=db_quot.freight_charges,
            discount_amount=db_quot.discount_amount,
            tax_total=db_quot.tax_total,
            round_off=db_quot.round_off,
            grand_total=db_quot.grand_total,
            quotation_number=new_number,
            is_processed=0,
            remarks=db_quot.remarks
        )
        db.add(dup_q)
        db.commit()
        db.refresh(dup_q)
        
        for item in db_quot.items:
            dup_item = models.QOData(
                quotation_id=dup_q.id,
                product_id=item.product_id,
                product_alias=item.product_alias,
                model_no=item.model_no,
                specs=item.specs,
                quantity=item.quantity,
                cost=item.cost,
                discount=item.discount,
                total=item.total,
                tax_id=item.tax_id,
                tax_amount=item.tax_amount,
                net_total=item.net_total,
                serial_no=item.serial_no
            )
            db.add(dup_item)
            
        db.commit()
        db.refresh(dup_q)
        
        # Duplicate extension
        if db_quot.extension:
            db_ext = models.QuotationExtension(
                qoid=dup_q.id,
                quotation_type=db_quot.extension.quotation_type
            )
            db.add(db_ext)
            db.commit()
            
        return dup_q


class QuotationTimelineRepository:
    @staticmethod
    def log_event(db: Session, qoid: int, event_type: str, description: str, created_by: Optional[int] = None) -> models.QuotationTimeline:
        db_event = models.QuotationTimeline(
            qoid=qoid,
            event_type=event_type,
            description=description,
            created_by=created_by,
            created_date=datetime.datetime.utcnow()
        )
        db.add(db_event)
        db.commit()
        db.refresh(db_event)
        return db_event

    @staticmethod
    def get_for_quotation(db: Session, qoid: int) -> List[models.QuotationTimeline]:
        return db.query(models.QuotationTimeline).filter(models.QuotationTimeline.qoid == qoid).order_by(models.QuotationTimeline.created_date.desc()).all()


class QuotationRelationshipRepository:
    @staticmethod
    def create_relationship(
        db: Session, 
        purchase_qoid: int, 
        sales_qoid: int, 
        purchase_qodata_id: Optional[int] = None, 
        sales_qodata_id: Optional[int] = None,
        product_id: Optional[int] = None,
        status: str = "linked"
    ) -> models.QuotationRelationship:
        # Check if already exists
        existing = db.query(models.QuotationRelationship).filter(
            models.QuotationRelationship.purchase_qoid == purchase_qoid,
            models.QuotationRelationship.sales_qoid == sales_qoid,
            models.QuotationRelationship.purchase_qodata_id == purchase_qodata_id,
            models.QuotationRelationship.sales_qodata_id == sales_qodata_id
        ).first()
        if existing:
            if existing.status != status:
                existing.status = status
                db.commit()
                db.refresh(existing)
            return existing
            
        db_rel = models.QuotationRelationship(
            purchase_qoid=purchase_qoid,
            sales_qoid=sales_qoid,
            purchase_qodata_id=purchase_qodata_id,
            sales_qodata_id=sales_qodata_id,
            product_id=product_id,
            status=status
        )
        db.add(db_rel)
        db.commit()
        db.refresh(db_rel)
        return db_rel

    @staticmethod
    def delete_relationship(db: Session, relationship_id: int) -> bool:
        db_rel = db.query(models.QuotationRelationship).filter(models.QuotationRelationship.id == relationship_id).first()
        if db_rel:
            db.delete(db_rel)
            db.commit()
            return True
        return False

    @staticmethod
    def list_relationships(db: Session, qoid: int) -> List[models.QuotationRelationship]:
        return db.query(models.QuotationRelationship).filter(
            or_(
                models.QuotationRelationship.purchase_qoid == qoid,
                models.QuotationRelationship.sales_qoid == qoid
            )
        ).all()

    @staticmethod
    def get_match_suggestions(db: Session, qodata_id: int) -> List[dict]:
        sq_item = db.query(models.QOData).filter(models.QOData.id == qodata_id).first()
        if not sq_item:
            return []
            
        # Determine the target type (the opposite type)
        current_type = sq_item.quotation.quotation_type
        target_type = "purchase" if current_type == "sales" else "sales"
        
        # Get all line items belonging to quotations of target_type
        if target_type == "sales":
            query = db.query(models.QOData).join(models.QuotOrder).outerjoin(models.QuotationExtension).filter(
                or_(
                    models.QuotationExtension.quotation_type == "sales",
                    models.QuotationExtension.qoid == None
                )
            )
        else:
            query = db.query(models.QOData).join(models.QuotOrder).join(models.QuotationExtension).filter(
                models.QuotationExtension.quotation_type == "purchase"
            )
            
        # Check if the quotation has any quotation-level links
        if current_type == "sales":
            linked_pqs = db.query(models.QuotationRelationship.purchase_qoid).filter(
                models.QuotationRelationship.sales_qoid == sq_item.quotation_id,
                models.QuotationRelationship.purchase_qodata_id == None,
                models.QuotationRelationship.sales_qodata_id == None,
                models.QuotationRelationship.status == "linked"
            ).all()
            linked_ids = [r[0] for r in linked_pqs]
        else:
            linked_sqs = db.query(models.QuotationRelationship.sales_qoid).filter(
                models.QuotationRelationship.purchase_qoid == sq_item.quotation_id,
                models.QuotationRelationship.purchase_qodata_id == None,
                models.QuotationRelationship.sales_qodata_id == None,
                models.QuotationRelationship.status == "linked"
            ).all()
            linked_ids = [r[0] for r in linked_sqs]
            
        # Scope candidates to linked documents if any exist
        if linked_ids:
            query = query.filter(models.QOData.quotation_id.in_(linked_ids))
        
        # Filter by similarity or product ID
        alias = (sq_item.product_alias or "").strip()
        candidates = []
        if len(alias) >= 3:
            search_prefix = alias[:5]
            candidates = query.filter(
                or_(
                    models.QOData.product_id == sq_item.product_id,
                    models.QOData.product_alias.like(f"%{search_prefix}%")
                )
            ).all()
            
        if not candidates:
            candidates = query.order_by(models.QOData.id.desc()).limit(100).all()
            
        suggestions = []
        for cand in candidates:
            if cand.quotation_id == sq_item.quotation_id:
                continue
                
            linked = db.query(models.QuotationRelationship).filter(
                or_(
                    (models.QuotationRelationship.purchase_qodata_id == sq_item.id) & (models.QuotationRelationship.sales_qodata_id == cand.id),
                    (models.QuotationRelationship.purchase_qodata_id == cand.id) & (models.QuotationRelationship.sales_qodata_id == sq_item.id)
                )
            ).first()
            if linked:
                continue
                
            score = calculate_match_score(cand, sq_item)
            if score < 25.0:
                continue
                
            reasons = []
            if (cand.product_alias or "").lower() == (sq_item.product_alias or "").lower():
                reasons.append("Product names match exactly")
            elif score > 60:
                reasons.append("Product names are highly similar")
                
            if cand.model_no and sq_item.model_no and cand.model_no.lower() == sq_item.model_no.lower():
                reasons.append("Model numbers match exactly")
                
            if cand.quantity == sq_item.quantity:
                reasons.append("Quantities match exactly")
                
            pq_item = cand if target_type == "purchase" else sq_item
            
            suggestions.append({
                "purchase_qodata_id": pq_item.id,
                "purchase_qoid": pq_item.quotation_id,
                "purchase_quotation_no": pq_item.quotation.quotation_number,
                "purchase_party_name": pq_item.quotation.customer_name if pq_item.quotation else "Unknown",
                "product_name": cand.product_alias,
                "model_no": cand.model_no,
                "qty": cand.quantity,
                "rate": cand.cost,
                "match_score": score,
                "match_reasons": reasons
            })
            
        suggestions.sort(key=lambda x: x["match_score"], reverse=True)
        return suggestions[:10]

    @staticmethod
    def search_items_for_link(db: Session, qodata_id: int, query_str: str) -> List[dict]:
        sq_item = db.query(models.QOData).filter(models.QOData.id == qodata_id).first()
        if not sq_item:
            return []
            
        current_type = sq_item.quotation.quotation_type
        target_type = "purchase" if current_type == "sales" else "sales"
        
        if target_type == "sales":
            query = db.query(models.QOData).join(models.QuotOrder).outerjoin(models.QuotationExtension).filter(
                or_(
                    models.QuotationExtension.quotation_type == "sales",
                    models.QuotationExtension.qoid == None
                )
            )
        else:
            query = db.query(models.QOData).join(models.QuotOrder).join(models.QuotationExtension).filter(
                models.QuotationExtension.quotation_type == "purchase"
            )
            
        # Global search without linked IDs restriction
        candidates = query.filter(
            or_(
                models.QOData.product_alias.ilike(f"%{query_str}%"),
                models.QOData.model_no.ilike(f"%{query_str}%"),
                models.QOData.product_name.ilike(f"%{query_str}%")
            )
        ).order_by(models.QOData.id.desc()).limit(25).all()
        
        suggestions = []
        for cand in candidates:
            if cand.quotation_id == sq_item.quotation_id:
                continue
                
            linked = db.query(models.QuotationRelationship).filter(
                or_(
                    (models.QuotationRelationship.purchase_qodata_id == sq_item.id) & (models.QuotationRelationship.sales_qodata_id == cand.id),
                    (models.QuotationRelationship.purchase_qodata_id == cand.id) & (models.QuotationRelationship.sales_qodata_id == sq_item.id)
                )
            ).first()
            if linked:
                continue
                
            score = calculate_match_score(cand, sq_item)
            pq_item = cand if target_type == "purchase" else sq_item
            
            suggestions.append({
                "purchase_qodata_id": pq_item.id,
                "purchase_qoid": pq_item.quotation_id,
                "purchase_quotation_no": pq_item.quotation.quotation_number,
                "purchase_party_name": pq_item.quotation.customer_name if pq_item.quotation else "Unknown",
                "product_name": cand.product_alias or cand.product_name,
                "model_no": cand.model_no,
                "qty": cand.quantity,
                "rate": cand.cost,
                "match_score": score,
                "match_reasons": ["Manual search result"]
            })
            
        return suggestions


def calculate_match_score(pq_item, sq_item) -> float:
    name_pq = (pq_item.product_alias or "").lower().strip()
    name_sq = (sq_item.product_alias or "").lower().strip()
    
    if name_pq == name_sq:
        name_ratio = 1.0
    else:
        name_ratio = difflib.SequenceMatcher(None, name_pq, name_sq).ratio()
        
    model_pq = (pq_item.model_no or "").lower().strip()
    model_sq = (sq_item.model_no or "").lower().strip()
    
    model_score = 0.0
    if model_pq and model_sq:
        if model_pq == model_sq:
            model_score = 1.0
        elif model_pq in model_sq or model_sq in model_pq:
            model_score = 0.8
        else:
            model_score = difflib.SequenceMatcher(None, model_pq, model_sq).ratio()
    else:
        model_score = name_ratio
        
    qty_pq = pq_item.quantity or 1.0
    qty_sq = sq_item.quantity or 1.0
    qty_ratio = min(qty_pq, qty_sq) / max(qty_pq, qty_sq) if qty_pq > 0 and qty_sq > 0 else 0.0
    
    desc_pq = (pq_item.specs or "").lower().strip()
    desc_sq = (sq_item.specs or "").lower().strip()
    desc_ratio = difflib.SequenceMatcher(None, desc_pq, desc_sq).ratio() if desc_pq and desc_sq else 0.5
    
    score = (name_ratio * 0.4 + model_score * 0.3 + qty_ratio * 0.2 + desc_ratio * 0.1) * 100.0
    return round(score, 1)
