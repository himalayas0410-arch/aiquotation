# CRM Database Schema Analysis Report

This document contains a comprehensive analysis of the restored CRM database (`dbTransoft`).

## Summary of Tables

| Table Name | Row Count | Primary Key | Foreign Keys |
| :--- | :--- | :--- | :--- |
| `a` | 452 | `None` | None |
| `ActionMaster` | 5 | `ActionID` | None |
| `AdditionalTax` | 1 | `AdditionalTaxID` | None |
| `Bank` | 9 | `BankID` | None |
| `BankAccountType` | 3 | `AccTypeID` | None |
| `Caste` | 1 | `CasteID` | None |
| `ChqBookTransact` | 521 | `CBCNO` | ChqueBookMaster, ChqueStatusMaster |
| `ChqueBookMaster` | 24 | `ChqBookID` | LedgerMaster |
| `ChqueStatusMaster` | 6 | `ChqStatusID` | None |
| `CityMaster` | 338 | `CityID` | None |
| `ClientPrefixMaster` | 5 | `None` | None |
| `ClientTypeMaster` | 4 | `ClientTypeID` | None |
| `CompanyCertificate` | 24 | `CompCertID` | None |
| `CompanyMaster` | 10 | `CompanyID` | CityMaster, StateMaster |
| `CompanyPaymentCondition` | 36 | `CCID` | None |
| `ContactPerson` | 282 | `CPID` | ContactPersonContactMode, ContactPersonDesignation, LedgerMaster |
| `ContactPersonContactMode` | 3 | `CPContactModeID` | None |
| `ContactPersonDesignation` | 5 | `DesgID` | None |
| `CountryMaster` | 2 | `CountryID` | None |
| `Department` | 6 | `DeptID` | None |
| `Designation` | 8 | `DesgID` | None |
| `DiscTypeMaster` | 2 | `DiscTypeID` | None |
| `Documents` | 0 | `DocID` | None |
| `DRCR` | 2 | `None` | None |
| `EFileCategory` | 4 | `EFileCategoryID` | None |
| `EFileMgmt` | 9982 | `EfileID` | TaskOrder |
| `einovoicetoken` | 1207 | `EID` | None |
| `einvoiceLog` | 3333 | `einvID` | None |
| `EmployeeAttendance` | 30 | `AttDate, LedgerID` | EmployeeAttendance |
| `EmployeeSalary` | 0 | `ESID` | LedgerMaster, LedgerTrans |
| `EmployeeType` | 4 | `empTypeID` | None |
| `EmpStatusMaster` | 5 | `StatusID` | None |
| `EndCustomer` | 0 | `CustID` | None |
| `Event_log` | 7472 | `logID` | None |
| `EwayData` | 92 | `EwayDataID` | None |
| `FileMaster` | 30 | `FileID` | RackMaster |
| `FinancialYear` | 6 | `FYID` | None |
| `FreezeFinancialYear` | 4 | `None` | None |
| `Groups` | 21 | `GroupID` | None |
| `GstApiMaster` | 69 | `GstApiID` | None |
| `HolidayMaster` | 127 | `HolidayDate` | None |
| `HSNCode` | 14471 | `HsnID` | None |
| `IndentOrder` | 0 | `IOID` | LedgerMaster |
| `IndentVendorMap` | 0 | `IORfqID` | None |
| `InvoiceTypeMaster` | 15 | `InvoiceTypeID` | None |
| `IOData` | 0 | `IODataID` | IndentOrder |
| `LDClauseMaster` | 1 | `LDClauseID` | None |
| `LeadActions` | 0 | `LeadActionID` | ActionMaster, Leads |
| `LeadCategory` | 52 | `LeadCatID` | None |
| `LeadGenerationModeMaster` | 3 | `LGMID` | None |
| `LeadMaterial` | 5 | `LeadMatID` | Leads, ProductMaster |
| `Leads` | 21 | `LeadID` | LeadGenerationModeMaster, LedgerMaster, Users |
| `LeadStatus` | 3 | `StatusID` | None |
| `LedgerGroupMaster` | 101 | `LedgerGroupID` | LedgerGroupNature |
| `LedgerGroupNature` | 5 | `GNID` | None |
| `LedgerMaster` | 3312 | `ClientID` | LedgerMaster |
| `LedgerPayment` | 8377 | `POPID` | None |
| `LedgerTrans` | 27666 | `LTID` | None |
| `LedgerTransData` | 91994 | `LTDID` | None |
| `LedgerTransType` | 4 | `LedgerTransTypeID` | None |
| `LetterCustom` | 1054 | `LetterID` | LetterTypeMaster |
| `LetterTypeMaster` | 43 | `LetterTypeID` | None |
| `ManufMaster` | 2 | `ManfID` | None |
| `MaritalStatusMaster` | 3 | `MaritalStatusID` | None |
| `masterTax` | 35 | `taxID` | None |
| `MonthMaster` | 12 | `MonthID` | None |
| `OTP` | 0 | `OTPID` | None |
| `PaymentModes` | 5 | `PMID` | None |
| `POChallanMap` | 494 | `PCMapID` | None |
| `POData` | 8193 | `PODataID` | PurchaseOrder |
| `PODataSerialNo` | 16782 | `PODataSrID` | None |
| `POINData` | 537 | `POINDataID` | PurchaseOrderIN, WarrantyPeriodMaster |
| `POPurchaseMap` | 15 | `PPMapID` | None |
| `PrintMaster` | 4 | `PrintID` | None |
| `ProductMaster` | 1576 | `ProductID` | LeadCategory, ProductMaster |
| `ProductPricingFactor` | 0 | `None` | None |
| `ProductTag` | 0 | `ProductTagID` | ProductMaster |
| `ProductTagData` | 0 | `ProductTagDataID` | ProductMaster, ProductTag, UnitMaster |
| `ProductTaxMap` | 3722 | `ProductID` | None |
| `ProductTypeMaster` | 2 | `ProductTypeID` | None |
| `PurchaseOrder` | 5221 | `POID` | InvoiceTypeMaster, LedgerMaster |
| `PurchaseOrderIN` | 352 | `POINID` | CompanyMaster, LedgerMaster, QuotOrder, TaskOrder |
| `QOData` | 3368 | `QODataID` | QuotOrder, WarrantyPeriodMaster |
| `Qualifications` | 10 | `QualID` | None |
| `QuotationData` | 0 | `QuotationDataID` | None |
| `QuotationDataIN` | 0 | `None` | None |
| `QuotationIN` | 0 | `quotationID` | None |
| `QuotationOUT` | 20 | `quotationID` | None |
| `QuotOrder` | 1295 | `QOID` | LedgerMaster |
| `RackMaster` | 1 | `RackID` | None |
| `RecurringInvoiceLog` | 0 | `LogID` | None |
| `Religion` | 1 | `RelID` | None |
| `rptClientMaster` | 3312 | `ClientID` | None |
| `rptDocumentSearch` | 0 | `None` | None |
| `rptProductBarCodes` | 10 | `BarID` | None |
| `rptProductTag` | 0 | `BarID` | None |
| `rptProformaInvoice` | 1 | `None` | None |
| `rptQuotation` | 0 | `None` | None |
| `rptQuotationDATA` | 0 | `None` | None |
| `SaleOrder` | 13078 | `SOID` | InvoiceTypeMaster, LedgerMaster |
| `SaleOrderNon` | 105 | `SOIDNon` | LedgerMaster |
| `SchoolList` | 6958 | `None` | None |
| `SenderEmail` | 3 | `SenderEmailID` | None |
| `SMSConfig` | 1 | `SMSConfigID` | None |
| `SOData` | 20029 | `SODataID` | SaleOrder |
| `SODataNon` | 201 | `SODataIDNon` | SaleOrderNon |
| `SOInvoiceMap` | 17408 | `SIMapID` | None |
| `StateMaster` | 38 | `StateID` | None |
| `Stock` | 18419 | `stockID` | None |
| `StockLedgerEntry` | 27 | `AsOnDate, StockLedgerID` | None |
| `StockOnDate` | 784 | `stockOnDateID` | None |
| `SubCategory` | 9 | `SubCatID` | None |
| `supplyType` | 23 | `supplyID` | None |
| `sysdiagrams` | 1 | `diagram_id` | None |
| `TaskDocuments` | 2717 | `TaskDocID` | None |
| `TaskOrder` | 2390 | `TOID` | None |
| `TaskOrderData` | 2655 | `TODataID` | TaskOrder |
| `TaskPriorityMaster` | 3 | `TaskPriorityID` | None |
| `TaskStatusMaster` | 9 | `TaskStatusID` | None |
| `tbl_ImportError` | 0 | `ImportID` | None |
| `tbl_LedgerGroupMapping` | 293 | `LGMID` | None |
| `TempIndent` | 3 | `indentID` | None |
| `TempLeadData` | 0 | `LeadDataID` | None |
| `TempPOdata` | 1 | `None` | None |
| `TempQuotation` | 1 | `None` | None |
| `Test` | 2 | `None` | None |
| `tmp1` | 259 | `None` | None |
| `tmpGoodsEntry` | 0 | `None` | None |
| `tmpPurchaseDate` | 200 | `None` | None |
| `tmpStock` | 1 | `stockID` | None |
| `TmpStockSummary` | 43 | `PCID` | None |
| `TnC` | 2 | `TnCID` | None |
| `TnC1` | 5 | `None` | None |
| `UnitMaster` | 56 | `UnitID` | None |
| `UserGroupMapping` | 198 | `UGID` | Groups, Users |
| `Users` | 31 | `UserID` | None |
| `VatSummary` | 146 | `TDID` | MonthMaster |
| `VehicalDetails` | 166 | `TransDetailID` | None |
| `VendorMaster` | 0 | `VendorID` | Bank, BankAccountType, CityMaster, ClientTypeMaster, CountryMaster, StateMaster |
| `VendorProductMap` | 14 | `mapID` | None |
| `WarrantyPeriodMaster` | 3 | `WPID` | None |
| `WarrantyTypeMaster` | 2 | `None` | None |
| `xxxx` | 1127 | `None` | None |

## Table Details

### Table: `a`

- **Purpose**: CRM data store for `a` operations.
- **Row Count**: 452
- **Primary Key**: `None`
- **Foreign Keys**: None

#### Columns:

- `Erro` (varchar, null)
- `errortime` (datetime, null)

### Table: `ActionMaster`

- **Purpose**: CRM data store for `ActionMaster` operations.
- **Row Count**: 5
- **Primary Key**: `ActionID`
- **Foreign Keys**: None

#### Columns:

- `ActionID` (int, not null)
- `ActionName` (nvarchar, null)

### Table: `AdditionalTax`

- **Purpose**: CRM data store for `AdditionalTax` operations.
- **Row Count**: 1
- **Primary Key**: `AdditionalTaxID`
- **Foreign Keys**: None

#### Columns:

- `AdditionalTaxID` (int, not null)
- `TaxPercentage` (float, null)
- `TaxPercentageNonGST` (float, null)
- `DateFrom` (date, null)
- `DateTo` (date, null)
- `ASID` (int, null)
- `Amount` (float, null)

### Table: `Bank`

- **Purpose**: CRM data store for `Bank` operations.
- **Row Count**: 9
- **Primary Key**: `BankID`
- **Foreign Keys**: None

#### Columns:

- `BankID` (int, not null)
- `BankName` (nvarchar, null)

### Table: `BankAccountType`

- **Purpose**: CRM data store for `BankAccountType` operations.
- **Row Count**: 3
- **Primary Key**: `AccTypeID`
- **Foreign Keys**: None

#### Columns:

- `AccTypeID` (int, not null)
- `AccTypeName` (nvarchar, null)

### Table: `Caste`

- **Purpose**: CRM data store for `Caste` operations.
- **Row Count**: 1
- **Primary Key**: `CasteID`
- **Foreign Keys**: None

#### Columns:

- `CasteID` (int, not null)
- `CasteName` (varchar, null)
- `IsDefault` (int, null)

### Table: `ChqBookTransact`

- **Purpose**: CRM data store for `ChqBookTransact` operations.
- **Row Count**: 521
- **Primary Key**: `CBCNO`
- **Foreign Keys**: ChqueBookMaster, ChqueStatusMaster

#### Columns:

- `CBCNO` (int, not null)
- `ChqBookID` (int, null)
- `ChqNo` (nvarchar, null)
- `LedgerID` (int, null)
- `ChqStatusID` (int, null)
- `ChqIssueDate` (date, null)
- `ChqValidityDate` (date, null)
- `ChqPaymentDate` (date, null)
- `ChqAmount` (float, null)
- `ChqRemarks` (nvarchar, null)
- `LTID` (int, null)
- `EntryDate` (date, null)
- `UpdateDate` (date, null)
- `InsertBy` (int, null)
- `UpdateBy` (int, null)

### Table: `ChqueBookMaster`

- **Purpose**: CRM data store for `ChqueBookMaster` operations.
- **Row Count**: 24
- **Primary Key**: `ChqBookID`
- **Foreign Keys**: LedgerMaster

#### Columns:

- `ChqBookID` (int, not null)
- `BankID` (int, null)
- `BankAccNo` (nvarchar, null)
- `IssueDate` (date, null)
- `ChqNoFrom` (nvarchar, null)
- `ChqNoTo` (nvarchar, null)
- `NoOfChques` (int, null)
- `EntryDate` (date, null)
- `UpdateDate` (date, null)
- `InsertBy` (int, null)
- `UpdateBy` (int, null)

