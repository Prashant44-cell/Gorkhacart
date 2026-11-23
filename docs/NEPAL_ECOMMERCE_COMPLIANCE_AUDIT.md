# NEPAL E-COMMERCE LEGAL, SECURITY, PRIVACY & OPERATIONS COMPLIANCE AUDIT REPORT

**Target Platform:** Gorkhacart (`d:\Gorkhacart`)  
**Auditor Roles:** Nepal E-Commerce Compliance Auditor, Application Security Reviewer, Privacy Engineer, Tax & Payment Reviewer, Delivery Operations Auditor, Accessibility Tester & Senior QA Engineer  
**Audit Completion Date:** November 5, 2026 (२०८३ कात्तिक २०)  
**Legal Benchmark Date:** Certified as of Nepal Gazetted Statutes up to B.S. 2081/2082 (March 2025 – November 2026)  
**Status Verdict:** **NON-COMPLIANT / CONDITIONAL BLOCKER (PRODUCTION LAUNCH PROHIBITED WITHOUT REMEDIATION)**

---

## 1. Executive Compliance Summary

Gorkhacart has undergone an exhaustive multi-disciplinary regulatory audit covering legal statutes, security controls, privacy governance, tax/invoicing mechanisms, logistics workflows, accessibility standards, and software architecture.

While the technical foundation demonstrates strong recent progress in individual Google authentication, admin route protection, encrypted cookie sessions (`AES-256-GCM`), and salted scrypt hashing, **the web application in its current state fails fundamental statutory requirements under Nepal law** and cannot legally operate in production.

### Key Executive Findings
1. **Critical Payment Bypass (Financial & Legal Risk):** Selecting digital payment methods (`esewa`, `khalti`, `fonepay`) at checkout immediately creates a `confirmed` order without executing server-side payment initiation, signature generation, gateway redirection, or transaction callbacks. Shoppers obtain confirmed orders for Rs. 0.
2. **Hidden COD Surcharge (Consumer Law Violation):** Checkout code injects an unannounced `codHiddenFee` surcharge (0.1% of cart subtotal) disguised under `itemsTotal`, directly violating Section 19 of the Consumer Protection Act, 2075 and Section 7 of the Electronic Commerce Act, 2081.
3. **Mandatory Portal Listing Missing (Regulatory Blocker):** The platform is not registered on the Department of Commerce, Supplies and Consumer Protection (DoCSCP) e-commerce portal (`online.doc.gov.np`), an immediate statutory offense under the Electronic Commerce Act, 2081 and Directive 2082.
4. **Electronic Invoicing Non-Compliance (Tax Law Risk):** Invoices are not generated in accordance with Inland Revenue Department (IRD) Electronic Billing Procedures, 2074. There is no IRD Central Billing Monitoring System (CBMS) integration or software approval, and customer orders fail to break out VAT amounts on receipts.
5. **Lack of Language Parity (Language Act & Consumer Law):** Core legal terms, return policies, product specifications, and checkout flows are exclusively in English, failing Section 6 of the Consumer Protection Act, 2075.
6. **Regulated Product Labeling Deficits:** Groceries and cosmetics in the catalog lack mandatory statutory fields (batch number, manufacturing date, expiry date, DFTQC license number).
7. **Statutory Erasure Fails Closed:** Account deletion requests are written to an administrative JSON queue (`PENDING_REVIEW`) and never actually scrub or anonymize database records, leaving personal data un-erased.

---

## 2. Business Model Assumptions & Applicability Matrix

### 2.1 Characterization of Business Operations
- **Business Structure:** Gorkhacart claims to be operated by "Gorkhacart Nepal Private Limited" (Company Reg: 312890/080/081, PAN: 609845123, Putalisadak, Kathmandu). *These credentials are unverified code placeholders requiring corporate confirmation.*
- **Operating Model (Retailer vs. Marketplace):**
  - *Public Terms Claim:* Multi-vendor marketplace and technology intermediary connecting third-party sellers with buyers.
  - *Code Reality:* Direct retailer / first-party e-commerce merchant. Seller registration, navigation, and dashboards are disabled and blocked (404); all product catalog creation is controlled exclusively by Gorkhacart administrators via `/admin/products`.
  - *Legal Determination:* Gorkhacart is the **Legal Seller of Record and Merchant of Record**. It bears primary, strict legal liability for product defects, warranties, pricing disclosures, delivery failures, and tax remissions under CPA 2075 and ECA 2081.
