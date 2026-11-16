sap.ui.define([
    "sap/m/Button",
    "sap/m/CheckBox",
    "sap/m/Dialog",
    "sap/m/Input",
    "sap/m/Label",
    "sap/m/MessageBox",
    "sap/m/Select",
    "sap/m/Title",
    "sap/m/VBox",
    "sap/ui/core/Item"
], function (Button, CheckBox, Dialog, Input, Label, MessageBox, Select, Title, VBox, Item) {
    "use strict";

    let createDialog;

    const fetchJson = async (url, options) => {
        const response = await fetch(url, options);
        if (!response.ok) {
            const body = await response.json().catch(() => ({}));
            throw new Error(body.error?.message || `Request failed (${response.status})`);
        }
        return response.status === 204 ? {} : response.json();
    };

    const loadChoices = async (path, displayProperties) => {
        const result = await fetchJson(`/bg/${path}?$select=ID,${displayProperties.join(",")}&$top=100`);
        return result.value.map((row) => ({
            key: row.ID,
            text: displayProperties.map((property) => row[property]).filter(Boolean).join(" - ")
        }));
    };

    const addSection = (items, title) => items.push(new Title({ text: title, level: "H4" }));

    const addInput = (items, fields, name, label, options) => {
        const settings = options || {};
        const control = new Input({
            type: settings.type || "Text",
            value: settings.value || "",
            required: Boolean(settings.required),
            width: "100%"
        });
        fields[name] = control;
        items.push(new Label({ text: label, required: Boolean(settings.required) }), control);
    };

    const addSelect = (items, fields, name, label, choices, required, selectedKey) => {
        const control = new Select({
            width: "100%",
            required: Boolean(required),
            selectedKey: selectedKey || "",
            items: choices.map((choice) => new Item({ key: choice.key, text: choice.text }))
        });
        fields[name] = control;
        items.push(new Label({ text: label, required: Boolean(required) }), control);
    };

    const addCheckBox = (items, fields, name, label) => {
        const control = new CheckBox({ text: label });
        fields[name] = control;
        items.push(control);
    };

    const getControlValue = (control) => {
        if (control.isA("sap.m.Select")) {
            return control.getSelectedKey();
        }
        if (control.isA("sap.m.CheckBox")) {
            return control.getSelected();
        }
        return control.getValue();
    };

    const submitRequest = async (fields, dialog) => {
        const requiredFields = [
            "companyCode_ID", "plant_ID", "vertical_ID", "bgType_ID", "eBGOrPhysical",
            "nameOfWork", "bgAmount", "requiredDate", "validityYears", "beneficiaryName"
        ];
        const missing = requiredFields.some((name) => {
            const control = fields[name];
            const value = getControlValue(control);
            return !String(value || "").trim();
        });

        if (missing) {
            MessageBox.error("Complete all required fields before submitting.");
            return;
        }

        const payload = {};
        Object.entries(fields).forEach(([name, control]) => {
            const value = getControlValue(control);
            if (value !== "") {
                payload[name] = control.isA("sap.m.Input") && control.getType() === "Number"
                    ? Number(value)
                    : value;
            }
        });

        try {
            const tokenResponse = await fetch("/bg/", { headers: { "X-CSRF-Token": "Fetch" } });
            const csrfToken = tokenResponse.headers.get("X-CSRF-Token");
            await fetchJson("/bg/BGRequests", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    "OData-Version": "4.0",
                    ...(csrfToken ? { "X-CSRF-Token": csrfToken } : {})
                },
                body: JSON.stringify(payload)
            });
            dialog.close();
            MessageBox.success(
                "Draft created. Open the request, upload the required documents in Documents, then choose Submit BG.",
                { onClose: () => location.reload() }
            );
        } catch (error) {
            MessageBox.error(`Request could not be submitted: ${error.message}`);
        }
    };

    return {
        onCreate: async function () {
            if (createDialog) {
                createDialog.open();
                return;
            }

            try {
                const [companyCodes, plants, verticals, bgTypes, houseBanks] = await Promise.all([
                    loadChoices("CompanyCodes", ["code", "name"]),
                    loadChoices("Plants", ["code", "name"]),
                    loadChoices("Verticals", ["code", "name"]),
                    loadChoices("BGTypes", ["code", "name"]),
                    loadChoices("HouseBanks", ["houseBankId", "description"])
                ]);
                const fields = {};
                const items = [];

                addSection(items, "BG Request");
                addSelect(items, fields, "eBGOrPhysical", "BG Category", [
                    { key: "Physical", text: "Physical" },
                    { key: "eBG", text: "eBG" }
                ], true, "Physical");
                addSelect(items, fields, "counterpartyType", "Customer / Vendor", [
                    { key: "Customer", text: "Customer" },
                    { key: "Vendor", text: "Vendor" }
                ], true, "Customer");
                addInput(items, fields, "counterpartyCode", "Customer / Vendor Code");
                addInput(items, fields, "counterpartyName", "Customer / Vendor Name");
                addInput(items, fields, "salesOrderNumber", "SO No.");

                addSection(items, "Bank Guarantee");
                addSelect(items, fields, "companyCode_ID", "Company Code", companyCodes, true);
                addSelect(items, fields, "bgType_ID", "BG Type", bgTypes, true);
                addInput(items, fields, "externalBGNumber", "External BG No.");
                addSelect(items, fields, "plant_ID", "Plant", plants, true);
                addInput(items, fields, "profitCenter", "Profit Center");
                addSelect(items, fields, "vertical_ID", "Vertical", verticals, true);
                addInput(items, fields, "nameOf", "Name Of");
                addInput(items, fields, "bgAmount", "BG Amount", { type: "Number", required: true });
                addInput(items, fields, "bgCurrency", "Currency", { value: "INR" });
                addInput(items, fields, "tenderDocumentFee", "Tender / Document Fee", { type: "Number", value: "0" });
                addInput(items, fields, "validityYears", "BG Period - Years", { type: "Number", value: "1", required: true });
                addInput(items, fields, "validityMonths", "BG Period - Months", { type: "Number", value: "0" });
                addInput(items, fields, "marginMoney", "Margin Money", { type: "Number" });
                addInput(items, fields, "commissionAmount", "Commission Amount", { type: "Number" });
                addInput(items, fields, "lossOfInterestPercent", "Loss of Interest %", { type: "Number" });
                addInput(items, fields, "costToCompany", "Cost to Company", { type: "Number" });
                addInput(items, fields, "projectCost", "Project Cost", { type: "Number" });

                addSection(items, "Beneficiary Bank Details For SFMS");
                addInput(items, fields, "beneficiaryBankName", "Name of Bank");
                addInput(items, fields, "beneficiaryBankAddress", "Address");
                addInput(items, fields, "beneficiaryBankIfsc", "IFSC Code");
                addCheckBox(items, fields, "sfmsAdviceRequired", "SFMS advice required");
                addCheckBox(items, fields, "bgFormatSoftCopy", "Customer provides BG format (upload required)");
                addCheckBox(items, fields, "poTenderDocument", "PO / Tender Document");
                addCheckBox(items, fields, "letterOfAwardReceived", "Letter of Award Received");
                addCheckBox(items, fields, "otherDocument", "Other Document");
                addCheckBox(items, fields, "externalBGCopy", "External BG Copy");
                addCheckBox(items, fields, "beneficiaryLetter", "Beneficiary Letter");
                addInput(items, fields, "beneficiaryEntityPanUin", "Entity PAN/UIN");
                addInput(items, fields, "beneficiaryEntityName", "Entity Name");
                addInput(items, fields, "beneficiaryEntityEmail", "Entity Email ID");

                addSection(items, "Project");
                addInput(items, fields, "beneficiaryName", "Beneficiary Name & Address", { required: true });
                addInput(items, fields, "beneficiaryAddress", "Beneficiary Address");
                addInput(items, fields, "nameOfWork", "Name of Work", { required: true });
                addInput(items, fields, "exchangeRate", "Exchange Rate", { type: "Number", value: "1" });
                addInput(items, fields, "requiredDate", "Required Date", { type: "Date", required: true });
                addInput(items, fields, "reasonForAmendment", "Reason for Amendment");
                addInput(items, fields, "reasonForExtension", "Reason for Extension");
                addInput(items, fields, "extendedValidityYears", "Extended Validity Period - Years", { type: "Number" });
                addInput(items, fields, "extendedValidityMonths", "Extended Validity Period - Months", { type: "Number" });
                addInput(items, fields, "claimPeriodYears", "Claim Period - Years", { type: "Number", value: "0" });
                addInput(items, fields, "claimPeriodMonths", "Claim Period - Months", { type: "Number", value: "0" });

                addSection(items, "Finance Section - Bank Details");
                addSelect(items, fields, "houseBank_ID", "House Bank", [{ key: "", text: "" }, ...houseBanks]);
                addInput(items, fields, "bgAvailableLimit", "BG Available Limit", { type: "Number" });
                addInput(items, fields, "commissionRate", "Commission %", { type: "Number" });
                addInput(items, fields, "fixedCharges", "Fixed Charges", { type: "Number" });
                addInput(items, fields, "bankCommission", "Bank Commission", { type: "Number" });
                addInput(items, fields, "gstPercent", "GST %", { type: "Number" });
                addInput(items, fields, "marginPercent", "Margin %", { type: "Number" });
                addInput(items, fields, "fromDate", "From Date", { type: "Date" });
                addInput(items, fields, "validityDate", "Validity Date", { type: "Date" });
                addInput(items, fields, "claimDate", "Claim Date", { type: "Date" });
                addInput(items, fields, "marginAmount", "Margin Amount", { type: "Number" });
                addInput(items, fields, "expectedReleasePeriod", "Expected Release Period");
                addInput(items, fields, "actualCharges", "Actual Charges", { type: "Number" });
                addInput(items, fields, "bankCharges", "Bank Charges", { type: "Number" });
                addInput(items, fields, "completionDate", "Completion Date", { type: "Date" });
                addInput(items, fields, "closeReason", "Close Reason");
                addInput(items, fields, "otherClosureReason", "Other Closure Reason");
                addInput(items, fields, "closeCharges", "Close Charges", { type: "Number" });
                addCheckBox(items, fields, "completionDocumentAttached", "Completion Document Attachment");

                createDialog = new Dialog({
                    title: "Create Bank Guarantee Request",
                    contentWidth: "38rem",
                    contentHeight: "70%",
                    verticalScrolling: true,
                    content: [new VBox({ items, width: "100%" })],
                    beginButton: new Button({
                        text: "Create Draft",
                        type: "Emphasized",
                        press: () => submitRequest(fields, createDialog)
                    }),
                    endButton: new Button({
                        text: "Cancel",
                        press: () => createDialog.close()
                    }),
                    afterClose: () => {
                        createDialog.destroy();
                        createDialog = null;
                    }
                });
                createDialog.open();
            } catch (error) {
                MessageBox.error(`Unable to load Bank Guarantee form data: ${error.message}`);
            }
        }
    };
});