### Table: `ChqueStatusMaster`

- **Purpose**: CRM data store for `ChqueStatusMaster` operations.
- **Row Count**: 6
- **Primary Key**: `ChqStatusID`
- **Foreign Keys**: None

#### Columns:

- `ChqStatusID` (int, not null)
- `ChqStatusName` (nvarchar, null)
- `IsDefault` (int, null)
- `DisplayOrder` (int, null)
- `StatusColor` (nvarchar, null)

### Table: `CityMaster`

- **Purpose**: CRM data store for `CityMaster` operations.
- **Row Count**: 338
- **Primary Key**: `CityID`
- **Foreign Keys**: None

#### Columns:

- `CityID` (int, not null)
- `CityName` (nvarchar, null)

### Table: `ClientPrefixMaster`

- **Purpose**: CRM data store for `ClientPrefixMaster` operations.
- **Row Count**: 5
- **Primary Key**: `None`
- **Foreign Keys**: None

#### Columns:

- `PrefixID` (int, not null)
- `PrefixName` (nvarchar, null)

### Table: `ClientTypeMaster`

- **Purpose**: CRM data store for `ClientTypeMaster` operations.
- **Row Count**: 4
- **Primary Key**: `ClientTypeID`
- **Foreign Keys**: None

#### Columns:

- `ClientTypeID` (int, not null)
- `ClientTypeName` (nvarchar, null)

### Table: `CompanyCertificate`

- **Purpose**: CRM data store for `CompanyCertificate` operations.
- **Row Count**: 24
- **Primary Key**: `CompCertID`
- **Foreign Keys**: None

#### Columns:

- `CompCertID` (int, not null)
- `CompanyID` (int, null)
- `CertificateName` (nvarchar, null)
- `CertificateNo` (nvarchar, null)
- `IssueDate` (date, null)
- `ReCetificationDueDate` (date, null)
- `ValidityDate` (date, null)
- `CeritificationDate` (date, null)
- `IssuedByOrganization` (nvarchar, null)
- `OrgCPName` (nvarchar, null)
- `OrgEmail` (nchar, null)
- `OrgMobile` (nvarchar, null)
- `OrgPhoneNo` (nvarchar, null)
- `OrgFaxNo` (nvarchar, null)
- `OrgWebSite` (nvarchar, null)
- `Remarks` (nvarchar, null)
- `IsAmountType` (bit, null)
- `CertType` (int, null)
- `CertPath` (nvarchar, null)
- `EntryDate` (date, null)
- `UpdateOn` (date, null)
- `UpdateByUserID` (nchar, null)
- `InsertUserID` (int, null)

### Table: `CompanyMaster`

- **Purpose**: CRM data store for `CompanyMaster` operations.
- **Row Count**: 10
- **Primary Key**: `CompanyID`
- **Foreign Keys**: CityMaster, StateMaster

#### Columns:

- `CompanyID` (int, not null)
- `CompanyName` (nvarchar, null)
- `ComTIN` (nvarchar, null)
- `ComSTNO` (nvarchar, null)
- `ComPAN` (nvarchar, null)
- `ComAddress` (nvarchar, null)
- `ComPincode` (nvarchar, null)
- `ComCityID` (int, null)
- `ComStateID` (int, null)
- `ComMobile1` (nvarchar, null)
- `ComMobile2` (nvarchar, null)
- `ComPhoneNo` (nvarchar, null)
- `ComFaxNo` (nvarchar, null)
- `ComEmail` (nvarchar, null)
- `ComWebsite` (nvarchar, null)
- `ComStockRequired` (int, null)
- `Prefix` (nvarchar, null)
- `IsDefault` (int, null)
- `PrefixPO` (nvarchar, null)
- `BankName` (nvarchar, null)
- `Branch` (nvarchar, null)
- `IFSC` (nvarchar, null)
- `ACNO` (nvarchar, null)
- `ACType` (nvarchar, null)
- `HeaderImage` (image, null)
- `FooterImage` (image, null)
- `QuotNoteHeader` (nvarchar, null)
- `QuotNoteFooter` (nvarchar, null)
- `DirectorName` (nvarchar, null)
- `GSTIN` (nvarchar, null)
- `GrossTurnover` (float, null)
- `TC1` (nvarchar, null)
- `TC2` (nvarchar, null)
- `TC3` (nvarchar, null)
- `TC4` (nvarchar, null)
- `TC5` (nvarchar, null)
- `TC6` (nvarchar, null)
- `TC7` (nvarchar, null)
- `TC8` (nvarchar, null)
- `TC9` (nvarchar, null)
- `TC10` (nvarchar, null)
- `QTC1` (nvarchar, null)
- `QTC2` (nvarchar, null)
- `QTC3` (nvarchar, null)
- `QTC4` (nvarchar, null)
- `QTC5` (nvarchar, null)
- `QTC6` (nvarchar, null)
- `PrintStamp` (varchar, null)
- `DateFrom` (date, null)
- `DateTo` (date, null)
- `gspid` (varchar, null)
- `gspsecret` (varchar, null)
- `user_name` (varchar, null)
- `password` (varchar, null)
- `gspid_demo` (varchar, null)
- `gspsecret_demo` (varchar, null)

### Table: `CompanyPaymentCondition`

- **Purpose**: CRM data store for `CompanyPaymentCondition` operations.
- **Row Count**: 36
- **Primary Key**: `CCID`
- **Foreign Keys**: None

#### Columns:

- `CCID` (int, not null)
- `CompanyID` (int, null)
- `Condition` (nvarchar, null)
- `DisplayOrder` (int, null)

### Table: `ContactPerson`

- **Purpose**: CRM data store for `ContactPerson` operations.
- **Row Count**: 282
- **Primary Key**: `CPID`
- **Foreign Keys**: ContactPersonContactMode, ContactPersonDesignation, LedgerMaster

#### Columns:

- `CPID` (int, not null)
- `CPClientID` (int, null)
- `CPName` (nvarchar, null)
- `CPDesgID` (int, null)
- `CPPhone` (nvarchar, null)
- `CPMob` (nvarchar, null)
- `CPEmail` (nvarchar, null)
- `CPWeb` (nvarchar, null)
- `CPContactMode` (int, null)
- `CPPreferredTimeFrom` (time, null)
- `CPPreferredTimeTo` (time, null)

### Table: `ContactPersonContactMode`

- **Purpose**: CRM data store for `ContactPersonContactMode` operations.
- **Row Count**: 3
- **Primary Key**: `CPContactModeID`
- **Foreign Keys**: None

#### Columns:

- `CPContactModeID` (int, not null)
- `CPContactModeName` (nvarchar, null)

### Table: `ContactPersonDesignation`

- **Purpose**: CRM data store for `ContactPersonDesignation` operations.
- **Row Count**: 5
- **Primary Key**: `DesgID`
- **Foreign Keys**: None

#### Columns:

- `DesgID` (int, not null)
- `DesgName` (nvarchar, null)

### Table: `CountryMaster`

- **Purpose**: CRM data store for `CountryMaster` operations.
- **Row Count**: 2
- **Primary Key**: `CountryID`
- **Foreign Keys**: None

#### Columns:

- `CountryID` (int, not null)
- `CountryName` (nvarchar, null)

### Table: `Department`

- **Purpose**: CRM data store for `Department` operations.
- **Row Count**: 6
- **Primary Key**: `DeptID`
- **Foreign Keys**: None

#### Columns:

- `DeptID` (int, not null)
- `DeptName` (nvarchar, null)
- `IsDefault` (int, null)

### Table: `Designation`

- **Purpose**: CRM data store for `Designation` operations.
- **Row Count**: 8
- **Primary Key**: `DesgID`
- **Foreign Keys**: None

#### Columns:

- `DesgID` (int, not null)
- `DesgName` (nvarchar, null)
- `IsDefault` (int, null)

### Table: `DiscTypeMaster`

- **Purpose**: CRM data store for `DiscTypeMaster` operations.
- **Row Count**: 2
- **Primary Key**: `DiscTypeID`
- **Foreign Keys**: None

#### Columns:

- `DiscTypeID` (int, not null)
- `DiscTypeName` (nvarchar, null)

### Table: `Documents`

- **Purpose**: CRM data store for `Documents` operations.
- **Row Count**: 0
- **Primary Key**: `DocID`
- **Foreign Keys**: None

#### Columns:

- `DocID` (int, not null)
- `FileNo` (nvarchar, not null)
- `FileDate` (date, null)
- `FileSubject` (nvarchar, null)
- `FileContents` (nvarchar, null)
- `FilePath` (nvarchar, null)
- `docType` (nvarchar, null)

### Table: `DRCR`

- **Purpose**: CRM data store for `DRCR` operations.
- **Row Count**: 2
- **Primary Key**: `None`
- **Foreign Keys**: None

#### Columns:

- `ID` (int, null)
- `DRCR` (nvarchar, null)

### Table: `EFileCategory`

- **Purpose**: CRM data store for `EFileCategory` operations.
- **Row Count**: 4
- **Primary Key**: `EFileCategoryID`
- **Foreign Keys**: None

#### Columns:

- `EFileCategoryID` (int, not null)
- `EFileCategoryName` (nvarchar, null)
- `DisplayOrder` (int, null)

### Table: `EFileMgmt`

- **Purpose**: CRM data store for `EFileMgmt` operations.
- **Row Count**: 9982
- **Primary Key**: `EfileID`
- **Foreign Keys**: TaskOrder

#### Columns:

- `EfileID` (int, not null)
- `FileID` (int, null)
- `DocCode` (nvarchar, null)
- `LedgerID` (int, null)
- `DocSubject` (nvarchar, null)
- `Description` (nvarchar, null)
- `Keywords` (nvarchar, null)
- `DocDate` (date, null)
- `CreationDate` (date, null)
- `FilePath` (nvarchar, null)
- `QOID` (int, null)
- `POID` (int, null)
- `POINID` (int, null)
- `SOID` (int, null)
- `TOID` (int, null)
- `LTID` (int, null)
- `LeadID` (int, null)
- `UserID` (int, null)
- `LetterID` (int, null)

### Table: `einovoicetoken`

- **Purpose**: CRM data store for `einovoicetoken` operations.
- **Row Count**: 1207
- **Primary Key**: `EID`
- **Foreign Keys**: None

#### Columns:

- `EID` (int, not null)
- `TokenDate` (datetime, null)
- `TokenNo` (varchar, null)

### Table: `einvoiceLog`

- **Purpose**: CRM data store for `einvoiceLog` operations.
- **Row Count**: 3333
- **Primary Key**: `einvID`
- **Foreign Keys**: None

#### Columns:

- `einvID` (int, not null)
- `jsonWrite` (nvarchar, null)
- `jsonResponse` (nvarchar, null)
- `RequestID` (varchar, null)

### Table: `EmployeeAttendance`

- **Purpose**: CRM data store for `EmployeeAttendance` operations.
- **Row Count**: 30
- **Primary Key**: `AttDate, LedgerID`
- **Foreign Keys**: EmployeeAttendance

#### Columns:

- `LedgerID` (int, not null)
- `AttDate` (date, not null)
- `Att` (float, null)
- `InTime` (nvarchar, null)
- `OutTime` (nvarchar, null)
- `IsLate` (int, null)
- `Remarks` (nvarchar, null)
- `InTimeConfig` (nvarchar, null)
- `OutTimeConfig` (nvarchar, null)
- `CreatedBy` (int, null)
- `ModifiedBy` (int, null)
- `EntryDate` (date, null)

### Table: `EmployeeSalary`

- **Purpose**: CRM data store for `EmployeeSalary` operations.
- **Row Count**: 0
- **Primary Key**: `ESID`
- **Foreign Keys**: LedgerMaster, LedgerTrans

#### Columns:

- `ESID` (int, not null)
- `LTID` (bigint, null)
- `LedgerID` (int, null)
- `Vr_Dt` (date, null)
- `BankID` (int, null)
- `BasicPay` (float, null)
- `Advance` (float, null)
- `Pending` (float, null)
- `Incentive` (float, null)
- `Conveyance` (float, null)
- `Deduction` (float, null)
- `NetPayment` (float, null)
- `PaidAmount` (float, null)
- `CreatedBy` (int, null)
- `ModifiedBy` (int, null)
- `EntryDate` (date, null)
- `ModifiedDate` (date, null)
- `Remarks` (nvarchar, null)
- `MonthID` (int, null)
- `YearID` (int, null)

### Table: `EmployeeType`

- **Purpose**: CRM data store for `EmployeeType` operations.
- **Row Count**: 4
- **Primary Key**: `empTypeID`
- **Foreign Keys**: None

#### Columns:

- `empTypeID` (int, not null)
- `EmpTypeName` (nvarchar, null)
- `IsDefault` (int, null)
- `UserID` (int, null)

### Table: `EmpStatusMaster`

- **Purpose**: CRM data store for `EmpStatusMaster` operations.
- **Row Count**: 5
- **Primary Key**: `StatusID`
- **Foreign Keys**: None

#### Columns:

- `StatusID` (int, not null)
- `StatusName` (nvarchar, null)
- `CreatedBy` (int, null)
- `IsDefault` (int, null)

### Table: `EndCustomer`