- **Cross-Border Trade:** Catalog contains both domestic goods ("Made in Nepal 🇳🇵" handicrafts, organic tea, Dhaka textiles) and imported commercial products (electronics, appliances, smart devices). No cross-border direct sales, EXIM license disclosures, or international currency conversions are supported.
- **Tax Status:** Subject to standard 13% Value Added Tax (VAT) and excise duties where applicable; agricultural produce exempt under Schedule 1.
- **Logistics Workforce:** Hybrid delivery partner registry (individual riders and corporate couriers).
- **Vulnerable Users & Minors:** Site permits anonymous browsing; checkout requires customer accounts but enforces zero age gating, making orders legally voidable if placed by minors without guardian consent.

### 2.2 Statutory Applicability Matrix

| Legislation / Framework | Regulatory Authority | Applicable to Gorkhacart? | Compliance Status |
|---|---|---|---|
| **Electronic Commerce Act, 2081** | MoICS / DoCSCP | **Yes** (Primary Statute) | **FAIL** |
| **Electronic Commerce Directive, 2082** | MoICS / DoCSCP | **Yes** (Operational Rules) | **FAIL** |
| **Consumer Protection Act, 2075** | DoCSCP / Consumer Court | **Yes** (Consumer Rights) | **PARTIAL** |
| **Consumer Protection Regulation, 2076** | DoCSCP | **Yes** (Procedural Rules) | **PARTIAL** |
| **The Privacy Act, 2075** | Ministry of Law & Justice / Courts | **Yes** (Personal Data) | **PARTIAL** |
| **Individual Privacy Regulation, 2077** | Ministry of Law & Justice | **Yes** (Data Handling) | **PARTIAL** |
| **Electronic Transactions Act, 2063** | Ministry of Comm. & IT / Controller | **Yes** (Digital Records & Cyber Offenses) | **PASS** |
| **Advertisement (Regulation) Act, 2076** | Advertisement Board Nepal | **Yes** (Product Claims & Promotions) | **PARTIAL** |
| **Value Added Tax Act, 2052 & Rules 2053** | Inland Revenue Department (IRD) | **Yes** (Taxation & Invoicing) | **FAIL** |
| **Electronic Billing Procedures, 2074** | Inland Revenue Department (IRD) | **Yes** (Computerized Billing & CBMS) | **FAIL** |
| **Payment and Settlement Act, 2075 & Directives** | Nepal Rastra Bank (NRB) | **Yes** (Payment Integration & COD) | **FAIL** |
| **Food Act, 2023 & Rules 2027** | DFTQC | **Yes** (Packaged Tea, Ghee, Organics) | **FAIL** |
| **Bureau of Standards & Metrology Act, 2037** | NBSM | **Yes** (Standard Units & NS Marks) | **PARTIAL** |
| **National Penal Code, 2074** | Nepal Police / Courts | **Yes** (Prohibited Goods, Fraud) | **PASS** |

---

## 3. Official Source Register

1. **Electronic Commerce Act, 2081 (विद्युतीय व्यापार ऐन, २०८१)**
   - *Authority:* Federal Parliament of Nepal; MoICS
   - *Gazette Date:* 2081.12.03 (March 16, 2025)
   - *URL:* [Nepal Law Commission](https://lawcommission.gov.np) / [MoICS](https://moics.gov.np)
2. **Electronic Commerce Directive, 2082 (विद्युतीय व्यापार सञ्चालन निर्देशिका, २०८२)**
   - *Authority:* Department of Commerce, Supplies and Consumer Protection (DoCSCP)
   - *URL:* [DoCSCP E-Commerce Portal](https://online.doc.gov.np)
3. **Consumer Protection Act, 2075 (उपभोक्ता संरक्षण ऐन, २०७५)**
   - *Gazette Date:* 2075.06.02 (September 18, 2018)
   - *URL:* [Nepal Law Commission](https://lawcommission.gov.np)
4. **The Privacy Act, 2075 (वैयक्तिक गोपनीयता सम्बन्धी ऐन, २०७५)**
   - *Gazette Date:* 2075.06.02 (September 18, 2018)
   - *URL:* [Nepal Law Commission](https://lawcommission.gov.np)
5. **Inland Revenue Department (IRD) VAT Act 2052 & E-Billing Procedures 2074**
   - *URL:* [IRD Nepal](https://ird.gov.np)
6. **Nepal Rastra Bank (NRB) Payment and Settlement Directives**
   - *URL:* [Nepal Rastra Bank](https://nrb.org.np)

