# -*- coding: utf-8 -*-
import os
import subprocess
import tempfile
import logging
from typing import Dict, Any, List
from app.config import settings

logger = logging.getLogger(__name__)

def build_pdf_html(doc_data: Dict[str, Any]) -> str:
    """
    Renders the document blocks into a beautiful, styled, printable A4 HTML template.
    Uses repeating headers and footers.
    """
    blocks = doc_data.get("blocks_json", [])
    tax_type = doc_data.get("tax_type", "CGST_SGST")
    discount_amount = doc_data.get("discount_amount", 0.0)
    discount_type = doc_data.get("discount_type", "absolute")
    freight_charges = doc_data.get("freight_charges", 0.0)
    tcs_percentage = doc_data.get("tcs_percentage", 0.0)
    
    subtotal = doc_data.get("subtotal", 0.0)
    discount_val = doc_data.get("discount_val", 0.0)
    cgst_total = doc_data.get("cgst_total", 0.0)
    sgst_total = doc_data.get("sgst_total", 0.0)
    igst_total = doc_data.get("igst_total", 0.0)
    tcs_amount = doc_data.get("tcs_amount", 0.0)
    grand_total = doc_data.get("grand_total", 0.0)
    amount_in_words = doc_data.get("amount_in_words", "Zero Rupees Only")

    # Extract Blocks
    header_block = next((b for b in blocks if b["type"] == "header"), None)
    customer_block = next((b for b in blocks if b["type"] == "customer"), None)
    table_block = next((b for b in blocks if b["type"] == "table"), None)
    signature_block = next((b for b in blocks if b["type"] == "signature"), None)
    
    text_blocks = [b for b in blocks if b["type"] == "text"]
    terms_blocks = [b for b in blocks if b["type"] == "terms"]

    # Header Details
    company_name = "TRANSOFT INFOTECH"
    company_address = "31/472-C, Sultan Ganj Crossing, Bye Pass Road, Agra, UP - 282004"
    company_gst = "09AANPA0445N1ZK"
    company_phone = "0562-4004458"
    company_email = "info@tinfotech.com"
    company_web = "www.tinfotech.com"
    company_sub = "Computer Hardware & Software, Electrical & Electronic Kits, Networking, Corporate Training.<br>Customized Software Solutions, Mobile App Development, E-Commerce Solutions, Plagiarism Checker"

    # Logo rendering
    show_logo = True
    if header_block:
        show_logo = header_block.get("content", {}).get("logo", True)
    _backend_dir = os.path.dirname(os.path.abspath(__file__))
    _logo_path = os.path.normpath(os.path.join(_backend_dir, '..', '..', 'frontend', 'public', 'logo.png')).replace('\\\\', '/').replace('\\', '/')
    logo_img_html = f'<img src="file:///{_logo_path}" alt="Logo" class="company-logo" />' if show_logo else ''

    # Customer Details
    cust_name = doc_data.get("customer_name", "")
    cust_address = doc_data.get("customer_address", "")
    cust_gstin = doc_data.get("customer_gstin", "")

    # Date / Doc Num
    doc_num = doc_data.get("quotation_number", "")
    doc_date = doc_data.get("date", "")
    subject = doc_data.get("subject", "")

    # Date formatting
    doc_date_formatted = doc_date
    try:
        parts = doc_date.split("-")
        if len(parts) == 3:
            doc_date_formatted = f"{parts[2]}/{parts[1]}/{parts[0]}"
    except Exception:
        pass

    # Build Table HTML
    items_html = ""
    total_qty = 0.0
    total_tax = 0.0
    total_amount = 0.0
    gst_groups = {}

    if table_block:
        items = table_block.get("content", {}).get("items", [])
        for idx, item in enumerate(items):
            rate = float(item.get("unit_rate", 0.0))
            qty = float(item.get("qty", 0.0))
            gst_pct = float(item.get("gst_percentage", 18.0))
            disc_taxable = item.get("discounted_taxable", qty * rate)
            total = item.get("total_amount", disc_taxable * (1 + gst_pct/100))
            tax_amt = item.get("tax_amount", 0.0)

            total_qty += qty
            total_tax += tax_amt
            total_amount += total

            # Group for tax analysis
            if gst_pct not in gst_groups:
                gst_groups[gst_pct] = {"taxable": 0.0, "tax": 0.0}
            gst_groups[gst_pct]["taxable"] += disc_taxable
            gst_groups[gst_pct]["tax"] += tax_amt

            items_html += f"""
            <tr>
                <td style="text-align: center; border-right: 1px solid #CBD5E0; border-bottom: 1px solid #CBD5E0;">{idx + 1}</td>
                <td style="border-right: 1px solid #CBD5E0; border-bottom: 1px solid #CBD5E0;">
                    <strong>{item.get('product_name')}</strong>
                    <div style="font-size: 10px; color: #555; white-space: pre-wrap; margin-top: 4px;">{item.get('technical_description')}</div>
                </td>
                <td style="text-align: center; border-right: 1px solid #CBD5E0; border-bottom: 1px solid #CBD5E0;">{item.get('hsn_sac', '')}</td>
                <td style="text-align: center; border-right: 1px solid #CBD5E0; border-bottom: 1px solid #CBD5E0;">{qty} {item.get('unit', 'NOS')}</td>
                <td style="text-align: right; border-right: 1px solid #CBD5E0; border-bottom: 1px solid #CBD5E0;">{rate:,.2f}</td>
                <td style="text-align: center; border-right: 1px solid #CBD5E0; border-bottom: 1px solid #CBD5E0;">{gst_pct:.0f}%</td>
                <td style="text-align: right; border-right: 1px solid #CBD5E0; border-bottom: 1px solid #CBD5E0;">{tax_amt:,.2f}</td>
                <td style="text-align: right; font-weight: bold; border-bottom: 1px solid #CBD5E0;">{total:,.2f}</td>
            </tr>
            """

    # Build Tax Analysis String
    tax_analysis_str = " | ".join(
        f"Taxable Amount: \u20b9 {data['taxable']:,.2f} GST@{rate:.0f}% \u20b9 {data['tax']:,.2f}"
        for rate, data in sorted(gst_groups.items())
    )

    # Build Terms & Conditions Blocks
    terms_html = ""
    for block in terms_blocks:
        content = block.get("content", {})
        title = content.get("title", "Terms & Conditions")
        body = content.get("body", "")
        items_list = [line.strip() for line in body.split("\n") if line.strip()]
        terms_html += f"<h3>{title}</h3><ol>"
        for term in items_list:
            # Strip leading number lists if present
            term_clean = term
            if term.startswith(tuple(str(i) + "." for i in range(1, 20))):
                term_clean = term.split(".", 1)[1].strip()
            terms_html += f"<li>{term_clean}</li>"
        terms_html += "</ol>"

    # Build Proposal Text Blocks
    text_blocks_html = ""
    for block in text_blocks:
        content = block.get("content", {})
        title = content.get("title", "")
        body = content.get("body", "")
        text_blocks_html += f"""
        <div class="text-block" style="margin-bottom: 15px;">
            {f'<h3>{title}</h3>' if title else ''}
            <div style="white-space: pre-wrap; line-height: 1.5; font-size: 11px;">{body}</div>
        </div>
        """

    # Signature Block Details
    signer = "Gopal Agarwal(9837066344)"
    if signature_block:
        signer = signature_block.get("content", {}).get("signer_name", "Gopal Agarwal(9837066344)")

    # Precompute HTML snippets for modifiers
    discount_html = ""
    if discount_val > 0:
        disc_label = f"Discount ({discount_amount}%)" if discount_type == "percentage" else "Discount"
        discount_html = f"""
        <tr>
            <td colspan="4" style="border: 1px solid #CBD5E0;"></td>
            <td colspan="3" class="summary-label" style="border: 1px solid #CBD5E0;">{disc_label}:</td>
            <td class="summary-value" style="color: #DC2626; border: 1px solid #CBD5E0;">- \u20b9 {discount_val:,.2f}</td>
        </tr>
        """

    freight_html = ""
    if freight_charges > 0:
        freight_html = f"""
        <tr>
            <td colspan="4" style="border: 1px solid #CBD5E0;"></td>
            <td colspan="3" class="summary-label" style="border: 1px solid #CBD5E0;">Freight/Transport Charges:</td>
            <td class="summary-value" style="border: 1px solid #CBD5E0;">\u20b9 {freight_charges:,.2f}</td>
        </tr>
        """

    tcs_html = ""
    if tcs_amount > 0:
        tcs_html = f"""
        <tr>
            <td colspan="4" style="border: 1px solid #CBD5E0;"></td>
            <td colspan="3" class="summary-label" style="border: 1px solid #CBD5E0;">TCS ({tcs_percentage}%):</td>
            <td class="summary-value" style="border: 1px solid #CBD5E0;">\u20b9 {tcs_amount:,.2f}</td>
        </tr>
        """

    # Precompute customer GSTIN block
    cust_gstin_html_left = f'<div style="font-weight: bold; font-family: monospace; color: #2D3748; margin-top: 4px;">GSTIN: {cust_gstin}</div>' if cust_gstin else ''

    # Precompute subject block
    subject_html = f'<div class="subject-block">Subject: {subject}</div>' if subject else ''

    # Precompute greeting block
    greeting_html = """
    <div style="font-size: 11px; color: #2D3748; line-height: 1.5; margin-bottom: 15px; font-family: 'Inter', sans-serif;">
        <div>Dear Sir,</div>
        <div style="margin-top: 3px;">
            At the outset we thank you for your interest in buying the products from Transoft Infotech. We are pleased to quote our best prices as:
        </div>
    </div>
    """

    # Precompute table block HTML
    table_html = ""
    if table_block:
        table_html = f"""
        <table class="product-table">
            <thead>
                <tr>
                    <th style="width: 5%; text-align: center;">SN</th>
                    <th style="width: 45%;">Description of Goods</th>
                    <th style="width: 10%; text-align: center;">HSN</th>
                    <th style="width: 10%; text-align: center;">Qty</th>
                    <th style="width: 10%; text-align: right;">Unit Rate</th>
                    <th style="width: 6%; text-align: center;">GST</th>
                    <th style="width: 7%; text-align: right;">Tax</th>
                    <th style="width: 10%; text-align: right;">Amount</th>
                </tr>
            </thead>
            <tbody>
                {items_html}
                <!-- Aggregated Total Row -->
                <tr>
                    <td style="border: 1px solid #CBD5E0;"></td>
                    <td style="border: 1px solid #CBD5E0;"></td>
                    <td style="border: 1px solid #CBD5E0;"></td>
                    <td style="text-align: center; font-weight: bold; border: 1px solid #CBD5E0;">{total_qty:.0f}</td>
                    <td colspan="2" style="text-align: center; font-weight: bold; border: 1px solid #CBD5E0;">Total</td>
                    <td style="text-align: right; font-weight: bold; border: 1px solid #CBD5E0;">\u20b9 {total_tax:,.2f}</td>
                    <td style="text-align: right; font-weight: bold; border: 1px solid #CBD5E0;">\u20b9 {total_amount:,.2f}</td>
                </tr>
                {discount_html}
                {freight_html}
                {tcs_html}
                <tr class="grand-total-row">
                    <td colspan="4" style="font-size: 9.5px; font-weight: normal; font-style: italic; background: #ffffff !important; border: 1px solid #CBD5E0; line-height: 1.3;">
                        <strong>Amount in Words:</strong> {amount_in_words}
                    </td>
                    <td colspan="3" class="summary-label" style="font-size: 11px; text-align: center; font-weight: bold; border: 1px solid #CBD5E0;">Grand Total</td>
                    <td class="summary-value" style="font-size: 11px; font-weight: bold; border: 1px solid #CBD5E0;">\u20b9 {grand_total:,.2f}</td>
                </tr>
                <!-- Tax Analysis Row -->
                <tr>
                    <td colspan="8" style="font-size: 9.5px; color: #4A5568; line-height: 1.4; border: 1px solid #CBD5E0; padding: 6px;">
                        <strong>Tax Analysis:</strong> {tax_analysis_str or 'N/A'}
                    </td>
                </tr>
            </tbody>
        </table>
        """

    html_content = f"""
    <!DOCTYPE html>
    <html>
    <head>
        <meta charset="utf-8">
        <title>Quotation - {doc_num}</title>
        <link href="https://fonts.googleapis.com/css2?family=Outfit:wght@300;400;500;600;700&family=Inter:wght@300;400;500;600;700&display=swap" rel="stylesheet">
        <style>
            @page {{
                size: A4;
                margin: 0;
            }}
            * {{
                box-sizing: border-box;
            }}
            body {{
                font-family: 'Inter', sans-serif;
                margin: 0;
                padding: 0;
                color: #2D3748;
                background-color: #ffffff;
                font-size: 11px;
                line-height: 1.4;
            }}
            
            /* Print layout scaffolding */
            .page-header, .page-header-space {{
                height: 210px;
            }}
            .page-footer, .page-footer-space {{
                height: 80px;
            }}
            
            .page-header {{
                position: fixed;
                top: 0;
                left: 0;
                right: 0;
                width: 100%;
                padding: 10px 40px;
                border-bottom: 2px solid #3B82F6;
                background: #ffffff;
                display: flex;
                justify-content: space-between;
                align-items: center;
                z-index: 1000;
            }}
            .logo-area-wrapper {{
                display: flex;
                align-items: center;
                gap: 15px;
            }}
            .company-logo {{
                width: 190px;
                height: 190px;
                object-fit: contain;
            }}
            .logo-area {{
                display: flex;
                flex-direction: column;
            }}
            .company-name {{
                font-family: 'Outfit', sans-serif;
                font-size: 20px;
                font-weight: 700;
                color: #1E3A8A;
                letter-spacing: 0.5px;
                line-height: 1.1;
            }}
            .company-sub {{
                font-size: 7px;
                color: #4B5563;
                text-transform: uppercase;
                margin-top: 4px;
                line-height: 1.3;
                font-weight: 600;
            }}
            .header-info {{
                text-align: right;
                font-size: 9px;
                color: #4B5563;
                line-height: 1.5;
            }}
            
            .page-footer {{
                position: fixed;
                bottom: 0;
                left: 0;
                right: 0;
                width: 100%;
                padding: 10px 40px;
                background: #ffffff;
                border-top: 1px solid #E5E7EB;
                z-index: 1000;
                display: flex;
                flex-direction: column;
                gap: 3px;
                justify-content: center;
            }}
            
            /* Main Content Layout */
            .document-container {{
                padding: 15px 40px;
            }}
            
            .customer-meta-section {{
                display: flex;
                justify-content: space-between;
                align-items: flex-start;
                margin-bottom: 15px;
                font-size: 11px;
                line-height: 1.4;
            }}
            
            .customer-name {{
                font-size: 13px;
                font-weight: 800;
                color: #1E3A8A;
                text-transform: uppercase;
            }}
            
            /* Subject */
            .subject-block {{
                font-size: 12px;
                font-weight: 700;
                margin-top: 10px;
                margin-bottom: 10px;
                color: #1a202c;
                text-decoration: underline;
                padding-bottom: 2px;
            }}
            
            /* Product Table */
            table.product-table {{
                width: 100%;
                border-collapse: collapse;
                margin-bottom: 15px;
                page-break-inside: auto;
            }}
            table.product-table tr {{
                page-break-inside: avoid;
                page-break-after: auto;
            }}
            table.product-table th {{
                background-color: #1E3A8A !important;
                color: #ffffff !important;
                font-family: 'Outfit', sans-serif;
                font-size: 10px;
                font-weight: 700;
                padding: 6px 8px;
                text-transform: uppercase;
                border: 1px solid #1e3a8a !important;
            }}
            table.product-table td {{
                padding: 6px 8px;
                border: 1px solid #CBD5E0;
                vertical-align: top;
            }}
            table.product-table tbody tr:nth-child(even) {{
                background-color: #F8FAFC;
            }}
            
            /* Table Summary Row */
            .summary-label {{
                text-align: right;
                font-weight: 600;
                color: #4A5568;
                background-color: #ffffff !important;
                border: 1px solid #CBD5E0 !important;
            }}
            .summary-value {{
                text-align: right;
                font-weight: 700;
                color: #1E3A8A;
                background-color: #ffffff !important;
                border: 1px solid #CBD5E0 !important;
            }}
            .grand-total-row td {{
                background-color: #EFF6FF !important;
                border-top: 2px solid #2563EB !important;
                border-bottom: 2px solid #2563EB !important;
            }}
            
            /* Text Blocks & Proposal details */
            .text-block h3, h3 {{
                font-family: 'Outfit', sans-serif;
                font-size: 13px;
                font-weight: 600;
                color: #1E3A8A;
                margin-top: 15px;
                margin-bottom: 6px;
                border-bottom: 1px solid #E2E8F0;
                padding-bottom: 3px;
            }}
            
            ol {{
                padding-left: 20px;
                margin-top: 5px;
            }}
            ol li {{
                margin-bottom: 5px;
                font-size: 10.5px;
                color: #4A5568;
                line-height: 1.4;
            }}
            
            /* Customer 3-column layout */
            .customer-col-left {{
                width: 40%;
            }}
            .customer-col-center {{
                width: 20%;
                text-align: center;
                align-self: center;
            }}
            .customer-col-right {{
                width: 40%;
                text-align: right;
            }}
            .doc-title-centered {{
                font-family: 'Outfit', sans-serif;
                font-size: 14px;
                font-weight: 700;
                color: #1a202c;
                border-bottom: 1px solid #000000;
                padding-bottom: 3px;
                display: inline-block;
                text-transform: uppercase;
                letter-spacing: 1px;
            }}

            /* Scaffolding Table to support Running Headers/Footers */
            .main-layout-table {{
                width: 100%;
                border-collapse: collapse;
            }}
            
        </style>
    </head>
    <body>
        <!-- Header overlay -->
        <div class="page-header">
            <div class="logo-area-wrapper">
                {logo_img_html}
                <div class="logo-area">
                    <span class="company-name">{company_name}</span>
                    <span class="company-sub">{company_sub}</span>
                </div>
            </div>
            <div class="header-info">
                <strong>GSTIN: {company_gst}</strong><br>
                Email: {company_email} | Web: {company_web}<br>
                Phone: {company_phone} | Mobile: 9837066344
            </div>
        </div>

        <!-- Footer overlay -->
        <div class="page-footer">
            <div style="font-size: 7.5px; color: #2D3748; font-weight: bold; border-b: 1px solid #E5E7EB; padding-bottom: 3px; text-align: center; width: 100%;">
                Bank Details: YES BANK LTD &nbsp;|&nbsp; Branch: SANJAY PLACE AGRA &nbsp;|&nbsp; IFSC Code: YESB0000050 &nbsp;|&nbsp; A/C No: 005084600002403 &nbsp;|&nbsp; A/C Type: OD A/C
            </div>
            <div style="display: flex; justify-content: space-between; align-items: center; font-size: 7.5px; color: #6B7280; font-weight: 500; width: 100%; margin-top: 3px;">
                <div>
                    Address: 31/472-C, Sultan Ganj Crossing, Bye Pass Road, Agra, Uttar Pradesh, 282004
                </div>
                <div style="text-align: right;">
                    PH: 0562-4004458 &nbsp;|&nbsp; Mobile: 9837066344 &nbsp;|&nbsp; Email: {company_email} &nbsp;|&nbsp; Website: {company_web}
                </div>
            </div>
        </div>

        <!-- Layout container that breaks pages -->
        <table class="main-layout-table">
            <thead>
                <tr>
                    <td>
                        <div class="page-header-space"></div>
                    </td>
                </tr>
            </thead>
            <tbody>
                <tr>
                    <td>
                        <div class="document-container">
                            <!-- Customer & Doc Meta Inline Block -->
                            <div class="customer-meta-section">
                                <!-- Left Column: Customer details -->
                                <div class="customer-col-left">
                                    <div style="font-weight: bold; color: #2D3748; margin-bottom: 2px;">To,</div>
                                    <div class="customer-name">{cust_name}</div>
                                    <div style="color: #4B5563; white-space: pre-wrap; margin-top: 3px;">{cust_address}</div>
                                    {cust_gstin_html_left}
                                </div>
                                
                                <!-- Center Column: Quotation title -->
                                <div class="customer-col-center">
                                    <div class="doc-title-centered">
                                        Quotation
                                    </div>
                                </div>
                                
                                <!-- Right Column: Reference & Date -->
                                <div class="customer-col-right">
                                    <div style="font-weight: bold; color: #2D3748; font-family: monospace; font-size: 11px; margin-bottom: 4px;">
                                        GSTIN: 09AANPA0445N1ZK
                                    </div>
                                    <div style="color: #4B5563;">
                                        Ref No: <span style="font-weight: 600; color: #1E3A8A; font-family: monospace;">{doc_num}</span>
                                    </div>
                                    <div style="color: #4B5563;">
                                        Date: <span style="font-weight: 600; font-family: monospace;">{doc_date_formatted}</span>
                                    </div>
                                </div>
                            </div>

                            {subject_html}
                            {greeting_html}

                            <!-- Custom Rich Text Proposal Blocks -->
                            {text_blocks_html}

                            <!-- Products Table Block -->
                            {table_html}

                            <!-- Terms and conditions block -->
                            {terms_html}

                            <!-- Signature Block -->
                            <div class="signature-area" style="margin-top: 25px; display: flex; flex-direction: column; align-items: flex-end; page-break-inside: avoid;">
                                <div style="text-align: right; font-size: 11px; color: #2D3748; margin-right: 15px; margin-bottom: 15px; line-height: 1.4;">
                                    <div>With thanks and best regards,</div>
                                    <div style="font-weight: bold; margin-top: 2px;">Yours Sincerely</div>
                                </div>
                                <div class="sig-box" style="text-align: center; width: 220px;">
                                    <div style="font-size: 11px;">For <strong>TRANSOFT INFOTECH</strong></div>
                                    <div class="sig-line" style="border-top: 1px solid #4B5563; margin-top: 40px; padding-top: 6px; font-weight: 600; color: #1E3A8A; font-size: 11px;">{signer}</div>
                                </div>
                            </div>
                        </div>
                    </td>
                </tr>
            </tbody>
            <tfoot>
                <tr>
                    <td>
                        <div class="page-footer-space"></div>
                    </td>
                </tr>
            </tfoot>
        </table>
    </body>
    </html>
    """
    return html_content