- **Purpose**: CRM data store for `EndCustomer` operations.
- **Row Count**: 0
- **Primary Key**: `CustID`
- **Foreign Keys**: None

#### Columns:

- `CustID` (int, not null)
- `Region` (varchar, null)
- `CustomerName` (varchar, null)
- `Segment` (varchar, null)
- `ContactPerson` (varchar, null)
- `Designation` (varchar, null)
- `ContactNo` (varchar, null)
- `Address` (varchar, null)
- `Email` (varchar, null)
- `Type` (varchar, null)
- `TypePartner` (varchar, null)
- `AltNo` (varchar, null)
- `IsSoftwareUsing` (varchar, null)
- `IfYesWhich` (varchar, null)
- `Website` (varchar, null)
- `Fax` (varchar, null)
- `BusinessFax` (varchar, null)
- `NewPhoneNo` (varchar, null)
- `Country` (varchar, null)
- `Industry` (varchar, null)
- `State` (varchar, null)
- `IsDeleted` (int, null)

### Table: `Event_log`

- **Purpose**: CRM data store for `Event_log` operations.
- **Row Count**: 7472
- **Primary Key**: `logID`
- **Foreign Keys**: None

#### Columns:

- `logID` (bigint, not null)
- `logTime` (datetime, null)
- `EventType` (nvarchar, null)
- `Details` (nvarchar, null)
- `UserID` (int, null)
- `Visible` (int, null)

### Table: `EwayData`

- **Purpose**: CRM data store for `EwayData` operations.
- **Row Count**: 92
- **Primary Key**: `EwayDataID`
- **Foreign Keys**: None

#### Columns:

- `EwayDataID` (int, not null)
- `supplytype` (varchar, null)
- `subSupplyType` (varchar, null)
- `subSupplyDesc` (varchar, null)
- `docType` (varchar, null)
- `docNo` (varchar, null)
- `docDate` (date, null)
- `fromGstin` (varchar, null)
- `fromTrdName` (varchar, null)
- `fromAddr1` (varchar, null)
- `fromAddr2` (varchar, null)
- `fromPlace` (varchar, null)
- `fromPincode` (varchar, null)
- `actFromStateCode` (varchar, null)
- `fromStateCode` (varchar, null)
- `toGstin` (varchar, null)
- `toTrdName` (varchar, null)
- `toAddr1` (varchar, null)
- `toAddr2` (varchar, null)
- `toPlace` (varchar, null)
- `toPincode` (varchar, null)
- `actToStateCode` (varchar, null)
- `toStateCode` (varchar, null)
- `transactionType` (int, null)
- `otherValue` (varchar, null)
- `totalValue` (float, null)
- `cgstValue` (float, null)
- `sgstValue` (float, null)
- `igstValue` (float, null)
- `cessValue` (float, null)
- `cessNonAdvolValue` (float, null)
- `SOID` (int, null)

### Table: `FileMaster`

- **Purpose**: CRM data store for `FileMaster` operations.
- **Row Count**: 30
- **Primary Key**: `FileID`
- **Foreign Keys**: RackMaster

#### Columns:

- `FileID` (int, not null)
- `FileNo` (nvarchar, null)
- `FileName` (nvarchar, null)
- `RackID` (int, null)
- `LedgerID` (int, null)
- `CreationDate` (date, null)
- `FileRemarks` (nvarchar, null)
- `UserID` (int, null)

### Table: `FinancialYear`

- **Purpose**: CRM data store for `FinancialYear` operations.
- **Row Count**: 6
- **Primary Key**: `FYID`
- **Foreign Keys**: None

#### Columns:

- `FYID` (int, not null)
- `FYName` (nvarchar, null)
- `FYPrefix` (nvarchar, null)
- `DateFrom` (date, null)
- `DateTo` (date, null)

### Table: `FreezeFinancialYear`

- **Purpose**: CRM data store for `FreezeFinancialYear` operations.
- **Row Count**: 4
- **Primary Key**: `None`
- **Foreign Keys**: None

#### Columns:

- `FYID` (int, null)
- `IsFreeze` (int, null)

### Table: `Groups`

- **Purpose**: CRM data store for `Groups` operations.
- **Row Count**: 21
- **Primary Key**: `GroupID`
- **Foreign Keys**: None

#### Columns:

- `GroupID` (int, not null)
- `GroupName` (varchar, null)
- `GroupCreatedBy` (int, null)

### Table: `GstApiMaster`

- **Purpose**: CRM data store for `GstApiMaster` operations.
- **Row Count**: 69
- **Primary Key**: `GstApiID`
- **Foreign Keys**: None

#### Columns:

- `GstApiID` (int, not null)
- `GstApiNo` (int, null)
- `GstApiName` (nvarchar, null)
- `APICategory` (int, null)
- `GSTApiUrl` (nvarchar, null)

### Table: `HolidayMaster`

- **Purpose**: CRM data store for `HolidayMaster` operations.
- **Row Count**: 127
- **Primary Key**: `HolidayDate`
- **Foreign Keys**: None

#### Columns:

- `HolidayDate` (datetime, not null)
- `HolidayDetails` (nvarchar, null)
- `CreatedBy` (int, null)
- `ModifiedBy` (int, null)
- `EntryDate` (datetime, null)

### Table: `HSNCode`

- **Purpose**: CRM data store for `HSNCode` operations.
- **Row Count**: 14471
- **Primary Key**: `HsnID`
- **Foreign Keys**: None

#### Columns:

- `HsnID` (int, not null)
- `HSN_Code` (varchar, null)
- `HSNDescription` (varchar, null)

### Table: `IndentOrder`

- **Purpose**: CRM data store for `IndentOrder` operations.
- **Row Count**: 0
- **Primary Key**: `IOID`
- **Foreign Keys**: LedgerMaster

#### Columns:

- `IOID` (int, not null)
- `ClientID` (int, null)
- `CPid` (int, null)
- `IODate` (date, null)
- `POSubject` (nvarchar, null)
- `ShipAdd` (nvarchar, null)
- `BuyerOrderNO` (nvarchar, null)
- `BuyerOrderDate` (date, null)
- `TotalTax` (float, null)
- `Freight` (float, null)
- `RoundOff` (float, null)
- `PaymentTerms` (nvarchar, null)
- `DeliveryTerms` (nvarchar, null)
- `Transporter` (nvarchar, null)
- `ShipVia` (nvarchar, null)
- `DocketNo` (nvarchar, null)
- `QuotationID` (int, null)
- `GeneratedBy` (int, null)
- `ManagedBy` (int, null)
- `Remarks` (nvarchar, null)
- `InvoiceTypeID` (int, null)
- `InvoiceNo` (nvarchar, null)
- `BookNo` (int, null)
- `TradeDisc` (float, null)
- `PaymentDueDays` (int, null)
- `PaymentDueDate` (date, null)
- `DocketDate` (date, null)
- `BillAmount` (float, null)
- `InFavourOf` (nvarchar, null)
- `ShipStateID` (int, null)
- `EmailCC` (nvarchar, null)
- `TaxPaidPrint` (int, null)

### Table: `IndentVendorMap`

- **Purpose**: CRM data store for `IndentVendorMap` operations.
- **Row Count**: 0
- **Primary Key**: `IORfqID`
- **Foreign Keys**: None

#### Columns:

- `IORfqID` (int, not null)
- `ClientID` (int, null)
- `IODataID` (int, null)
- `IOID` (int, null)

### Table: `InvoiceTypeMaster`

- **Purpose**: CRM data store for `InvoiceTypeMaster` operations.
- **Row Count**: 15
- **Primary Key**: `InvoiceTypeID`
- **Foreign Keys**: None

#### Columns:

- `InvoiceTypeID` (int, not null)
- `InvoiceTypeName` (varchar, null)
- `Prefix` (varchar, null)
- `IsAccountable` (int, null)
- `EmailSub` (nvarchar, null)
- `EmailBody` (nvarchar, null)
- `InvoiceDisplayOrder` (int, null)
- `IsUnRegistered` (int, null)

### Table: `IOData`

- **Purpose**: CRM data store for `IOData` operations.
- **Row Count**: 0
- **Primary Key**: `IODataID`
- **Foreign Keys**: IndentOrder

#### Columns:

- `IODataID` (int, not null)
- `IOID` (int, null)
- `ProdID` (int, null)
- `Specs` (nvarchar, null)
- `SerialNo` (nvarchar, null)
- `Qty` (float, null)
- `StockQty` (int, null)
- `IndentQty` (int, null)
- `UnitID` (int, null)
- `Cost` (float, null)
- `DiscTypeID` (int, null)
- `Discount` (float, null)
- `Total` (float, null)
- `Tax` (int, null)
- `taxST` (int, null)
- `netTotal` (float, null)
- `Warranty` (nvarchar, null)
- `WrntyType` (nvarchar, null)
- `IsTaxPaid` (int, null)
- `ProductAlias` (nvarchar, null)
- `ModelNo` (nvarchar, null)
- `IsProcessed` (int, null)

### Table: `LDClauseMaster`

- **Purpose**: CRM data store for `LDClauseMaster` operations.
- **Row Count**: 1
- **Primary Key**: `LDClauseID`
- **Foreign Keys**: None

#### Columns:

- `LDClauseID` (int, not null)
- `LDClauseName` (nvarchar, null)
- `LDClausePercent` (float, null)
- `DaysApplicable` (int, null)
- `CreatedBy` (int, null)
- `UpdatedBy` (int, null)
- `EntryDate` (date, null)
- `UpdatedDate` (date, null)

### Table: `LeadActions`

- **Purpose**: CRM data store for `LeadActions` operations.
- **Row Count**: 0
- **Primary Key**: `LeadActionID`
- **Foreign Keys**: ActionMaster, Leads

#### Columns:

- `LeadActionID` (int, not null)
- `LeadID` (int, null)
- `ActionID` (int, null)
- `ActionDate` (date, null)
- `ActionRemarks` (nvarchar, null)
- `ActionStatus` (int, null)

### Table: `LeadCategory`

- **Purpose**: CRM data store for `LeadCategory` operations.
- **Row Count**: 52
- **Primary Key**: `LeadCatID`
- **Foreign Keys**: None

#### Columns:

- `LeadCatID` (int, not null)
- `LeadCatName` (nvarchar, null)
- `ProdCommCode` (nvarchar, null)

### Table: `LeadGenerationModeMaster`

- **Purpose**: CRM data store for `LeadGenerationModeMaster` operations.
- **Row Count**: 3
- **Primary Key**: `LGMID`
- **Foreign Keys**: None

#### Columns:

- `LGMID` (int, not null)
- `LGMName` (nvarchar, not null)

### Table: `LeadMaterial`

- **Purpose**: CRM data store for `LeadMaterial` operations.
- **Row Count**: 5
- **Primary Key**: `LeadMatID`
- **Foreign Keys**: Leads, ProductMaster

#### Columns:

- `LeadMatID` (int, not null)
- `LeadID` (int, null)
- `ProdID` (int, null)
- `Specs` (nvarchar, null)
- `Qty` (int, null)
- `Cost` (float, null)
- `Total` (float, null)

### Table: `Leads`

- **Purpose**: CRM data store for `Leads` operations.
- **Row Count**: 21
- **Primary Key**: `LeadID`
- **Foreign Keys**: LeadGenerationModeMaster, LedgerMaster, Users

#### Columns:

- `LeadID` (int, not null)
- `LeadCode` (nvarchar, null)
- `GeneratedByID` (int, null)
- `ManagedByID` (int, null)
- `CreationDate` (date, null)
- `LeadCatID` (int, null)
- `ClientID` (int, null)
- `CPID` (int, null)
- `ExpCloseDate` (date, null)
- `LGMID` (int, null)
- `LGModeDetails` (nvarchar, null)
- `ExpBudget` (float, null)
- `ValidFrom` (date, null)
- `ValidTo` (date, null)
- `LeadOpen` (int, null)
- `Remarks` (nvarchar, null)

### Table: `LeadStatus`

- **Purpose**: CRM data store for `LeadStatus` operations.
- **Row Count**: 3
- **Primary Key**: `StatusID`
- **Foreign Keys**: None

#### Columns:

- `StatusID` (int, not null)
- `StatusName` (nvarchar, null)

### Table: `LedgerGroupMaster`

- **Purpose**: CRM data store for `LedgerGroupMaster` operations.
- **Row Count**: 101
- **Primary Key**: `LedgerGroupID`
- **Foreign Keys**: LedgerGroupNature

#### Columns:

- `LedgerGroupID` (int, not null)
- `LedgerGroupName` (nvarchar, null)
- `PrimaryGroupID` (int, null)
- `GroupNatureID` (int, null)
- `GroupCreatedBy` (int, null)
- `DisplayOrder` (int, null)
- `IsTradingAc` (bit, null)
- `IsProfitLossAc` (bit, null)

### Table: `LedgerGroupNature`

- **Purpose**: CRM data store for `LedgerGroupNature` operations.
- **Row Count**: 5
- **Primary Key**: `GNID`
- **Foreign Keys**: None

#### Columns:

- `GNID` (int, not null)
- `GroupNatureName` (nvarchar, null)
- `DisplayOrder` (int, null)

### Table: `LedgerMaster`

- **Purpose**: CRM data store for `LedgerMaster` operations.
- **Row Count**: 3312
- **Primary Key**: `ClientID`
- **Foreign Keys**: LedgerMaster

