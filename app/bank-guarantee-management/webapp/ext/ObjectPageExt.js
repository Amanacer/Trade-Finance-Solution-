sap.ui.define([
    "sap/m/Button",
    "sap/m/Dialog",
    "sap/m/Label",
    "sap/m/MessageBox",
    "sap/m/Select",
    "sap/m/VBox",
    "sap/ui/core/Item",
    "sap/ui/unified/FileUploader"
], function (Button, Dialog, Label, MessageBox, Select, VBox, Item, FileUploader) {
    "use strict";

    const documentTypesByStatus = (context) => {
        const status = context.getProperty("status");
        const types = {
            DRAFT: [
                ["AGREEMENT", "Agreement"],
                ["LOI", "Letter of Intent (LOI)"],
                ["TENDER_NOTICE", "Tender Notice"]
            ],
            SENT_BACK: [
                ["AGREEMENT", "Agreement"],
                ["LOI", "Letter of Intent (LOI)"],
                ["TENDER_NOTICE", "Tender Notice"]
            ],
            APPROVED: [["FINAL_BG_WORDING", "Final BG wording with bank clauses"]],
            FORMAT_REVIEW: [["FINAL_BG_WORDING", "Final BG wording with bank clauses"]],
            AUDIT_NOTE: [["SIGNED_BG_REQUEST_LETTER", "Signed BG request letter"]],
            LIMIT_RESERVED: [["SIGNED_BG_REQUEST_LETTER", "Signed BG request letter"]],
            SENT_TO_BANK: [["BANK_ISSUED_BG", "Bank-issued BG"]]
        };
        const choices = [...(types[status] || [])];

        if (["DRAFT", "SENT_BACK"].includes(status)) {
            if (context.getProperty("bgFormatSoftCopy")) {
                choices.unshift(["CUSTOMER_BG_FORMAT", "Customer BG format (required)"]);
            }
            if (Number(context.getProperty("tenderDocumentFee") || 0) > 0) {
                choices.push(["TENDER_FEE_PROOF", "Tender fee proof (required)"]);
            }
        }
        if (status === "SENT_TO_BANK") {
            choices.push(["SFMS_ADVICE", "SFMS advice"]);
        }
        if (["ISSUED", "ACTIVE"].includes(status)) {
            choices.push(
                ["BANK_CLOSURE_CONFIRMATION", "Bank closure confirmation"],
                ["BENEFICIARY_RELEASE_LETTER", "Beneficiary release letter"]
            );
        }
        if (status === "FINANCIALLY_CLOSED") {
            choices.push(["BANK_CLOSURE_CONFIRMATION", "Bank closure confirmation"]);
        }

        return choices;
    };

    const readFile = (file) => new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result).split(",")[1]);
        reader.onerror = () => reject(new Error("The selected file could not be read."));
        reader.readAsDataURL(file);
    });

    const createDocument = async (context, documentType, file) => {
        const tokenResponse = await fetch("/bg/", { headers: { "X-CSRF-Token": "Fetch" } });
        if (!tokenResponse.ok) {
            throw new Error(`Could not get upload token (${tokenResponse.status}).`);
        }
        const csrfToken = tokenResponse.headers.get("X-CSRF-Token");
        const content = await readFile(file);
        const response = await fetch("/bg/uploadBGDocument", {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                "OData-Version": "4.0",
                ...(csrfToken ? { "X-CSRF-Token": csrfToken } : {})
            },
            body: JSON.stringify({
                bgId: context.getProperty("ID"),
                documentType,
                fileName: file.name,
                mediaType: file.type || "application/octet-stream",
                content
            })
        });
        if (!response.ok) {
            const body = await response.json().catch(() => ({}));
            throw new Error(body.error?.message || `Upload failed (${response.status}).`);
        }
    };

    const downloadAuditNoteExcel = async (context) => {
        const bgId = context.getProperty("ID");
        const tokenResponse = await fetch("/bg/", { headers: { "X-CSRF-Token": "Fetch" } });
        if (!tokenResponse.ok) throw new Error("Could not prepare the audit-note download.");
        const csrfToken = tokenResponse.headers.get("X-CSRF-Token");
        const response = await fetch(`/bg/BGRequests(${encodeURIComponent(bgId)})/downloadBGAuditNote`, {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                "OData-Version": "4.0",
                ...(csrfToken ? { "X-CSRF-Token": csrfToken } : {})
            },
            body: JSON.stringify({})
        });
        if (!response.ok) {
            const body = await response.json().catch(() => ({}));
            throw new Error(body.error?.message || `Could not download the BG audit note (${response.status}).`);
        }
        const result = await response.json();
        const binary = atob(result.content);
        const bytes = new Uint8Array(binary.length);
        for (let index = 0; index < binary.length; index++) bytes[index] = binary.charCodeAt(index);
        const blob = new Blob([bytes], { type: result.mimeType });
        const url = URL.createObjectURL(blob);
        const link = document.createElement("a");
        link.href = url;
        link.download = result.fileName;
        document.body.appendChild(link);
        link.click();
        link.remove();
        URL.revokeObjectURL(url);
    };

    return {
        onUploadDocument: function (context) {
            if (!context) {
                MessageBox.error("Open a Bank Guarantee request before uploading a document.");
                return;
            }

            const choices = documentTypesByStatus(context);
            if (!choices.length) {
                MessageBox.information("No documents can be uploaded at this stage.");
                return;
            }

            const documentType = new Select({
                width: "100%",
                selectedKey: choices[0][0],
                items: choices.map(([key, text]) => new Item({ key, text }))
            });
            let selectedFile;
            const fileUploader = new FileUploader({
                width: "100%",
                buttonText: "Choose File",
                sameFilenameAllowed: true,
                uploadOnChange: false,
                change: (event) => {
                    selectedFile = event.getParameter("files")?.[0];
                }
            });
            const dialog = new Dialog({
                title: "Upload BG Document",
                contentWidth: "32rem",
                content: [
                    new VBox({
                        width: "100%",
                        items: [
                            new Label({ text: "Document Type", labelFor: documentType }),
                            documentType,
                            new Label({ text: "File", labelFor: fileUploader }),
                            fileUploader
                        ]
                    })
                ],
                beginButton: new Button({
                    text: "Upload",
                    type: "Emphasized",
                    press: async () => {
                        if (!selectedFile) {
                            MessageBox.error("Choose a file to upload.");
                            return;
                        }
                        try {
                            await createDocument(context, documentType.getSelectedKey(), selectedFile);
                            dialog.close();
                            context.getModel().refresh();
                            MessageBox.success("Document uploaded successfully.");
                        } catch (error) {
                            MessageBox.error(`Document upload failed: ${error.message}`);
                        }
                    }
                }),
                endButton: new Button({
                    text: "Cancel",
                    press: () => dialog.close()
                }),
                afterClose: () => dialog.destroy()
            });
            dialog.open();
        },
        onDownloadAuditNote: async function (context) {
            if (!context) {
                MessageBox.error("Open a Bank Guarantee request before downloading the audit note.");
                return;
            }
            try {
                await downloadAuditNoteExcel(context);
                MessageBox.success("BG Audit Note Excel download prepared.");
            } catch (error) {
                MessageBox.error(error.message);
            }
        }
    };
});