def compile_pdf(doc_data: Dict[str, Any], output_path: str) -> bool:
    """
    Compiles the document JSON into a structured HTML, saves to disk,
    launches Puppeteer script synchronously to output a pristine PDF.
    """
    # 1. Generate standard HTML string
    html_content = build_pdf_html(doc_data)
    
    # 2. Write HTML to temporary file
    temp_dir = tempfile.gettempdir()
    q_num_sanitized = doc_data.get('quotation_number', 'temp').replace('/', '_').replace('\\', '_')
    html_temp_file = os.path.join(temp_dir, f"quotation_{q_num_sanitized}.html")
    
    with open(html_temp_file, "w", encoding="utf-8") as f:
        f.write(html_content)
        
    try:
        import sys
        # 3. Call Node.js script using subprocess
        if getattr(sys, 'frozen', False):
            # Running inside PyInstaller executable (backend.exe)
            # The backend.exe is located in resources/app.asar.unpacked/bin/backend.exe
            # The pdf-renderer is copied to resources/app.asar.unpacked/pdf-renderer/
            exe_dir = os.path.dirname(sys.executable)
            node_script = os.path.normpath(os.path.join(exe_dir, "..", "pdf-renderer", "generate-pdf.js"))
        else:
            # Running in standard Python environment
            _this_dir = os.path.dirname(os.path.abspath(__file__))
            node_script = os.path.normpath(os.path.join(_this_dir, "..", "..", "pdf-renderer", "generate-pdf.js"))
        
        cmd = ["node", node_script, html_temp_file, output_path]
        logger.info(f"Running subprocess command: {' '.join(cmd)}")
        
        result = subprocess.run(
            cmd,
            stdout=subprocess.PIPE,
            stderr=subprocess.PIPE,
            text=True,
            check=True
        )
        
        logger.info("PDF Compilation stdout: " + result.stdout)
        return True
    except subprocess.CalledProcessError as e:
        logger.error(f"Puppeteer subprocess compilation failed: {e.stderr}")
        return False
    except Exception as e:
        logger.error(f"Failed to trigger PDF compile: {str(e)}")
        return False
    finally:
        # Clean up temp html file
        if os.path.exists(html_temp_file):
            try:
                os.remove(html_temp_file)
            except Exception:
                pass
                
def get_pdf_html_preview(doc_data: Dict[str, Any]) -> str:
    """
    Directly returns the styled HTML string for the live preview pane.
    """
    return build_pdf_html(doc_data)