#### Columns:

- `ClientID` (int, not null)
- `ClientPrefixID` (int, null)
- `ClientName` (nvarchar, null)
- `ClientAddress` (nvarchar, null)
- `ClientCity` (int, null)
- `ClientPinCode` (nvarchar, null)
- `ClientState` (int, null)
- `ClientCountry` (int, null)
- `ClientDOB` (date, null)
- `ClientDOM` (date, null)
- `ClientPhone1` (nvarchar, null)
- `ClientPhone2` (nvarchar, null)
- `ClientFax` (nvarchar, null)
- `ClientEmail` (nvarchar, null)
- `ClientWeb` (nvarchar, null)
- `ClientType` (int, null)
- `ClientTIN` (nvarchar, null)
- `GSTIN` (nvarchar, null)
- `ClientPAN` (nvarchar, null)
- `ClientSTNo` (nvarchar, null)
- `ClientBankID` (int, null)
- `ClientIFSCCode` (nvarchar, null)
- `ClientAccNo` (nvarchar, null)
- `ClientAccType` (int, null)
- `ClientAccName` (nvarchar, null)
- `IsVendor` (int, null)
- `ClientGroupID` (int, null)
- `LedgerCode` (nvarchar, null)
- `OpBal` (float, null)
- `DRCR` (nvarchar, null)
- `IsCash` (int, null)
- `IsBank` (int, null)
- `IsTaxType` (int, null)
- `IsFeeType` (int, null)
- `BranchName` (nvarchar, null)
- `MICRCode` (nvarchar, null)
- `ClientRemarks` (nvarchar, null)
- `IsDeductionType` (bit, null)
- `DeductionPercent` (float, null)
- `EmpCode` (nvarchar, null)
- `BiometricCode` (nvarchar, null)
- `FName` (nvarchar, null)
- `MName` (nvarchar, null)
- `SpouseName` (nvarchar, null)
- `Gender` (int, null)
- `MaritalStatusID` (int, null)
- `ReligionID` (int, null)
- `CasteID` (int, null)
- `QualificationID` (int, null)
- `DeptID` (int, null)
- `DesgID` (int, null)
- `EmpTypeID` (int, null)
- `AdharNo` (nvarchar, null)
- `DOJ` (date, null)
- `DOI` (date, null)
- `BasicPay` (float, null)
- `EmpPFNo` (nvarchar, null)
- `EmpStatusID` (int, null)
- `PhotoPath` (nvarchar, null)
- `IsEmpType` (int, null)
- `LedgerCreatedBy` (int, null)
- `LedgerModifiedBy` (int, null)
- `EntryDate` (date, null)
- `IsStock` (int, null)
- `ManagedBy` (int, null)

### Table: `LedgerPayment`

- **Purpose**: CRM data store for `LedgerPayment` operations.
- **Row Count**: 8377
- **Primary Key**: `POPID`
- **Foreign Keys**: None

#### Columns:

- `POPID` (int, not null)
- `POID` (int, null)
- `SOID` (int, null)
- `PayAmount` (float, null)
- `PaymentDate` (date, null)
- `LTDID` (int, null)
- `LTID` (int, null)
- `IsCommit` (int, null)
- `DeductValue` (float, null)
- `DeductPer` (float, null)

### Table: `LedgerTrans`

- **Purpose**: CRM data store for `LedgerTrans` operations.
- **Row Count**: 27666
- **Primary Key**: `LTID`
- **Foreign Keys**: None

#### Columns:

- `LTID` (bigint, not null)
- `VR_NO` (nvarchar, null)
- `VR_DT` (datetime, null)
- `TranNo` (nvarchar, null)
- `TransDesc` (nvarchar, null)
- `TransAmount` (float, null)
- `Doc_Code` (nvarchar, null)
- `BankID` (int, null)
- `UserID` (int, null)
- `EntryDate` (datetime, null)
- `ChqNoTrans` (nvarchar, null)
- `ChqNoTransDate` (date, null)
- `ValidityDate` (date, null)
- `ReceivableDate` (date, null)
- `IsTransComplete` (int, null)
- `PaymentModeID` (int, null)
- `TOID` (int, null)
- `SOID` (int, null)
- `POID` (int, null)
- `IsTransVerify` (int, null)
- `TransVerifiedBy` (int, null)
- `MonthID` (int, null)
- `YearID` (int, null)
- `TransRemarks` (varchar, null)

### Table: `LedgerTransData`

- **Purpose**: CRM data store for `LedgerTransData` operations.
- **Row Count**: 91994
- **Primary Key**: `LTDID`
- **Foreign Keys**: None

#### Columns:

- `LTDID` (bigint, not null)
- `LTID` (bigint, null)
- `LedgerID` (int, null)
- `Description` (nvarchar, null)
- `AMOUNT` (float, null)
- `DRCR` (nvarchar, null)
- `ChqNo` (nvarchar, null)
- `ChqNoDate` (date, null)
- `InvoiceNos` (nvarchar, null)
- `LedgerTransTypeID` (int, null)

### Table: `LedgerTransType`

- **Purpose**: CRM data store for `LedgerTransType` operations.
- **Row Count**: 4
- **Primary Key**: `LedgerTransTypeID`
- **Foreign Keys**: None

#### Columns:

- `LedgerTransTypeID` (int, not null)
- `LedgerTransTypeName` (nvarchar, null)
- `DisplayOrder` (int, null)

### Table: `LetterCustom`

- **Purpose**: CRM data store for `LetterCustom` operations.
- **Row Count**: 1054
- **Primary Key**: `LetterID`
- **Foreign Keys**: LetterTypeMaster

#### Columns:

- `LetterID` (int, not null)
- `LetterTypeID` (int, null)
- `LettetTypeNo` (int, null)
- `LetterDate` (datetime, null)
- `LetterRefNo` (nvarchar, null)
- `LetterLedgerID` (int, null)
- `LedgerPrintName` (nvarchar, null)
- `LedgerPrintAddress` (nvarchar, null)
- `LetterSubject` (nvarchar, null)
- `LetterBody` (nvarchar, null)
- `LetterSignature` (nvarchar, null)
- `LetterFiePath` (nvarchar, null)
- `EmailTo` (nvarchar, null)
- `UserID` (int, null)
- `EntryDate` (datetime, null)
- `Modifyby` (int, null)
- `ModifyDate` (datetime, null)
- `IsBankDetailsRequired` (int, null)

### Table: `LetterTypeMaster`

- **Purpose**: CRM data store for `LetterTypeMaster` operations.
- **Row Count**: 43
- **Primary Key**: `LetterTypeID`
- **Foreign Keys**: None

#### Columns:

- `LetterTypeID` (int, not null)
- `LetterTypeName` (nvarchar, null)
- `LetterTypePrefix` (nvarchar, null)
- `LetterDisplayOrder` (int, null)
- `LetterLedgerID` (int, null)
- `LedgerPrintName` (nvarchar, null)
- `LedgerPrintAddress` (nvarchar, null)
- `TemplateSubject` (nvarchar, null)
- `TemplateBody` (nvarchar, null)
- `TemplateSignature` (nvarchar, null)
- `UserID` (int, null)
- `EntryDate` (datetime, null)
- `Modifyby` (int, null)
- `ModifyDate` (datetime, null)

### Table: `ManufMaster`

- **Purpose**: CRM data store for `ManufMaster` operations.
- **Row Count**: 2
- **Primary Key**: `ManfID`
- **Foreign Keys**: None

#### Columns:

- `ManfID` (int, not null)
- `ManfName` (nvarchar, null)

### Table: `MaritalStatusMaster`

- **Purpose**: CRM data store for `MaritalStatusMaster` operations.
- **Row Count**: 3
- **Primary Key**: `MaritalStatusID`
- **Foreign Keys**: None

#### Columns:

- `MaritalStatusID` (int, not null)
- `MaritalStatusName` (nvarchar, null)
- `DisplayOrder` (int, null)
- `IsDefault` (int, null)
- `UserID` (int, null)

### Table: `masterTax`

- **Purpose**: CRM data store for `masterTax` operations.
- **Row Count**: 35
- **Primary Key**: `taxID`
- **Foreign Keys**: None

#### Columns:

- `taxID` (int, not null)
- `taxNAme` (nvarchar, null)
- `taxPercent` (nvarchar, null)
- `createdBy` (nvarchar, null)
- `Type` (int, null)
- `TaxInclude` (int, null)
- `TaxDisplayOrder` (int, null)
- `LedgerCode` (nvarchar, null)
- `SaleLedgerCode` (nvarchar, null)
- `PurchaseLedgerCode` (nvarchar, null)
- `SaleReturnLedgerCode` (nvarchar, null)
- `PurchaseReturnledgerCode` (nvarchar, null)
- `MajorTaxID` (int, null)
- `TaxApplicableFrom` (date, null)
- `TaxApplicableTo` (date, null)
- `StateTaxType` (int, null)
- `IsGST` (bit, null)

### Table: `MonthMaster`

- **Purpose**: CRM data store for `MonthMaster` operations.
- **Row Count**: 12
- **Primary Key**: `MonthID`
- **Foreign Keys**: None

#### Columns:

- `MonthID` (int, not null)
- `MonthName` (nvarchar, null)
- `DisplayOrder` (int, null)

### Table: `OTP`

- **Purpose**: CRM data store for `OTP` operations.
- **Row Count**: 0
- **Primary Key**: `OTPID`
- **Foreign Keys**: None

#### Columns:

- `OTPID` (int, not null)
- `OTP` (varchar, null)
- `MobileNo` (varchar, null)

### Table: `PaymentModes`

- **Purpose**: CRM data store for `PaymentModes` operations.
- **Row Count**: 5
- **Primary Key**: `PMID`
- **Foreign Keys**: None

#### Columns:

- `PMID` (int, not null)
- `PMName` (nvarchar, null)

### Table: `POChallanMap`

- **Purpose**: CRM data store for `POChallanMap` operations.
- **Row Count**: 494
- **Primary Key**: `PCMapID`
- **Foreign Keys**: None

#### Columns:

- `PCMapID` (int, not null)
- `SOID` (int, null)
- `POINDataID` (int, null)
- `MapDate` (date, null)

### Table: `POData`

- **Purpose**: CRM data store for `POData` operations.
- **Row Count**: 8193
- **Primary Key**: `PODataID`
- **Foreign Keys**: PurchaseOrder

#### Columns:

- `PODataID` (int, not null)
- `POID` (int, null)
- `ProdID` (int, null)
- `Specs` (nvarchar, null)
- `SerialNo` (nvarchar, null)
- `Qty` (float, null)
- `UnitID` (int, null)
- `Cost` (float, null)
- `DiscTypeID` (int, null)
- `Discount` (float, null)
- `Total` (float, null)
- `Tax` (int, null)
- `taxST` (int, null)
- `netTotal` (float, null)
- `Warranty` (nvarchar, null)
- `WrntyType` (nvarchar, null)
- `IsTaxPaid` (int, null)
- `ProductAlias` (nvarchar, null)
- `ModelNo` (nvarchar, null)
- `IsProcessed` (int, null)
- `IsPODataVerify` (int, null)
- `ReturnPODataID` (int, null)
- `IsStockManage` (bit, null)
- `IsFromPO` (int, null)
- `Tax1ID` (int, null)
- `Tax1TaxableAmount` (float, null)
- `Tax1Percentage` (float, null)
- `Tax2ID` (int, null)
- `Tax2TaxableAmount` (float, null)
- `Tax2Percentage` (float, null)
- `Tax3ID` (int, null)
- `Tax3TaxableAmount` (float, null)
- `Tax3Percentage` (float, null)

### Table: `PODataSerialNo`

- **Purpose**: CRM data store for `PODataSerialNo` operations.
- **Row Count**: 16782
- **Primary Key**: `PODataSrID`
- **Foreign Keys**: None

#### Columns:

- `PODataSrID` (int, not null)
- `PODataID` (int, null)
- `DataSerialNo` (nvarchar, null)
- `IsSold` (int, null)
- `SODataID` (int, null)
- `UserID` (int, null)
- `SoldBy` (int, null)
- `EntryDate` (datetime, null)
- `SoldDate` (datetime, null)
- `IsDeleted` (int, null)

### Table: `POINData`

- **Purpose**: CRM data store for `POINData` operations.
- **Row Count**: 537
- **Primary Key**: `POINDataID`
- **Foreign Keys**: PurchaseOrderIN, WarrantyPeriodMaster

#### Columns:

- `POINDataID` (int, not null)
- `POINID` (int, null)
- `ProdID` (int, null)
- `Specs` (nvarchar, null)
- `SerialNo` (nvarchar, null)
- `Qty` (float, null)
- `UnitID` (int, null)
- `Cost` (float, null)
- `DiscTypeID` (int, null)
- `Discount` (float, null)
- `Total` (float, null)
- `Tax` (int, null)
- `taxST` (int, null)
- `netTotal` (float, null)
- `WPID` (int, null)
- `Warranty` (nvarchar, null)
- `WrntyType` (int, null)
- `IsTaxPaid` (int, null)
- `ProductAlias` (nvarchar, null)
- `ModelNo` (nvarchar, null)
- `IsProcessed` (int, null)

### Table: `POPurchaseMap`

- **Purpose**: CRM data store for `POPurchaseMap` operations.
- **Row Count**: 15
- **Primary Key**: `PPMapID`
- **Foreign Keys**: None

