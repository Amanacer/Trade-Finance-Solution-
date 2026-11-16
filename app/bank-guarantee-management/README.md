## Application Details
|               |
| ------------- |
|**Generation Date and Time**<br>Fri Oct 16 2026 05:21:50 GMT+0000 (Coordinated Universal Time)|
|**App Generator**<br>SAP Fiori Application Generator|
|**App Generator Version**<br>1.33.0|
|**Generation Platform**<br>SAP Business Application Studio|
|**Template Used**<br>List Report Page V4|
|**Service Type**<br>Local CAP|
|**Service URL**<br>http://localhost:4004/bg/|
|**Module Name**<br>bank-guarantee-management|
|**Application Title**<br>Bank Guarantee Management|
|**Namespace**<br>com.sms.tradefinance.bg|
|**UI5 Theme**<br>sap_horizon|
|**UI5 Version**<br>1.153.0|
|**Enable TypeScript**<br>False|
|**Add Eslint configuration**<br>True, see https://www.npmjs.com/package/@sap-ux/eslint-plugin-fiori-tools#rules for the eslint rules.|
|**Main Entity**<br>BGRequests|
|**Navigation Entity**<br>approvals|

## bank-guarantee-management

SAP Fiori application for Bank Guarantee request and approval management

### BG document workflow

New requests are saved as drafts so required request-stage documents can be uploaded
from the request's **Documents** section before **Submit BG**. Attach an Agreement,
LOI, or Tender Notice; add Tender Fee Proof when a tender/document fee applies; and
upload the customer BG format when **Customer BG Format Provided** is selected.
Later-stage documents are checked by the workflow: final wording and the signed
request letter before sending to the bank, the issued BG and applicable SFMS advice
at issuance confirmation, and the beneficiary release letter and bank closure
confirmation during closure. The service assigns each document's stage and
mandatory status, versions replacements, and records which request documents were
sent to the bank and by whom.

### Starting the generated app

-   This app has been generated using the SAP Fiori tools - App Generator, as part of the SAP Fiori tools suite.  To launch the generated app, start your CAP project:  and navigate to the following location in your browser:

http://localhost:4004/bank-guarantee-management/webapp/index.html

#### Pre-requisites:

1. Active NodeJS LTS (Long Term Support) version and associated supported NPM version.  (See https://nodejs.org)
