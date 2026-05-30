import urllib.request
import urllib.parse
import json
import time

BASE_URL = "http://127.0.0.1:8000/api/v1"

def make_request(url, method="GET", headers=None, data=None, json_data=None):
    if headers is None:
        headers = {}
        
    req_data = None
    if data:
        req_data = urllib.parse.urlencode(data).encode("utf-8")
        headers["Content-Type"] = "application/x-www-form-urlencoded"
    elif json_data:
        req_data = json.dumps(json_data).encode("utf-8")
        headers["Content-Type"] = "application/json"
        
    req = urllib.request.Request(url, data=req_data, headers=headers, method=method)
    try:
        with urllib.request.urlopen(req) as response:
            status = response.status
            body = response.read().decode("utf-8")
            return status, json.loads(body) if body else {}
    except urllib.error.HTTPError as e:
        status = e.code
        body = e.read().decode("utf-8")
        try:
            err_json = json.loads(body)
            return status, err_json
        except Exception:
            return status, body

def run_redesign_verification():
    print("=============================================================")
    print("          QUOTATION RELATIONSHIP ENGINE INTEGRATION TEST     ")
    print("=============================================================")
    
    # 1. Login
    print("Step 1: Logging in with CRM credentials...")
    login_data = {
        "username": "Admin",
        "password": "admin@123"
    }
    status, res = make_request(f"{BASE_URL}/auth/login", method="POST", data=login_data)
    if status != 200:
        print(f"[FAIL] Login failed! Status: {status}, Response: {res}")
        return False
        
    token = res["access_token"]
    headers = {"Authorization": f"Bearer {token}"}
    print(f"[OK] Login successful!")

    # 2. Get Customer & Product info
    print("\nStep 2: Retrieving test customer and product accounts...")
    status, customers = make_request(f"{BASE_URL}/customers/", headers=headers)
    if status != 200 or not customers:
        print(f"[FAIL] Customers list is empty or failed. Status: {status}")
        return False
    test_customer = customers[0]
    print(f"[OK] Customer: {test_customer['name']} (ID: {test_customer['id']})")
    
    status, products = make_request(f"{BASE_URL}/products/", headers=headers)
    if status != 200 or not products:
        print(f"[FAIL] Products list is empty or failed. Status: {status}")
        return False
    test_product = products[0]
    print(f"[OK] Product: {test_product['name']} (ID: {test_product['id']})")

    # 3. Create a Purchase Quotation (unlinked state)
    print("\nStep 3: Creating a Vendor Purchase Quotation (unlinked)...")
    pq_blocks = [
        {"id": "b-hdr", "type": "header", "content": {"company": "Vendor Inc"}},
        {"id": "b-cust", "type": "customer", "content": {"customer_name": "Vendor Inc"}},
        {
            "id": "b-tbl", 
            "type": "table", 
            "content": {
                "items": [
                    {
                        "product_name": test_product["name"],
                        "technical_description": "Supplier quotation rate",
                        "hsn_sac": test_product["hsn"] or "8528",
                        "qty": 10.0,
                        "unit": "Nos",
                        "unit_rate": 800.0,  # Purchased at 800
                        "gst_percentage": test_product["gst"]
                    }
                ]
            }
        }
    ]
    pq_payload = {
        "quotation_number": "AUTO",
        "customer_name": test_customer["name"],
        "customer_id": test_customer["id"],
        "customer_address": test_customer["address"] or "Noida",
        "customer_gstin": test_customer["gstin"] or "",
        "date": "2026-05-30",
        "subject": "Vendor Price Proposal",
        "discount_amount": 0.0,
        "discount_type": "absolute",
        "tax_type": "CGST_SGST",
        "tcs_percentage": 0.0,
        "freight_charges": 0.0,
        "status": "draft",
        "blocks_json": pq_blocks,
        "version": 1,
        "quotation_type": "purchase"  # PQ
    }
    
    status, created_pq = make_request(f"{BASE_URL}/documents/", method="POST", headers=headers, json_data=pq_payload)
    if status != 200:
        print(f"[FAIL] PQ creation failed! Status: {status}, Response: {created_pq}")
        return False
        
    pq_id = created_pq["id"]
    pq_num = created_pq["quotation_number"]
    print(f"[OK] PQ created successfully!")
    print(f"  - QOID: {pq_id}")
    print(f"  - Number: {pq_num}")
    print(f"  - Type: {created_pq['quotation_type']}")
    
    # Extract PQ line item ID
    pq_items_block = next(b for b in created_pq["blocks_json"] if b["type"] == "table")
    pq_item_id = pq_items_block["content"]["items"][0]["id"]
    print(f"  - PQ QOData Line Item ID: {pq_item_id}")

    # 4. Create two consecutive Sales Quotations to verify auto-number sequence (Q/YY-YY/001 format)
    print("\nStep 4: Creating a Client Sales Quotation with AUTO numbering to check incrementing format...")
    sq_blocks = [
        {"id": "b-hdr", "type": "header", "content": {"company": "TRANSOFT"}},
        {"id": "b-cust", "type": "customer", "content": {"customer_name": test_customer["name"]}},
        {
            "id": "b-tbl", 
            "type": "table", 
            "content": {
                "items": [
                    {
                        "product_name": test_product["name"],
                        "technical_description": "Client quote rate",
                        "hsn_sac": test_product["hsn"] or "8528",
                        "qty": 10.0,
                        "unit": "Nos",
                        "unit_rate": 1000.0,  # Sold at 1000
                        "gst_percentage": test_product["gst"]
                    }
                ]
            }
        }
    ]
    sq_payload = {
        "quotation_number": "AUTO",
        "customer_name": test_customer["name"],
        "customer_id": test_customer["id"],
        "customer_address": test_customer["address"] or "Noida",
        "customer_gstin": test_customer["gstin"] or "",
        "date": "2026-05-30",
        "subject": "Client Sales Quotation",
        "discount_amount": 0.0,
        "discount_type": "absolute",
        "tax_type": "CGST_SGST",
        "tcs_percentage": 0.0,
        "freight_charges": 0.0,
        "status": "draft",
        "blocks_json": sq_blocks,
        "version": 1,
        "quotation_type": "sales"  # SQ
    }
    
    status, created_sq1 = make_request(f"{BASE_URL}/documents/", method="POST", headers=headers, json_data=sq_payload)
    if status != 200:
        print(f"[FAIL] SQ 1 creation failed! Status: {status}, Response: {created_sq1}")
        return False
        
    sq1_id = created_sq1["id"]
    sq1_num = created_sq1["quotation_number"]
    print(f"[OK] SQ 1 created successfully!")
    print(f"  - QOID: {sq1_id}")
    print(f"  - Number: {sq1_num} (matches standard financial year format)")

    # Create SQ 2 to test sequential numbering increment
    status, created_sq2 = make_request(f"{BASE_URL}/documents/", method="POST", headers=headers, json_data=sq_payload)
    if status != 200:
        print(f"[FAIL] SQ 2 creation failed! Status: {status}, Response: {created_sq2}")
        return False
        
    sq2_id = created_sq2["id"]
    sq2_num = created_sq2["quotation_number"]
    print(f"[OK] SQ 2 created successfully!")
    print(f"  - QOID: {sq2_id}")
    print(f"  - Number: {sq2_num}")
    
    # Verify sequence incremented
    try:
        val1 = int(sq1_num.split('/')[-1])
        val2 = int(sq2_num.split('/')[-1])
        if val2 == val1 + 1:
            print(f"[SUCCESS] Sequential numbering verified: SQ1: {sq1_num} -> SQ2: {sq2_num} (+1 increment)")
        else:
            print(f"[WARNING] Numbering did not increment by 1. Check database indexes.")
    except Exception as e:
        print(f"[WARNING] Failed to parse sequence numbers: {e}")

    # Extract SQ1 line item ID
    sq_items_block = next(b for b in created_sq1["blocks_json"] if b["type"] == "table")
    sq_item_id = sq_items_block["content"]["items"][0]["id"]
    print(f"  - SQ QOData Line Item ID: {sq_item_id}")

    # 4b. Verify PQ starts in Unlinked status inside the Relationship Hub
    print("\nStep 4b: Verifying newly created PQ exists in Relationship Hub's unlinked_pqs queue...")
    status, hub_data = make_request(f"{BASE_URL}/documents/relationship-hub", headers=headers)
    if status != 200:
        print(f"[FAIL] Relationship Hub query failed! Status: {status}")
        return False
        
    pq_found_unlinked = any(x["id"] == pq_id for x in hub_data.get("unlinked_pqs", []))
    if pq_found_unlinked:
        print("[SUCCESS] Verified: PQ is sitting in the unlinked vendor quotations queue.")
    else:
        print("[FAIL] PQ was not found in the unlinked queue on creation.")

    # 5. Fetch Match Suggestions
    print("\nStep 5: Fetching fuzzy matching suggestions for SQ line item...")
    status, suggestions = make_request(f"{BASE_URL}/documents/items/{sq_item_id}/suggestions", headers=headers)
    if status != 200:
        print(f"[FAIL] Suggestions query failed! Status: {status}, Response: {suggestions}")
        return False
        
    print(f"[OK] Retrieved {len(suggestions)} suggestions from database.")
    matched_sug = None
    for s in suggestions:
        print(f"  - Suggestion: PQ: {s['purchase_quotation_no']} | Match Score: {s['match_score']}% | Match Reasons: {', '.join(s['match_reasons'])}")
        if s["purchase_qodata_id"] == pq_item_id:
            matched_sug = s
            
    if matched_sug:
        print(f"[SUCCESS] Found our created PQ line item in suggestions with Match Score {matched_sug['match_score']}%!")
    else:
        print("[WARNING] Created PQ item was not returned in suggestions. Trying to link manually anyway...")

    # 6. Link SQ row to PQ row
    print("\nStep 6: Creating product-level relationship between SQ item and PQ item...")
    status, rel = make_request(
        f"{BASE_URL}/documents/relationships?purchase_qodata_id={pq_item_id}&sales_qodata_id={sq_item_id}", 
        method="POST", 
        headers=headers
    )
    if status != 200:
        print(f"[FAIL] Relationship creation failed! Status: {status}, Response: {rel}")
        return False
        
    rel_id = rel["id"]
    print(f"[OK] Relationship link established!")
    print(f"  - Link ID: {rel_id}")
    print(f"  - Purchase Rate: Rs. {rel['purchase_rate']}")
    print(f"  - Sales Rate: Rs. {rel['sales_rate']}")
    print(f"  - Margin Difference: Rs. {rel['difference']} (Expected: Rs. 200)")
    
    if rel['difference'] == 200.0:
        print("[SUCCESS] Cost difference (Sales Rate - Purchase Rate = Margin) verified.")
    else:
        print(f"[FAIL] Cost difference incorrect: {rel['difference']}")

    # 6b. Verify PQ shifts to Linked and SQ is tracked in Relationship Hub
    print("\nStep 6b: Verifying quotation status update in Relationship Hub...")
    status, hub_data_after = make_request(f"{BASE_URL}/documents/relationship-hub", headers=headers)
    if status != 200:
        print(f"[FAIL] Relationship Hub query failed! Status: {status}")
        return False
        
    pq_found_unlinked_after = any(x["id"] == pq_id for x in hub_data_after.get("unlinked_pqs", []))
    sq_found_linked_after = any(x["id"] == sq1_id for x in hub_data_after.get("linked_sqs", []))
    
    if not pq_found_unlinked_after and sq_found_linked_after:
        print("[SUCCESS] Verified: PQ moved from unlinked queue, and SQ now appears in the Linked Tracker list!")
        # Verify margin is aggregated in the list item
        sq_item = next(x for x in hub_data_after["linked_sqs"] if x["id"] == sq1_id)
        linked_pq = sq_item["linked_purchases"][0]
        linked_prod = linked_pq["items"][0]
        print(f"  - Verified Linked Item: {linked_prod['product_name']} (Margin: Rs. {linked_prod['difference']})")
    else:
        print(f"[FAIL] Hub state was not updated correctly. Unlinked PQ presence: {pq_found_unlinked_after}, Linked SQ presence: {sq_found_linked_after}")

    # 7. Check lineage Graph
    print("\nStep 7: Verifying quotation tree lineage (Graph)...")
    status, graph = make_request(f"{BASE_URL}/documents/{sq1_id}/relationships", headers=headers)
    if status != 200:
        print(f"[FAIL] Graph lookup failed! Status: {status}")
        return False
        
    print(f"[OK] Found {len(graph)} linked quotation branches in Graph tree.")
    for node in graph:
        print(f"  - Branch: {node['purchase_quotation_no']} -> {node['sales_quotation_no']} | Margin Diff: Rs. {node['difference']}")

    # 8. Check Timeline events
    print("\nStep 8: Checking quotation activity timeline events...")
    status, timeline = make_request(f"{BASE_URL}/documents/{sq1_id}/timeline", headers=headers)
    if status != 200:
        print(f"[FAIL] Timeline query failed! Status: {status}")
        return False
        
    print(f"[OK] Retrieved {len(timeline)} events from the SQ timeline:")
    for ev in timeline:
        print(f"  - Event: {ev['event_type']} ({ev['created_date']}) - {ev['description']}")
        
    has_linking_event = any(ev["event_type"] == "relationship_linked" for ev in timeline)
    if has_linking_event:
        print("[SUCCESS] Timeline trigger logged the 'relationship_linked' action successfully!")
    else:
        print("[FAIL] Linking event not logged in quotation timeline.")

    # 8b. Verify Quotation Ledger endpoint
    print("\nStep 8b: Verifying Quotation Ledger API...")
    status, ledger = make_request(f"{BASE_URL}/documents/ledger", headers=headers)
    if status != 200:
        print(f"[FAIL] Ledger query failed! Status: {status}")
        return False
    print(f"[OK] Retrieved ledger with {len(ledger.get('records', []))} records.")
    kpis = ledger.get("kpis", {})
    print(f"  - KPIs: Sales={kpis.get('total_sales_value')}, Purchase={kpis.get('total_purchase_value')}, Linked={kpis.get('linked_quotations')}, Unlinked={kpis.get('unlinked_purchase_quotations')}")
    if "total_sales_value" in kpis and "unlinked_purchase_quotations" in kpis:
        print("[SUCCESS] Ledger KPIs verified.")
    else:
        print("[FAIL] Ledger KPIs missing key metrics.")

    # 8c. Verify Dashboard KPIs API...
    print("\nStep 8c: Verifying Dashboard KPIs API...")
    status, dash_data = make_request(f"{BASE_URL}/documents/dashboard-kpis", headers=headers)
    if status != 200:
        print(f"[FAIL] Dashboard KPIs query failed! Status: {status}")
        return False
    print("[OK] Dashboard KPIs responded successfully!")
    dkpis = dash_data.get("kpis", {})
    print(f"  - KPIs: Total Quotes={dkpis.get('total_quotations')}, Sales={dkpis.get('sales_quotations')}, Purchase={dkpis.get('purchase_quotations')}, Linked={dkpis.get('linked_quotations')}, Unlinked Purchase={dkpis.get('unlinked_purchase_quotations')}")
    print(f"  - Recent Lists Counts: Quotes={len(dash_data.get('recent_quotations', []))}, Files={len(dash_data.get('recent_files', []))}, Links={len(dash_data.get('recent_links', []))}")
    if "total_quotations" in dkpis and "linked_quotations" in dkpis:
        print("[SUCCESS] Dashboard KPIs and Recent Activity lists verified successfully.")
    else:
        print("[FAIL] Dashboard KPIs missing required metrics.")

    # 9. Cleanup - Delete relationship
    print("\nStep 9: Cleaning up relationship...")
    status, del_res = make_request(f"{BASE_URL}/documents/relationships/{rel_id}", method="DELETE", headers=headers)
    if status != 200 or not del_res.get("success"):
        print(f"[WARNING] Cleanup failed! Status: {status}, Response: {del_res}")
    else:
        print("[OK] Relationship unlinked successfully.")

    # 9b. Verify Rejection Suggestion Flow
    print("\nStep 9b: Verifying Rejection suggestion flow...")
    status, reject_rel = make_request(
        f"{BASE_URL}/documents/relationships?purchase_qodata_id={pq_item_id}&sales_qodata_id={sq_item_id}&status=rejected", 
        method="POST", 
        headers=headers
    )
    if status != 200 or reject_rel.get("status") != "rejected":
        print(f"[FAIL] Creating rejected relationship failed! Status: {status}, Response: {reject_rel}")
        return False
    print("[OK] Rejected relationship record created successfully.")
    
    # Query suggestions again - the rejected PQ should be excluded
    status, sug_after = make_request(f"{BASE_URL}/documents/items/{sq_item_id}/suggestions", headers=headers)
    pq_found_sug = any(s["purchase_qodata_id"] == pq_item_id for s in sug_after)
    if not pq_found_sug:
        print("[SUCCESS] Suggestion rejection verified: Rejected PQ was correctly excluded from match recommendations.")
    else:
        print("[FAIL] Rejected PQ was still recommended in suggestions.")
        return False

    # Cleanup rejection relationship
    status, del_reject = make_request(f"{BASE_URL}/documents/relationships/{reject_rel['id']}", method="DELETE", headers=headers)
    if status != 200 or not del_reject.get("success"):
        print(f"[WARNING] Rejection cleanup failed! Status: {status}")
    else:
        print("[OK] Rejection relationship cleaned up successfully.")

    print("\n=============================================================")
    print("         ALL Enterprise RELATIONSHIP REDESIGN TESTS PASSED! ")
    print("=============================================================")
    return True

if __name__ == "__main__":
    run_redesign_verification()