#### Columns:

- `PPMapID` (int, not null)
- `POID` (int, null)
- `POINDataID` (int, null)
- `MapDate` (date, null)

### Table: `PrintMaster`

- **Purpose**: CRM data store for `PrintMaster` operations.
- **Row Count**: 4
- **Primary Key**: `PrintID`
- **Foreign Keys**: None

#### Columns:

- `PrintID` (int, not null)
- `PrintName` (nvarchar, null)

### Table: `ProductMaster`

- **Purpose**: CRM data store for `ProductMaster` operations.
- **Row Count**: 1576
- **Primary Key**: `ProductID`
- **Foreign Keys**: LeadCategory, ProductMaster

#### Columns:

- `ProductID` (int, not null)
- `ProductName` (nvarchar, null)
- `ModelNo` (nvarchar, null)
- `PartNo` (nvarchar, null)
- `CommCode` (nvarchar, null)
- `Specs` (nvarchar, null)
- `ProductCategoryID` (int, null)
- `OpStock` (int, null)
- `UnitID` (int, null)
- `Cost` (float, null)
- `IsStockable` (bit, null)
- `GSTTaxID` (int, null)
- `ProductTypeID` (int, null)
- `HSN_SCA` (nvarchar, null)
- `BatchNo` (nvarchar, null)
- `Brand` (nvarchar, null)
- `PopularCode` (nvarchar, null)
- `MRP` (float, null)
- `PhotoPath` (nvarchar, null)
- `SubCatID` (int, null)
- `ArticleNo` (varchar, null)
- `Gender` (varchar, null)
- `SourceCode` (varchar, null)
- `Weight` (varchar, null)
- `Dimension` (varchar, null)
- `Size` (varchar, null)
- `UpperMaterial` (varchar, null)
- `InternalMaterial` (varchar, null)
- `Pattern` (varchar, null)
- `SoleMaterial` (varchar, null)
- `Fastening` (varchar, null)
- `ToeShape` (varchar, null)
- `Colour` (varchar, null)

### Table: `ProductPricingFactor`

- **Purpose**: CRM data store for `ProductPricingFactor` operations.
- **Row Count**: 0
- **Primary Key**: `None`
- **Foreign Keys**: None

#### Columns:

- `PPFactorID` (int, null)
- `PPFactorName` (varchar, null)
- `FactorPercentage` (float, null)
- `UserID` (int, null)
- `EntryDate` (int, null)

### Table: `ProductTag`

- **Purpose**: CRM data store for `ProductTag` operations.
- **Row Count**: 0
- **Primary Key**: `ProductTagID`
- **Foreign Keys**: ProductMaster

#### Columns:

- `ProductTagID` (int, not null)
- `ProductTagCode` (nvarchar, not null)
- `ProductID` (int, null)
- `TagTotalAmount` (float, null)
- `IsSold` (int, null)
- `SoldBy` (int, null)
- `SoldDate` (datetime, null)
- `UserID` (int, null)
- `EntryDate` (datetime, null)

### Table: `ProductTagData`

- **Purpose**: CRM data store for `ProductTagData` operations.
- **Row Count**: 0
- **Primary Key**: `ProductTagDataID`
- **Foreign Keys**: ProductMaster, ProductTag, UnitMaster

#### Columns:

- `ProductTagDataID` (int, not null)
- `ProductTagID` (int, null)
- `TagProductID` (int, null)
- `TagSpecs` (nvarchar, null)
- `TagSerialNo` (nvarchar, null)
- `TagGrossQty` (float, null)
- `TagNetQty` (float, null)
- `TagPureQty` (float, null)
- `TagUnitID` (int, null)
- `TagUnitRate` (float, null)

### Table: `ProductTaxMap`

- **Purpose**: CRM data store for `ProductTaxMap` operations.
- **Row Count**: 3722
- **Primary Key**: `ProductID`
- **Foreign Keys**: None

#### Columns:

- `ProductID` (int, not null)
- `TaxStateInID` (int, null)
- `TaxStateOutID` (int, null)
- `TaxSTStateInID` (int, null)
- `TaxSTStateOutID` (int, null)

### Table: `ProductTypeMaster`

- **Purpose**: CRM data store for `ProductTypeMaster` operations.
- **Row Count**: 2
- **Primary Key**: `ProductTypeID`
- **Foreign Keys**: None

#### Columns:

- `ProductTypeID` (int, not null)
- `ProductTypeName` (nvarchar, null)
- `ProductTypeDisplayOrder` (int, null)

### Table: `PurchaseOrder`

- **Purpose**: CRM data store for `PurchaseOrder` operations.
- **Row Count**: 5221
- **Primary Key**: `POID`
- **Foreign Keys**: InvoiceTypeMaster, LedgerMaster

#### Columns:

- `POID` (int, not null)
- `ClientID` (int, null)
- `CPid` (int, null)
- `PODate` (date, null)
- `SaleSubject` (nvarchar, null)
- `ShipAdd` (nvarchar, null)
- `BuyerOrderNO` (nvarchar, null)
- `BuyerOrderDate` (date, null)
- `TotalTax` (float, null)
- `Freight` (float, null)
- `RoundOff` (float, null)
- `PaymentTerms` (nvarchar, null)
- `DeliveryTerms` (nvarchar, null)
- `Transporter` (nvarchar, null)
- `ShipVia` (nvarchar, null)
- `DocketNo` (nvarchar, null)
- `QuotationID` (int, null)
- `GeneratedBy` (int, null)
- `ManagedBy` (int, null)
- `Remarks` (nvarchar, null)
- `InvoiceTypeID` (int, null)
- `ChallanNo` (nvarchar, null)
- `InvoiceNo` (nvarchar, null)
- `BookNo` (int, null)
- `TradeDisc` (float, null)
- `PaymentDueDays` (int, null)
- `PaymentDueDate` (date, null)
- `DocketDate` (date, null)
- `BillAmount` (float, null)
- `InFavourOf` (nvarchar, null)
- `ShipStateID` (int, null)
- `EmailCC` (nvarchar, null)
- `TaxPaidPrint` (int, null)
- `IsChallanProcessed` (int, null)
- `VerificationComment` (nvarchar, null)
- `IsPOVerify` (int, null)
- `IsPaymentReceived` (int, null)
- `VerifiedBy` (int, null)
- `Form38No` (nvarchar, null)
- `Form38NoDate` (date, null)
- `CFormNo` (nvarchar, null)
- `ReturnPOID` (int, null)
- `IsPaid` (int, null)
- `PurchaseTotal` (float, null)
- `IsDualTaxPurchase` (int, null)
- `MaterialReceiveDate` (date, null)
- `IsFromPO` (int, null)
- `InState` (int, null)
- `VehicalNo` (nvarchar, null)
- `ReverseCharge` (float, null)
- `FreightWoTax` (float, null)
- `FreightGSTID` (int, null)
- `FreightIGSTID` (int, null)
- `FreightIGSTPer` (float, null)
- `FreightCGSTID` (int, null)
- `FreightCGSTPer` (float, null)
- `FreightSGSTID` (int, null)
- `FreightSGSTPer` (float, null)
- `TransporterID` (int, null)
- `GRNO` (nvarchar, null)
- `GRDate` (date, null)
- `CaseNo` (nvarchar, null)
- `ComingDate` (date, null)
- `OpeningDate` (date, null)
- `Weight` (float, null)
- `ItemDetails` (nvarchar, null)
- `AdditionalTax` (float, null)
- `IsPending` (int, null)
- `IsEsigned` (int, null)
- `AckNo` (varchar, null)
- `AckDate` (datetime, null)
- `IRN` (varchar, null)

### Table: `PurchaseOrderIN`

- **Purpose**: CRM data store for `PurchaseOrderIN` operations.
- **Row Count**: 352
- **Primary Key**: `POINID`
- **Foreign Keys**: CompanyMaster, LedgerMaster, QuotOrder, TaskOrder

#### Columns:

- `POINID` (int, not null)
- `ClientID` (int, null)
- `CPid` (int, null)
- `POEDate` (date, null)
- `POSubject` (nvarchar, null)
- `ShipAdd` (nvarchar, null)
- `TotalTax` (float, null)
- `Freight` (float, null)
- `RoundOff` (float, null)
- `PaymentTerms` (nvarchar, null)
- `DeliveryTerms` (nvarchar, null)
- `LateDeliveryTerms` (int, null)
- `FrieghtTerms` (nvarchar, null)
- `Installation` (nvarchar, null)
- `ShipVia` (nvarchar, null)
- `GeneratedBy` (int, null)
- `ManagedBy` (int, null)
- `Remarks` (nvarchar, null)
- `PONo` (nvarchar, null)
- `TradeDisc` (float, null)
- `POValidityDays` (int, null)
- `POValidityDate` (date, null)
- `BillAmount` (float, null)
- `InFavourOf` (nvarchar, null)
- `ShipStateID` (int, null)
- `EmailCC` (nvarchar, null)
- `TaxPaidPrint` (int, null)
- `PrintAddress` (nvarchar, null)
- `DeliveryAddress` (nvarchar, null)
- `ExtraTerms` (nvarchar, null)
- `TaxAnalysisRequired` (int, null)
- `TotalRequired` (int, null)
- `CompanyID` (int, null)
- `POInOut` (int, null)
- `IsProcessed` (int, null)
- `QOID` (int, null)
- `TOID` (int, null)
- `TenderPBG` (float, null)
- `TenderSecurity` (float, null)

### Table: `QOData`

- **Purpose**: CRM data store for `QOData` operations.
- **Row Count**: 3368
- **Primary Key**: `QODataID`
- **Foreign Keys**: QuotOrder, WarrantyPeriodMaster

#### Columns:

- `QODataID` (int, not null)
- `QOID` (int, null)
- `ProdID` (int, null)
- `Specs` (nvarchar, null)
- `SerialNo` (nvarchar, null)
- `Qty` (float, null)
- `UnitID` (int, null)
- `Cost` (float, null)
- `DiscTypeID` (int, null)
- `Discount` (float, null)
- `Total` (float, null)
- `Tax` (int, null)
- `taxST` (int, null)
- `netTotal` (float, null)
- `WPID` (int, null)
- `Warranty` (nvarchar, null)
- `WrntyType` (int, null)
- `IsTaxPaid` (int, null)
- `ProductAlias` (nvarchar, null)
- `ModelNo` (nvarchar, null)
- `IsProcessed` (int, null)

### Table: `Qualifications`

- **Purpose**: CRM data store for `Qualifications` operations.
- **Row Count**: 10
- **Primary Key**: `QualID`
- **Foreign Keys**: None

#### Columns:

- `QualID` (int, not null)
- `QualName` (nvarchar, null)
- `CreatedBy` (int, null)
- `IsDefault` (int, null)

### Table: `QuotationData`

- **Purpose**: CRM data store for `QuotationData` operations.
- **Row Count**: 0
- **Primary Key**: `QuotationDataID`
- **Foreign Keys**: None

#### Columns:

- `QuotationDataID` (int, not null)
- `QuatationID` (int, null)
- `ProdID` (int, null)
- `Specs` (nvarchar, null)
- `Qty` (int, null)
- `Cost` (float, null)
- `Total` (float, null)
- `Tax` (int, null)
- `taxST` (int, null)
- `netTotal` (float, null)
- `Warranty` (nvarchar, null)
- `WrntyType` (nvarchar, null)
- `IsTaxPaid` (int, null)
- `ProductAlias` (nvarchar, null)
- `ModelNo` (nvarchar, null)

### Table: `QuotationDataIN`

- **Purpose**: CRM data store for `QuotationDataIN` operations.
- **Row Count**: 0
- **Primary Key**: `None`
- **Foreign Keys**: None

#### Columns:

- `quotID` (int, not null)
- `QTDataID` (int, null)
- `ProductName` (nvarchar, null)
- `Specs` (nvarchar, null)
- `Qty` (int, null)
- `Cost` (float, null)
- `Total` (float, null)
- `Tax` (nvarchar, null)
- `taxST` (nvarchar, null)
- `netTotal` (float, null)
- `Warranty` (nvarchar, null)
- `WrntyType` (nvarchar, null)
- `generatedBy` (nvarchar, null)
- `quotationID` (int, null)

### Table: `QuotationIN`

- **Purpose**: CRM data store for `QuotationIN` operations.
- **Row Count**: 0
- **Primary Key**: `quotationID`
- **Foreign Keys**: None

#### Columns:

- `quotationID` (int, not null)
- `VendorID` (int, null)
- `CPid` (int, null)
- `qtDate` (date, null)
- `TnC1` (nvarchar, null)
- `TnC2` (nvarchar, null)
- `TnC3` (nvarchar, null)
- `TnC4` (nvarchar, null)
- `TnC5` (nvarchar, null)
- `TnC6` (nvarchar, null)
- `TnC7` (nvarchar, null)
- `TnC8` (nvarchar, null)
- `TnC9` (nvarchar, null)
- `TnC10` (nvarchar, null)
- `QuotCode` (nvarchar, null)
- `IndentID` (nvarchar, null)
- `EnteredBy` (nvarchar, null)

### Table: `QuotationOUT`

- **Purpose**: CRM data store for `QuotationOUT` operations.
- **Row Count**: 20
- **Primary Key**: `quotationID`
- **Foreign Keys**: None

