# TRANSOFT INFOTECH — Quotation System Schema Analysis

This document describes the structure and relationship of the quotation tables in the TRANSOFT INFOTECH CRM database: `QuotOrder` (headers) and `QOData` (line items).

---

## 1. Entity Relationship Overview

The quotation system uses a standard Master-Detail relationship:
- **`QuotOrder` (Master Table)**: Stores quotation metadata (e.g., Quotation Number, Date, Customer/Client ID, Subject, Terms & Conditions, and financial summary totals).
- **`QOData` (Detail Table)**: Stores individual line items (e.g., Product ID, custom description/specification, quantity, cost, discount, and calculated tax information).

```mermaid
erDiagram
    LedgerMaster ||--o{ QuotOrder : "places"
    QuotOrder ||--|{ QOData : "contains"
    ProductMaster ||--o{ QOData : "referenced by"
    masterTax ||--o{ QOData : "applies"
```

---

## 2. Table: `QuotOrder` (Quotation Header)

| Column Name | Data Type | Nullable | Description / Application Mapping |
| :--- | :--- | :--- | :--- |
| `QOID` | `int` | `NOT NULL` | Primary Key. Maps to quotation identifier. |
| `ClientID` | `int` | `YES` | Foreign Key referencing `LedgerMaster.ClientID` (Customer). |
| `CPid` | `int` | `YES` | Foreign Key referencing `ContactPerson.CPID`. |
| `QODate` | `date` | `YES` | Date the quotation was issued. |
| `QuotationNo` | `nvarchar` | `YES` | Unique, human-readable quotation number. |
| `QuotSubject` | `nvarchar` | `YES` | Subject line of the quotation. |
| `ShipAdd` | `nvarchar` | `YES` | Shipping address details. |
| `Freight` | `float` | `YES` | Freight charges/freight cost. |
| `TradeDisc` | `float` | `YES` | Trade discount applied on the order level. |
| `TotalTax` | `float` | `YES` | Sum of all taxes calculated for the quotation. |
| `RoundOff` | `float` | `YES` | Rounding adjustment applied to the grand total. |
| `BillAmount` | `float` | `YES` | Grand total billing amount (Inclusive of taxes/discounts). |
| `PaymentTerms` | `nvarchar` | `YES` | Payment terms & conditions. |
| `DeliveryTerms` | `nvarchar` | `YES` | Delivery timeline and terms. |
| `FrieghtTerms` | `nvarchar` | `YES` | Terms regarding shipping/freight responsibility. |
| `Installation` | `nvarchar` | `YES` | Terms regarding installation. |
| `ExtraTerms` | `nvarchar` | `YES` | Additional custom terms and conditions text. |
| `QuotValidityDays`| `int` | `YES` | Validity duration of quotation in days. |
| `QuotValidityDate`| `date` | `YES` | Expiry date of the quotation. |
| `ShipStateID` | `int` | `YES` | State ID for tax determination (CGST/SGST vs IGST). |
| `CompanyID` | `int` | `YES` | References the originating entity in `CompanyMaster`. |
| `IsQuotationProcessed`| `int` | `YES` | Workflow status flag (0 = Draft/Pending, 1 = Approved/Processed). |
| `QuotName` | `varchar` | `YES` | Custom label or descriptor for the quotation. |

---

## 3. Table: `QOData` (Quotation Line Items)

| Column Name | Data Type | Nullable | Description / Application Mapping |
| :--- | :--- | :--- | :--- |
| `QODataID` | `int` | `NOT NULL` | Primary Key. Maps to item identifier. |
| `QOID` | `int` | `YES` | Foreign Key referencing `QuotOrder.QOID`. |
| `ProdID` | `int` | `YES` | Foreign Key referencing `ProductMaster.ProductID`. |
| `ProductAlias` | `nvarchar` | `YES` | Overwritten user-facing product name (e.g. customized name). |
| `ModelNo` | `nvarchar` | `YES` | Model number of the product. |
| `Specs` | `nvarchar` | `YES` | Overwritten or detailed specifications/descriptions for this line. |
| `Qty` | `float` | `YES` | Number of units. |
| `UnitID` | `int` | `YES` | References the unit of measure in `UnitMaster`. |
| `Cost` | `float` | `YES` | Unit price/cost of the product before taxes/discounts. |
| `DiscTypeID` | `int` | `YES` | Discount calculation rule (1 = Percentage, 2 = Flat/Absolute). |
| `Discount` | `float` | `YES` | Discount rate or value applied to this line. |
| `Total` | `float` | `YES` | Subtotal after line discount, before tax (`Qty * Cost - Discount`). |
| `Tax` | `int` | `YES` | References `masterTax.taxID` (rate/type). |
| `taxST` | `int` | `YES` | Tax amount calculated for the line. |
| `netTotal` | `float` | `YES` | Final line total inclusive of taxes (`Total + taxST`). |
| `SerialNo` | `nvarchar` | `YES` | Display sequence index or physical serial numbers. |
| `Warranty` | `nvarchar` | `YES` | Line-item specific warranty notes. |
| `IsTaxPaid` | `int` | `YES` | Flag indicating if price is tax-inclusive. |

---

## 4. Integration & Mapping Strategy

To connect the FastAPI backend to the restored CRM SQL Server database, we map existing objects directly:

1. **Customers/Clients**:
   - Query from `LedgerMaster` filtering on `IsVendor = 0` (or `ClientGroupID` that matches Customer accounts).
   - Read `ClientID` (ID), `ClientName` (Name), `GSTIN` (GSTIN), `ClientAddress` (Address), `ClientPhone1` (Phone), and `ClientEmail` (Email).
2. **Products**:
   - Query from `ProductMaster`.
   - Read `ProductID` (ID), `ProductName` (Name), `ModelNo` (Model), `Specs` (Specifications), `Cost` (Price), `HSN_SCA` (HSN).
3. **Quotations**:
   - Write/Read from `QuotOrder` and `QOData`.
   - Instead of storing block-based documents in a JSON field (SQLite `blocks_json`), we will decompose the JSON document representation into structured records inside `QuotOrder` and `QOData` during persistence, and rebuild the editor blocks on retrieval.