#### Columns:

- `quotationID` (int, not null)
- `ClientID` (int, null)
- `CPid` (int, null)
- `qtDate` (date, null)
- `TnC1` (nvarchar, null)
- `TnC2` (nvarchar, null)
- `TnC3` (nvarchar, null)
- `TnC4` (nvarchar, null)
- `TnC5` (nvarchar, null)
- `TnC6` (nvarchar, null)
- `TnC7` (nvarchar, null)
- `TnC8` (nvarchar, null)
- `TnC9` (nvarchar, null)
- `TnC10` (nvarchar, null)
- `QuotCode` (nvarchar, null)
- `LeadID` (int, null)
- `GeneratedBy` (int, null)
- `ManagedBy` (int, null)
- `Remarks` (nvarchar, null)
- `QuotSubject` (nvarchar, null)
- `InFavourOf` (nvarchar, null)

### Table: `QuotOrder`

- **Purpose**: CRM data store for `QuotOrder` operations.
- **Row Count**: 1295
- **Primary Key**: `QOID`
- **Foreign Keys**: LedgerMaster

#### Columns:

- `QOID` (int, not null)
- `ClientID` (int, null)
- `CPid` (int, null)
- `QODate` (date, null)
- `QuotSubject` (nvarchar, null)
- `ShipAdd` (nvarchar, null)
- `TotalTax` (float, null)
- `Freight` (float, null)
- `RoundOff` (float, null)
- `PaymentTerms` (nvarchar, null)
- `DeliveryTerms` (nvarchar, null)
- `FrieghtTerms` (nvarchar, null)
- `Installation` (nvarchar, null)
- `ShipVia` (nvarchar, null)
- `GeneratedBy` (int, null)
- `ManagedBy` (int, null)
- `Remarks` (nvarchar, null)
- `QuotationNo` (nvarchar, null)
- `TradeDisc` (float, null)
- `QuotValidityDays` (int, null)
- `QuotValidityDate` (date, null)
- `BillAmount` (float, null)
- `InFavourOf` (nvarchar, null)
- `ShipStateID` (int, null)
- `EmailCC` (nvarchar, null)
- `TaxPaidPrint` (int, null)
- `PrintAddress` (nvarchar, null)
- `ExtraTerms` (nvarchar, null)
- `TaxAnalysisRequired` (int, null)
- `TotalRequired` (int, null)
- `CompanyID` (int, null)
- `IsQuotationProcessed` (int, null)
- `AliasDiscountName` (varchar, null)
- `QuotName` (varchar, null)

### Table: `RackMaster`

- **Purpose**: CRM data store for `RackMaster` operations.
- **Row Count**: 1
- **Primary Key**: `RackID`
- **Foreign Keys**: None

#### Columns:

- `RackID` (int, not null)
- `RackName` (nvarchar, null)
- `RackRemarks` (nvarchar, null)
- `CreationDate` (date, null)
- `UserID` (int, null)

### Table: `RecurringInvoiceLog`

- **Purpose**: CRM data store for `RecurringInvoiceLog` operations.
- **Row Count**: 0
- **Primary Key**: `LogID`
- **Foreign Keys**: None

#### Columns:

- `LogID` (int, not null)
- `OriginalSOID` (int, not null)
- `GeneratedSOID` (int, null)
- `GeneratedDate` (datetime, null)
- `Status` (varchar, null)
- `ErrorMessage` (nvarchar, null)
- `GenInvoiceDate` (datetime, null)

### Table: `Religion`

- **Purpose**: CRM data store for `Religion` operations.
- **Row Count**: 1
- **Primary Key**: `RelID`
- **Foreign Keys**: None

#### Columns:

- `RelID` (int, not null)
- `RelName` (varchar, null)
- `IsDefault` (int, null)

### Table: `rptClientMaster`

- **Purpose**: CRM data store for `rptClientMaster` operations.
- **Row Count**: 3312
- **Primary Key**: `ClientID`
- **Foreign Keys**: None

#### Columns:

- `ClientID` (int, not null)
- `ClientName` (varchar, null)
- `MobileNo` (varchar, null)
- `Address` (varchar, null)
- `Remarks` (varchar, null)

### Table: `rptDocumentSearch`

- **Purpose**: CRM data store for `rptDocumentSearch` operations.
- **Row Count**: 0
- **Primary Key**: `None`
- **Foreign Keys**: None

#### Columns:

- `FileNo` (nvarchar, null)
- `FileDate` (date, null)
- `FileSubject` (nvarchar, null)
- `FileContents` (nvarchar, null)
- `FilePath` (nvarchar, null)
- `docType` (nvarchar, null)

### Table: `rptProductBarCodes`

- **Purpose**: CRM data store for `rptProductBarCodes` operations.
- **Row Count**: 10
- **Primary Key**: `BarID`
- **Foreign Keys**: None

#### Columns:

- `BarID` (int, not null)
- `BarCode` (varchar, not null)
- `BarCodeName` (varchar, null)
- `ArticalNo` (varchar, null)
- `MRP` (varchar, null)
- `Color` (varchar, null)
- `Size` (varchar, null)
- `PhotoPath` (varchar, null)
- `ProductName` (varchar, null)
- `ManufactingDate` (varchar, null)

### Table: `rptProductTag`

- **Purpose**: CRM data store for `rptProductTag` operations.
- **Row Count**: 0
- **Primary Key**: `BarID`
- **Foreign Keys**: None

#### Columns:

- `BarID` (int, not null)
- `BarCode` (varchar, null)
- `BarCodeName` (varchar, null)
- `ArticalNo` (varchar, null)
- `MRP` (varchar, null)
- `Color` (varchar, null)
- `Size` (varchar, null)

### Table: `rptProformaInvoice`

- **Purpose**: CRM data store for `rptProformaInvoice` operations.
- **Row Count**: 1
- **Primary Key**: `None`
- **Foreign Keys**: None

#### Columns:

- `proformaID` (int, null)
- `ClientID` (int, null)
- `date` (date, null)
- `QuotationID` (int, null)
- `PInumber` (nvarchar, null)

### Table: `rptQuotation`

- **Purpose**: CRM data store for `rptQuotation` operations.
- **Row Count**: 0
- **Primary Key**: `None`
- **Foreign Keys**: None

#### Columns:

- `quotationID` (int, not null)
- `ClientID` (int, null)
- `CPid` (int, null)
- `qtDate` (date, null)
- `TnC1` (nvarchar, null)
- `TnC2` (nvarchar, null)
- `TnC3` (nvarchar, null)
- `TnC4` (nvarchar, null)
- `TnC5` (nvarchar, null)
- `TnC6` (nvarchar, null)
- `TnC7` (nvarchar, null)
- `TnC8` (nvarchar, null)
- `TnC9` (nvarchar, null)
- `TnC10` (nvarchar, null)
- `QuotCode` (nvarchar, null)
- `LeadID` (int, null)
- `GeneratedBy` (nvarchar, null)

### Table: `rptQuotationDATA`

- **Purpose**: CRM data store for `rptQuotationDATA` operations.
- **Row Count**: 0
- **Primary Key**: `None`
- **Foreign Keys**: None

#### Columns:

- `quotID` (int, null)
- `QTDataID` (int, null)
- `ProductName` (nvarchar, null)
- `Specs` (nvarchar, null)
- `Qty` (int, null)
- `Cost` (float, null)
- `Total` (float, null)
- `Tax` (nvarchar, null)
- `taxST` (nvarchar, null)
- `netTotal` (float, null)
- `Warranty` (nvarchar, null)
- `WrntyType` (nvarchar, null)
- `generatedBy` (nvarchar, null)
- `quotationID` (int, null)

### Table: `SaleOrder`

- **Purpose**: CRM data store for `SaleOrder` operations.
- **Row Count**: 13078
- **Primary Key**: `SOID`
- **Foreign Keys**: InvoiceTypeMaster, LedgerMaster

#### Columns:

- `SOID` (int, not null)
- `ClientID` (int, null)
- `CPid` (int, null)
- `SODate` (date, null)
- `SaleSubject` (nvarchar, null)
- `ShipAdd` (nvarchar, null)
- `BuyerOrderNO` (nvarchar, null)
- `BuyerOrderDate` (date, null)
- `TotalTax` (float, null)
- `Freight` (float, null)
- `RoundOff` (float, null)
- `PaymentTerms` (nvarchar, null)
- `DeliveryTerms` (nvarchar, null)
- `Transporter` (nvarchar, null)
- `ShipVia` (nvarchar, null)
- `DocketNo` (nvarchar, null)
- `QuotationID` (int, null)
- `GeneratedBy` (int, null)
- `ManagedBy` (int, null)
- `Remarks` (nvarchar, null)
- `InvoiceTypeID` (int, null)
- `InvoiceNo` (nvarchar, null)
- `BookNo` (int, null)
- `TradeDisc` (float, null)
- `PaymentDueDays` (int, null)
- `PaymentDueDate` (date, null)
- `DocketDate` (date, null)
- `BillAmount` (float, null)
- `InFavourOf` (nvarchar, null)
- `ShipStateID` (int, null)
- `EmailCC` (nvarchar, null)
- `TaxPaidPrint` (int, null)
- `IsChallanProcessed` (int, null)
- `IsFromChallan` (int, null)
- `AnnexureRequired` (int, null)
- `PrintAddress` (nvarchar, null)
- `PrintID` (nvarchar, null)
- `TaxAnalysisRequired` (int, null)
- `SOIDNon` (int, null)
- `VerificationSaleComment` (nvarchar, null)
- `IsSOVerify` (int, null)
- `IsPaymentReceived` (int, null)
- `VerifiedBy` (int, null)
- `Form38No` (nvarchar, null)
- `Form38NoDate` (datetime, null)
- `CFormNo` (nvarchar, null)
- `InState` (int, null)
- `ReturnSOID` (int, null)
- `IsPaid` (int, null)
- `SaleTotal` (float, null)
- `IsFromPO` (int, null)
- `HideAmount` (int, null)
- `IsAmcChallan` (int, null)
- `VehicalNo` (nvarchar, null)
- `ReverseCharge` (float, null)
- `FreightWoTax` (float, null)
- `FreightGSTID` (int, null)
- `FreightIGSTID` (int, null)
- `FreightIGSTPer` (float, null)
- `FreightCGSTID` (int, null)
- `FreightCGSTPer` (float, null)
- `FreightSGSTID` (int, null)
- `FreightSGSTPer` (float, null)
- `AdditionalTax` (float, null)
- `IsPending` (int, null)
- `IRN` (varchar, null)
- `AckNo` (varchar, null)
- `AckDate` (datetime, null)
- `ShippGSTIN` (varchar, null)
- `ShippLegalName` (varchar, null)
- `ShippTradeName` (varchar, null)
- `ShippAddress2` (varchar, null)
- `ShippLocation` (varchar, null)
- `ShippPincode` (varchar, null)
- `TransGSTIN` (varchar, null)
- `TransMode` (int, null)
- `TransDistance` (varchar, null)
- `TransDocNo` (varchar, null)
- `TransDocDate` (datetime, null)
- `VehicalType` (varchar, null)
- `DispatcherName` (varchar, null)
- `DispatcherAddress` (varchar, null)
- `DispatcherAddress2` (varchar, null)
- `DispatcherLocation` (varchar, null)
- `DispatcherPincode` (varchar, null)
- `DispatcherStateID` (int, null)
- `EwbValidTill` (varchar, null)
- `IsEwayBilled` (int, null)
- `InvType` (int, null)
- `ShipStateIDA` (int, null)
- `RecurDays` (int, null)
- `RecurDate` (date, null)
- `Frequency` (int, null)
- `IsRecurring` (int, null)
- `RecurRepeat` (varchar, null)

### Table: `SaleOrderNon`

- **Purpose**: CRM data store for `SaleOrderNon` operations.
- **Row Count**: 105
- **Primary Key**: `SOIDNon`
- **Foreign Keys**: LedgerMaster

#### Columns:

- `SOIDNon` (int, not null)
- `ClientID` (int, null)
- `CPid` (int, null)
- `SODate` (date, null)
- `SaleSubject` (nvarchar, null)
- `ShipAdd` (nvarchar, null)
- `BuyerOrderNO` (nvarchar, null)
- `BuyerOrderDate` (date, null)
- `TotalTax` (float, null)
- `Freight` (float, null)
- `RoundOff` (float, null)
- `PaymentTerms` (nvarchar, null)
- `DeliveryTerms` (nvarchar, null)
- `Transporter` (nvarchar, null)
- `ShipVia` (nvarchar, null)
- `DocketNo` (nvarchar, null)
- `QuotationID` (int, null)
- `GeneratedBy` (int, null)
- `ManagedBy` (int, null)
- `Remarks` (nvarchar, null)
- `InvoiceTypeID` (int, null)
- `InvoiceNo` (nvarchar, null)
- `BookNo` (int, null)
- `TradeDisc` (float, null)
- `PaymentDueDays` (int, null)
- `PaymentDueDate` (date, null)
- `DocketDate` (date, null)
- `BillAmount` (float, null)
- `InFavourOf` (nvarchar, null)
- `ShipStateID` (int, null)
- `EmailCC` (nvarchar, null)
- `TaxPaidPrint` (int, null)
- `IsChallanProcessed` (int, null)
- `IsFromChallan` (int, null)
- `AnnexureRequired` (int, null)
- `PrintAddress` (nvarchar, null)
- `PrintID` (nvarchar, null)
- `TaxAnalysisRequired` (int, null)
- `SOID` (int, null)
- `VerificationSaleComment` (nvarchar, null)
- `IsSoVerify` (int, null)
- `IsPaymentReceived` (int, null)
- `VerifiedBy` (int, null)
- `Form38No` (nvarchar, null)
- `Form38NoDate` (date, null)
- `CFormNo` (nvarchar, null)
- `InState` (int, null)
- `ReturnSOID` (int, null)
- `IsPaid` (int, null)
- `SaleTotal` (float, null)
- `IsFromPO` (int, null)
- `HideAmount` (int, null)
- `IsAmcChallan` (int, null)
- `VehicalNo` (nvarchar, null)
- `ReverseCharge` (float, null)
- `FreightWoTax` (float, null)
- `FreightGSTID` (int, null)
- `FreightIGSTID` (int, null)
- `FreightIGSTPer` (float, null)
- `FreightCGSTID` (int, null)
- `FreightCGSTPer` (float, null)
- `FreightSGSTID` (int, null)
- `FreightSGSTPer` (float, null)

### Table: `SchoolList`

- **Purpose**: CRM data store for `SchoolList` operations.
- **Row Count**: 6958
- **Primary Key**: `None`
- **Foreign Keys**: None

#### Columns:

- `SrNo` (int, null)
- `State` (nvarchar, null)
- `School` (nvarchar, null)
- `Name` (nvarchar, null)
- `Designation` (nvarchar, null)
- `Address` (nvarchar, null)
- `Add2` (nvarchar, null)
- `City` (nvarchar, null)
- `PinCode` (nvarchar, null)
- `Tel` (nvarchar, null)
- `Fax` (nvarchar, null)
- `Email` (nvarchar, null)
- `Mobile` (nvarchar, null)
- `Remarks` (nvarchar, null)
- `EnteredBy` (nvarchar, null)
- `isClient` (nvarchar, null)

### Table: `SenderEmail`

- **Purpose**: CRM data store for `SenderEmail` operations.
- **Row Count**: 3
- **Primary Key**: `SenderEmailID`
- **Foreign Keys**: None

#### Columns:

- `SenderEmailID` (int, not null)
- `SenderEmailAddress` (nvarchar, null)
- `SenderEmailPassword` (nvarchar, null)
- `SmtpAddress` (nvarchar, null)
- `PortNo` (int, null)
- `EmailSignature1` (nvarchar, null)
- `EmailSignature2` (nvarchar, null)
- `EmailSignature3` (nvarchar, null)
- `EmailSignature4` (nvarchar, null)
- `EmailSignature5` (nvarchar, null)
- `TenantId` (varchar, null)
- `ClientId` (varchar, null)
- `ClientSecret` (varchar, null)

### Table: `SMSConfig`

- **Purpose**: CRM data store for `SMSConfig` operations.
- **Row Count**: 1
- **Primary Key**: `SMSConfigID`
- **Foreign Keys**: None

#### Columns:

- `SMSConfigID` (int, not null)
- `SMSURL` (nvarchar, null)
- `SMSPort` (nvarchar, null)
- `SMSUser` (nvarchar, null)
- `SMSPass` (nvarchar, null)
- `Sender` (nvarchar, null)

### Table: `SOData`

- **Purpose**: CRM data store for `SOData` operations.
- **Row Count**: 20029
- **Primary Key**: `SODataID`
- **Foreign Keys**: SaleOrder

#### Columns:

- `SODataID` (int, not null)
- `SOID` (int, null)
- `ProdID` (int, null)
- `Specs` (nvarchar, null)
- `SerialNo` (nvarchar, null)
- `Qty` (float, null)
- `UnitID` (int, null)
- `Cost` (float, null)
- `DiscTypeID` (int, null)
- `Discount` (float, null)
- `Total` (float, null)
- `Tax` (int, null)
- `taxST` (int, null)
- `netTotal` (float, null)
- `BuyBack` (float, null)
- `Warranty` (nvarchar, null)
- `WrntyType` (int, null)
- `IsTaxPaid` (int, null)
- `ProductAlias` (nvarchar, null)
- `ModelNo` (nvarchar, null)
- `IsProcessed` (int, null)
- `IsFromChallan` (int, null)
- `IsSODataVerify` (int, null)
- `ReturnSODataID` (int, null)
- `IsStockManage` (bit, null)
- `IsFromPO` (int, null)
- `Tax1ID` (int, null)
- `Tax1TaxableAmount` (float, null)
- `Tax1Percentage` (float, null)
- `Tax2ID` (int, null)
- `Tax2TaxableAmount` (float, null)
- `Tax2Percentage` (float, null)
- `Tax3ID` (int, null)
- `Tax3TaxableAmount` (float, null)
- `Tax3Percentage` (float, null)
- `ProductTagCode` (nvarchar, null)
- `ProductTagID` (int, null)

### Table: `SODataNon`

- **Purpose**: CRM data store for `SODataNon` operations.
- **Row Count**: 201
- **Primary Key**: `SODataIDNon`
- **Foreign Keys**: SaleOrderNon

#### Columns:

- `SODataIDNon` (int, not null)
- `SOIDNon` (int, null)
- `ProdID` (int, null)
- `Specs` (nvarchar, null)
- `SerialNo` (nvarchar, null)
- `Qty` (int, null)
- `UnitID` (int, null)
- `Cost` (float, null)
- `DiscTypeID` (int, null)
- `Discount` (float, null)
- `Total` (float, null)
- `Tax` (int, null)
- `taxST` (int, null)
- `netTotal` (float, null)
- `Warranty` (nvarchar, null)
- `WrntyType` (int, null)
- `IsTaxPaid` (int, null)
- `ProductAlias` (nvarchar, null)
- `ModelNo` (nvarchar, null)
- `IsProcessed` (int, null)
- `IsFromChallan` (int, null)
- `IsSODataVerify` (int, null)
- `ReturnSODataID` (int, null)
- `IsStockManage` (bit, null)
- `IsFromPO` (int, null)
- `Tax1ID` (int, null)
- `Tax1TaxableAmount` (float, null)
- `Tax1Percentage` (float, null)
- `Tax2ID` (int, null)
- `Tax2TaxableAmount` (float, null)
- `Tax2Percentage` (float, null)
- `Tax3ID` (int, null)
- `Tax3TaxableAmount` (float, null)
- `Tax3Percentage` (float, null)
- `ProductTagCode` (nvarchar, null)
- `ProductTagID` (int, null)

### Table: `SOInvoiceMap`

- **Purpose**: CRM data store for `SOInvoiceMap` operations.
- **Row Count**: 17408
- **Primary Key**: `SIMapID`
- **Foreign Keys**: None

#### Columns:

- `SIMapID` (int, not null)
- `SOID` (int, null)
- `SODataIDChallan` (int, null)
- `MapDate` (date, null)

### Table: `StateMaster`

- **Purpose**: CRM data store for `StateMaster` operations.
- **Row Count**: 38
- **Primary Key**: `StateID`
- **Foreign Keys**: None

#### Columns:

- `StateID` (int, not null)
- `StateName` (nvarchar, null)
- `StateCode` (nvarchar, null)

### Table: `Stock`

- **Purpose**: CRM data store for `Stock` operations.
- **Row Count**: 18419
- **Primary Key**: `stockID`
- **Foreign Keys**: None

#### Columns:

- `stockID` (int, not null)
- `ProductID` (int, null)
- `Qty` (int, null)
- `UnitID` (int, null)
- `DiscTypeID` (int, null)
- `Discount` (float, null)
- `Cost` (float, null)
- `TaxId` (int, null)
- `TaxSTID` (int, null)
- `TotalAmount` (float, null)
- `Dated` (date, null)
- `InOut` (nvarchar, null)
- `SOPODataID` (int, null)
- `SOPOID` (int, null)
- `Remarks` (nvarchar, null)
- `ModelNo` (nvarchar, null)
- `Specs` (nvarchar, null)
- `SerialNo` (nvarchar, null)
- `Warranty` (nvarchar, null)
- `WrntyType` (int, null)
- `UserID` (int, null)
- `SOPODataIDNon` (int, null)
- `SOPOIDNon` (int, null)
- `ReturnType` (int, null)

### Table: `StockLedgerEntry`

- **Purpose**: CRM data store for `StockLedgerEntry` operations.
- **Row Count**: 27
- **Primary Key**: `AsOnDate, StockLedgerID`
- **Foreign Keys**: None

#### Columns:

- `StockLedgerID` (int, not null)
- `AsOnDate` (date, not null)
- `StockAmount` (float, null)
- `EntryDate` (date, null)
- `CreatedBy` (int, null)
- `UpdatedBy` (int, null)

### Table: `StockOnDate`

- **Purpose**: CRM data store for `StockOnDate` operations.
- **Row Count**: 784
- **Primary Key**: `stockOnDateID`
- **Foreign Keys**: None

#### Columns:

- `stockOnDateID` (int, not null)
- `ProductID` (int, null)
- `Qty` (int, null)
- `UnitID` (int, null)
- `DiscTypeID` (int, null)
- `Discount` (float, null)
- `Cost` (float, null)
- `TaxId` (int, null)
- `TaxSTID` (int, null)
- `TotalAmount` (float, null)
- `StockDate` (date, null)
- `Dated` (date, null)
- `Remarks` (nvarchar, null)
- `ModelNo` (nvarchar, null)
- `Specs` (nvarchar, null)
- `SerialNo` (nvarchar, null)
- `Warranty` (nvarchar, null)
- `WrntyType` (int, null)
- `UserID` (int, null)

### Table: `SubCategory`

- **Purpose**: CRM data store for `SubCategory` operations.
- **Row Count**: 9
- **Primary Key**: `SubCatID`
- **Foreign Keys**: None

#### Columns:

- `SubCatID` (int, not null)
- `SubCatName` (varchar, null)

### Table: `supplyType`

- **Purpose**: CRM data store for `supplyType` operations.
- **Row Count**: 23
- **Primary Key**: `supplyID`
- **Foreign Keys**: None

#### Columns:

- `supplyID` (int, not null)
- `supplyname` (varchar, null)
- `Code` (varchar, null)
- `supplyType` (varchar, null)

### Table: `sysdiagrams`

- **Purpose**: CRM data store for `sysdiagrams` operations.
- **Row Count**: 1
- **Primary Key**: `diagram_id`
- **Foreign Keys**: None

#### Columns:

- `name` (nvarchar, not null)
- `principal_id` (int, not null)
- `diagram_id` (int, not null)
- `version` (int, null)
- `definition` (varbinary, null)

### Table: `TaskDocuments`

- **Purpose**: CRM data store for `TaskDocuments` operations.
- **Row Count**: 2717
- **Primary Key**: `TaskDocID`
- **Foreign Keys**: None

#### Columns:

- `TaskDocID` (int, not null)
- `TOID` (int, null)
- `CompCertID` (int, null)
- `Description` (nvarchar, null)
- `ChqDDNo` (nchar, null)
- `ChqDDDate` (date, null)
- `Amount` (float, null)
- `PaymentModeID` (int, null)
- `ValidityDate` (date, null)
- `IsExempted` (bit, null)
- `RecievableDate` (date, null)
- `DocPath` (nvarchar, null)
- `EntryDate` (date, null)
- `UpdateBy` (int, null)
- `UpdateOn` (date, null)
- `UserID` (int, null)

### Table: `TaskOrder`

- **Purpose**: CRM data store for `TaskOrder` operations.
- **Row Count**: 2390
- **Primary Key**: `TOID`
- **Foreign Keys**: None

#### Columns:

- `TOID` (int, not null)
- `TaskSubject` (nvarchar, null)
- `CreationDate` (datetime, null)
- `StartDate` (datetime, null)
- `DueDate` (datetime, null)
- `DueTime` (nvarchar, null)
- `SubmissionDate` (date, null)
- `SubmissionTime` (nvarchar, null)
- `TenderSubmittedBy` (int, null)
- `Description` (nvarchar, null)
- `PriorityID` (int, null)
- `IsComplete` (int, null)
- `ReminderID` (int, null)
- `GeneratedBy` (int, null)
- `ManagedBy` (int, null)
- `POID` (int, null)
- `SOID` (int, null)
- `LTID` (int, null)
- `TaskType` (nvarchar, null)
- `TaskNo` (nvarchar, null)
- `LedgerID` (int, null)
- `TaskValue` (float, null)
- `PurchaseOrderValue` (float, null)
- `PoNo` (nvarchar, null)
- `TenderEMD` (float, null)
- `TenderPBG` (float, null)
- `TenderFee` (float, null)
- `PreeBidMeetingDate` (date, null)
- `TechnicalBidOpenDate` (date, null)
- `FinancialBidOpenDate` (date, null)
- `CPName` (nvarchar, null)
- `CPMobileNo` (nvarchar, null)
- `CPEmailID` (nvarchar, null)
- `IsDeleted` (int, null)
- `CertificateIDs` (nvarchar, null)
- `TenderRemarks` (nvarchar, null)

### Table: `TaskOrderData`

- **Purpose**: CRM data store for `TaskOrderData` operations.
- **Row Count**: 2655
- **Primary Key**: `TODataID`
- **Foreign Keys**: TaskOrder

#### Columns:

- `TODataID` (int, not null)
- `TOID` (int, null)
- `Dated` (datetime, null)
- `StatusID` (int, null)
- `Description` (nvarchar, null)
- `Remark` (nvarchar, null)
- `CompletePercentage` (float, null)
- `ManagedBy` (int, null)
- `TaskDocPath` (nvarchar, null)

### Table: `TaskPriorityMaster`

- **Purpose**: CRM data store for `TaskPriorityMaster` operations.
- **Row Count**: 3
- **Primary Key**: `TaskPriorityID`
- **Foreign Keys**: None

#### Columns:

- `TaskPriorityID` (int, not null)
- `TaskPriorityName` (nvarchar, null)
- `DisplayOrder` (int, null)
- `IsDefault` (int, null)

### Table: `TaskStatusMaster`

- **Purpose**: CRM data store for `TaskStatusMaster` operations.
- **Row Count**: 9
- **Primary Key**: `TaskStatusID`
- **Foreign Keys**: None

#### Columns:

- `TaskStatusID` (int, not null)
- `TaskStatusName` (nvarchar, null)
- `DisplayOrder` (int, null)
- `IsDefault` (int, null)

### Table: `tbl_ImportError`

- **Purpose**: CRM data store for `tbl_ImportError` operations.
- **Row Count**: 0
- **Primary Key**: `ImportID`
- **Foreign Keys**: None

#### Columns:

- `ImportID` (int, not null)
- `InvoiceNo` (varchar, null)

### Table: `tbl_LedgerGroupMapping`

- **Purpose**: CRM data store for `tbl_LedgerGroupMapping` operations.
- **Row Count**: 293
- **Primary Key**: `LGMID`
- **Foreign Keys**: None

#### Columns:

- `LGMID` (int, not null)
- `LedgerGroupID` (int, null)
- `ClientID` (int, null)

### Table: `TempIndent`

- **Purpose**: CRM data store for `TempIndent` operations.
- **Row Count**: 3
- **Primary Key**: `indentID`
- **Foreign Keys**: None

#### Columns:

- `indentID` (int, not null)
- `ProductName` (nvarchar, null)
- `specs` (nvarchar, null)
- `Quantity` (int, null)

### Table: `TempLeadData`

- **Purpose**: CRM data store for `TempLeadData` operations.
- **Row Count**: 0
- **Primary Key**: `LeadDataID`
- **Foreign Keys**: None

#### Columns:

- `LeadDataID` (int, not null)
- `ProductID` (int, null)
- `ProductName` (nvarchar, not null)
- `Specs` (nvarchar, null)
- `Qty` (int, null)
- `Cost` (float, null)
- `Total` (float, null)

### Table: `TempPOdata`

- **Purpose**: CRM data store for `TempPOdata` operations.
- **Row Count**: 1
- **Primary Key**: `None`
- **Foreign Keys**: None

#### Columns:

- `PODataID` (int, null)
- `ProductName` (nvarchar, null)
- `Specs` (nvarchar, null)
- `Qty` (int, null)
- `Cost` (float, null)
- `Total` (float, null)
- `Tax` (nvarchar, null)
- `taxST` (nvarchar, null)
- `netTotal` (float, null)
- `Warranty` (nvarchar, null)
- `WrntyType` (nvarchar, null)
- `generatedBy` (nvarchar, null)
- `POID` (int, null)

### Table: `TempQuotation`

- **Purpose**: CRM data store for `TempQuotation` operations.
- **Row Count**: 1
- **Primary Key**: `None`
- **Foreign Keys**: None

#### Columns:

- `QTDataID` (int, null)
- `ProductName` (nvarchar, null)
- `Specs` (nvarchar, null)
- `Qty` (int, null)
- `Cost` (float, null)
- `Total` (float, null)
- `Tax` (nvarchar, null)
- `taxST` (nvarchar, null)
- `netTotal` (float, null)
- `Warranty` (nvarchar, null)
- `WrntyType` (nvarchar, null)
- `generatedBy` (nvarchar, null)
- `QTID` (int, null)

### Table: `Test`

- **Purpose**: CRM data store for `Test` operations.
- **Row Count**: 2
- **Primary Key**: `None`
- **Foreign Keys**: None

#### Columns:

- `Payment` (float, null)

### Table: `tmp1`

- **Purpose**: CRM data store for `tmp1` operations.
- **Row Count**: 259
- **Primary Key**: `None`
- **Foreign Keys**: None

#### Columns:

- `cityID` (int, null)
- `cityName` (nvarchar, null)

### Table: `tmpGoodsEntry`

- **Purpose**: CRM data store for `tmpGoodsEntry` operations.
- **Row Count**: 0
- **Primary Key**: `None`
- **Foreign Keys**: None

#### Columns:

- `productID` (int, null)
- `ProductSerial` (nvarchar, null)
- `MRP` (float, null)
- `PurchasePrice` (float, null)
- `grID` (int, null)
- `Status` (nvarchar, null)
- `EnteredBy` (nvarchar, null)

### Table: `tmpPurchaseDate`

- **Purpose**: CRM data store for `tmpPurchaseDate` operations.
- **Row Count**: 200
- **Primary Key**: `None`
- **Foreign Keys**: None

#### Columns:

- `BookNo` (varchar, null)
- `InvoiceNo` (varchar, null)
- `ClientName` (varchar, null)
- `PODate` (date, null)
- `ProductName` (varchar, null)
- `Cost` (float, null)
- `POID` (int, null)
- `UserName` (varchar, null)
- `IsPOVerify` (int, null)
- `VerifiedBy` (varchar, null)
- `Qty` (int, null)
- `UnitName` (varchar, null)
- `ReturnPOID` (int, null)
- `IsDualTaxPurchase` (int, null)
- `Remarks` (varchar, null)
- `Form38No` (varchar, null)
- `TaxableAmount` (float, null)
- `Freight` (varchar, null)
- `InvoiceTypeID` (int, null)
- `SerialNo` (varchar, null)
- `ModelNo` (varchar, null)

### Table: `tmpStock`

- **Purpose**: CRM data store for `tmpStock` operations.
- **Row Count**: 1
- **Primary Key**: `stockID`
- **Foreign Keys**: None

#### Columns:

- `stockID` (int, not null)
- `ProductName` (nvarchar, null)
- `Quantity` (nvarchar, null)
- `AvgCost` (float, null)
- `AvgMrp` (float, null)

### Table: `TmpStockSummary`

- **Purpose**: CRM data store for `TmpStockSummary` operations.
- **Row Count**: 43
- **Primary Key**: `PCID`
- **Foreign Keys**: None

#### Columns:

- `PCID` (int, not null)
- `ProductID` (int, null)
- `CatagoryID` (int, null)
- `Qty` (varchar, null)
- `Cost` (varchar, null)
- `TotalCost` (varchar, null)

### Table: `TnC`

- **Purpose**: CRM data store for `TnC` operations.
- **Row Count**: 2
- **Primary Key**: `TnCID`
- **Foreign Keys**: None

#### Columns:

- `TnCID` (int, not null)
- `TnCName` (nvarchar, null)

### Table: `TnC1`

- **Purpose**: CRM data store for `TnC1` operations.
- **Row Count**: 5
- **Primary Key**: `None`
- **Foreign Keys**: None

#### Columns:

- `ID` (int, not null)
- `Name` (varchar, null)
- `TnCNo` (int, null)

### Table: `UnitMaster`

- **Purpose**: CRM data store for `UnitMaster` operations.
- **Row Count**: 56
- **Primary Key**: `UnitID`
- **Foreign Keys**: None

#### Columns:

- `UnitID` (int, not null)
- `UnitName` (nvarchar, null)
- `Alias` (nvarchar, null)

### Table: `UserGroupMapping`

- **Purpose**: CRM data store for `UserGroupMapping` operations.
- **Row Count**: 198
- **Primary Key**: `UGID`
- **Foreign Keys**: Groups, Users

#### Columns:

- `UGID` (int, not null)
- `UserID` (int, null)
- `GroupID` (int, null)
- `MappingCreatedBy` (int, null)

### Table: `Users`

- **Purpose**: CRM data store for `Users` operations.
- **Row Count**: 31
- **Primary Key**: `UserID`
- **Foreign Keys**: None

#### Columns:

- `UserID` (int, not null)
- `LoginID` (varchar, null)
- `LoginPass` (varchar, null)
- `UserName` (varchar, null)
- `MobileNo` (varchar, null)
- `UserCreatedby` (int, null)
- `FYID` (int, null)
- `IsDeactive` (int, null)

### Table: `VatSummary`

- **Purpose**: CRM data store for `VatSummary` operations.
- **Row Count**: 146
- **Primary Key**: `TDID`
- **Foreign Keys**: MonthMaster

#### Columns:

- `TDID` (int, not null)
- `MonthID` (int, null)
- `Year` (int, null)
- `ITCOpening` (float, null)
- `TdsDeducted` (float, null)
- `VatInput` (float, null)
- `VatOutput` (float, null)
- `CSTOutput` (float, null)
- `ITCClosing` (float, null)
- `TaxDeposit` (float, null)
- `TaxDeposited` (float, null)
- `TaxDepositedCST` (float, null)
- `OpDate` (date, null)
- `ClosingDate` (date, null)
- `ITCOpeningSub` (float, null)
- `VatInputSub` (float, null)
- `VatOutputSub` (float, null)
- `CSTOutputSub` (float, null)
- `ITCClosingSub` (float, null)
- `TaxDepositSub` (float, null)
- `TaxDepositCSTSub` (float, null)
- `InterestDepositSub` (float, null)
- `StateSales` (float, null)
- `StateSalesTaxInv` (float, null)
- `ExStateSales` (float, null)
- `StatePurchase` (float, null)
- `ExStatePurchase` (float, null)
- `Stock` (float, null)
- `PurchaseST` (float, null)
- `SaleST` (float, null)
- `Debtors` (float, null)
- `Creditors` (float, null)
- `ReceiptAmount` (float, null)
- `PayAmount` (float, null)
- `BankBalance` (float, null)
- `CashInHand` (float, null)
- `TaxType` (int, null)

### Table: `VehicalDetails`

- **Purpose**: CRM data store for `VehicalDetails` operations.
- **Row Count**: 166
- **Primary Key**: `TransDetailID`
- **Foreign Keys**: None

#### Columns:

- `TransDetailID` (int, not null)
- `VehicalNo` (varchar, null)
- `TransGSTIN` (varchar, null)
- `Transporter` (varchar, null)
- `EntryDate` (datetime, null)
- `UserID` (int, null)
- `Address` (varchar, null)
- `MobileNo` (varchar, null)
- `Remarks` (varchar, null)

### Table: `VendorMaster`

- **Purpose**: CRM data store for `VendorMaster` operations.
- **Row Count**: 0
- **Primary Key**: `VendorID`
- **Foreign Keys**: Bank, BankAccountType, CityMaster, ClientTypeMaster, CountryMaster, StateMaster

#### Columns:

- `VendorID` (int, not null)
- `VendorName` (nvarchar, null)
- `VendorAddress` (nvarchar, null)
- `VendorCity` (int, null)
- `VendorPinCode` (nvarchar, null)
- `VendorState` (int, null)
- `VendorCountry` (int, null)
- `VendorPhone1` (nvarchar, null)
- `VendorPhone2` (nvarchar, null)
- `VendorFax` (nvarchar, null)
- `VendorEmail` (nvarchar, null)
- `VendorWeb` (nvarchar, null)
- `VendorType` (int, null)
- `VendorTIN` (nvarchar, null)
- `VendorPAN` (nvarchar, null)
- `VendorSTNo` (nvarchar, null)
- `VendorBankID` (int, null)
- `VendorIFSCCode` (nvarchar, null)
- `VendorAccNo` (nvarchar, null)
- `VendorAccType` (int, null)
- `VendorAccName` (nvarchar, null)

### Table: `VendorProductMap`

- **Purpose**: CRM data store for `VendorProductMap` operations.
- **Row Count**: 14
- **Primary Key**: `mapID`
- **Foreign Keys**: None

#### Columns:

- `mapID` (int, not null)
- `VendorID` (int, null)
- `productID` (int, null)
- `MappedBy` (int, null)
- `LeadCatID` (int, null)
- `SubCatID` (int, null)
- `Description` (varchar, null)

### Table: `WarrantyPeriodMaster`

- **Purpose**: CRM data store for `WarrantyPeriodMaster` operations.
- **Row Count**: 3
- **Primary Key**: `WPID`
- **Foreign Keys**: None

#### Columns:

- `WPID` (int, not null)
- `WPName` (nvarchar, null)
- `DisplayOrder` (int, null)

### Table: `WarrantyTypeMaster`

- **Purpose**: CRM data store for `WarrantyTypeMaster` operations.
- **Row Count**: 2
- **Primary Key**: `None`
- **Foreign Keys**: None

#### Columns:

- `WarrantyTypeId` (int, not null)
- `WarrantyTypeName` (nvarchar, null)

### Table: `xxxx`

- **Purpose**: CRM data store for `xxxx` operations.
- **Row Count**: 1127
- **Primary Key**: `None`
- **Foreign Keys**: None

#### Columns:

- `PID` (int, null)
- `PName` (nvarchar, null)
- `productType` (int, null)
- `HSN` (nvarchar, null)
- `GST` (int, null)
