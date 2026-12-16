sap.ui.define([
    "com/nhpc/zhriepfentrecs1/controller/BaseController",
    "sap/ui/model/Filter",
    "sap/ui/model/FilterOperator",
    "sap/ui/export/Spreadsheet",
    "com/nhpc/zhriepfentrecs1/utils/messenger",
    "com/nhpc/zhriepfentrecs1/utils/formatter",
    "sap/ui/core/BusyIndicator",
    "sap/ui/core/library",
    "sap/ui/core/Fragment"
], (BaseController, Filter, FilterOperator, Spreadsheet, messenger, Formatter, BusyIndicator, coreLibrary, Fragment) => {
    "use strict";
    const ValueState = coreLibrary.ValueState;
    return BaseController.extend("com.nhpc.zhriepfentrecs1.controller.Detail", {
        formatter: Formatter,
        onInit() {
            this.oItemsProcessor = [];
            this.getOwnerComponent().getRouter().getRoute("RouteDetail").attachPatternMatched(this._onRoutePatternMatched, this);
        },

        _onRoutePatternMatched: function (oEvent) {
            var oArgs = oEvent.getParameter("arguments");
            let sRequestNumber = oArgs.RequestNumber;
            var oViewModel = this.getView().getModel("viewModel");
            oViewModel.setProperty("/Requestnum", sRequestNumber);
            let oResourceBundle = this.getResourceBundle();
            let oModel = this.getModel();
            oViewModel.setProperty("/attachmentList", []);
            this.resetValueStates();
            if (sRequestNumber) {
                this.byId("objPageHeader").setText(oResourceBundle.getText("iepfEntitlementRecord", [sRequestNumber]));
                this.byId("objPageHeader1").setText(oResourceBundle.getText("iepfEntitlementRecord", [sRequestNumber]));
                this.getRequestData(sRequestNumber);
                this.readAttachmentsData();
            } else {
                this.byId("objPageHeader").setText(oResourceBundle.getText("createDialogTitle"));
                this.byId("objPageHeader1").setText(oResourceBundle.getText("createDialogTitle"));
                oViewModel.setProperty("/requestDetails/Status", "New");
                oViewModel.setProperty("/requestDetails/StatusText", "New");
                this.getDefaultEmployeeDetails();
            }
        },

        resetValueStates: function () {
            let oViewModel = this.getModel("viewModel");
            oViewModel.setProperty("/valueState/nameOfClaimant", ValueState.None);
            oViewModel.setProperty("/valueState/SrnOfWebIEPF5", ValueState.None);
            oViewModel.setProperty("/valueState/SRNForEVerification", ValueState.None);
            oViewModel.setProperty("/valueState/DateOfFilingOfIEPF5", ValueState.None);
            oViewModel.setProperty("/valueState/Status", ValueState.None);

            oViewModel.setProperty("/valueStateText/nameOfClaimant", "");
            oViewModel.setProperty("/valueStateText/SrnOfWebIEPF5", "");
            oViewModel.setProperty("/valueStateText/SRNForEVerification", "");
            oViewModel.setProperty("/valueStateText/DateOfFilingOfIEPF5", "");
            oViewModel.setProperty("/valueStateText/Status", "");

            // oViewModel.setProperty("/nameOfClaimant", "");
            oViewModel.setProperty("/SrnOfWebIEPF5", "");
            oViewModel.setProperty("/SRNForEVerification", "");
            oViewModel.setProperty("/DateOfFilingOfIEPF5", "");
            oViewModel.setProperty("/Status", "");
        },

        getRequestData: function (sRequestNumber) {
            let oModel = this.getModel();
            let oViewModel = this.getModel("viewModel");
            let aFilters = [
                new Filter("Requestnum", FilterOperator.EQ, sRequestNumber),
                new Filter("Accessmode", FilterOperator.EQ, "E")
            ];
            BusyIndicator.show(0);
            oModel.read("/ZHCM_ROOT_CDS_IEPF_HEAD2", {
                filters: aFilters,
                urlParameters: {
                    "$expand": "to_Dividend1,to_Dividend7,to_Share,to_Applog"
                },
                success: function (aData) {
                    if (aData.results.length > 0) {
                        let oData = aData.results[0];
                        oViewModel.setProperty("/requestDetails/EmployeeId", oData.Empid);
                        oViewModel.setProperty("/requestDetails/EmployeeName", oData.Empname);
                        oViewModel.setProperty("/requestDetails/CompanyCode", oData.Compcode);
                        oViewModel.setProperty("/requestDetails/EmployeeGrade", oData.Empgradecode);
                        oViewModel.setProperty("/requestDetails/EmployeeSubgrp", oData.Empsubgrp);
                        oViewModel.setProperty("/requestDetails/EmployeeSubgrpText", oData.Empsubgrptxt);
                        oViewModel.setProperty("/requestDetails/PersonnelSubArea", oData.Empsubarea);
                        oViewModel.setProperty("/requestDetails/PersonnelSubAreaText", oData.Empsubareatext);
                        oViewModel.setProperty("/requestDetails/Department", oData.Empdept);
                        oViewModel.setProperty("/requestDetails/PositionText", oData.Empposition);
                        oViewModel.setProperty("/requestDetails/Status", oData.Status);
                        oViewModel.setProperty("/requestDetails/StatusText", oData.Statustext);
                        oViewModel.setProperty("/selectedType", oData.Uploadtype);
                        oViewModel.setProperty("/iepfType", oData.Iepftype);
                        oViewModel.setProperty("/keyType", oData.Keytype);
                        oViewModel.setProperty("/nameOfClaimant", oData.Claimantname);
                        oViewModel.setProperty("/AuthorizationName", oData.Authorizationname);
                        oViewModel.setProperty("/SrnOfWebIEPF5", oData.Srnwebiepf5);
                        oViewModel.setProperty("/SRNForEVerification", oData.Srneverification);
                        oViewModel.setProperty("/DateOfFilingOfIEPF5", oData.Dofipf5);
                        oViewModel.setProperty("/Status", oData.Status);
                        oViewModel.setProperty("/Requestnum", oData.Requestnum);
                        if (oData.Keytype === "C") {
                            oViewModel.setProperty("/ClientID", oData.Clientid);
                            oViewModel.setProperty("/DPID", oData.Dpid);
                        } else if (oData.Keytype === "F") {
                            oViewModel.setProperty("/FolioNumber", oData.Foliono);
                        }
                        oViewModel.setProperty(
                            "/IEPF1",
                            oData.to_Dividend1?.results || []
                        );
                        oViewModel.setProperty(
                            "/IEPF7",
                            oData.to_Dividend7?.results || []
                        );
                        oViewModel.setProperty(
                            "/IEPF4",
                            oData.to_Share?.results || []
                        );
                        oViewModel.setProperty("/History", oData.to_Applog.results);
                    }
                    BusyIndicator.hide();
                },
                error: function (oError) {
                    BusyIndicator.hide();
                    console.error("Error fetching request data:", oError);
                }
            });
        },

        getDefaultEmployeeDetails: function () {
            var oModel = this.getView().getModel(),
                oViewModel = this.getView().getModel("viewModel");
            BusyIndicator.show(0);
            oModel.read("/ZHCM_CDS_IEPF_EMPLOGGEDINFO", {
                success: function (oResp) {
                    BusyIndicator.hide();
                    if (oResp.results && oResp.results.length > 0) {
                        var oViewModel = this.getView().getModel("viewModel");
                        oViewModel.setProperty("/requestDetails/EmployeeId", oResp.results[0].PERNR);
                        oViewModel.setProperty("/requestDetails/EmployeeName", oResp.results[0].ENAME);
                        oViewModel.setProperty("/requestDetails/CompanyCode", oResp.results[0].BUKRS);
                        oViewModel.setProperty("/requestDetails/EmployeeGrade", oResp.results[0].GRADE_CODE);
                        oViewModel.setProperty("/requestDetails/EmployeeSubgrp", oResp.results[0].SUB_GROUP);
                        oViewModel.setProperty("/requestDetails/EmployeeSubgrpText", oResp.results[0].SUB_GROUP_TEXT);
                        oViewModel.setProperty("/requestDetails/PersonnelSubArea", oResp.results[0].SUB_AREA);
                        oViewModel.setProperty("/requestDetails/PersonnelSubAreaText", oResp.results[0].SUB_AREA_TEXT);
                        oViewModel.setProperty("/requestDetails/Department", oResp.results[0].DEP_CODE);
                        oViewModel.setProperty("/requestDetails/PositionText", oResp.results[0].DESIG);
                    }
                }.bind(this),
                error: function (oError) {
                    BusyIndicator.hide();
                    messenger.error(JSON.parse(oError.responseText).error.message.value, function () {
                        this.getOwnerComponent().getRouter().navTo("RouteDashboard", {}, {}, true);
                    }.bind(this));
                }.bind(this)
            })
        },

        getResourceBundle: function () {
            return this.getOwnerComponent()
                .getModel("i18n")
                .getResourceBundle();
        },

        createRequestPayload: function () {
            var oViewModel = this.getView().getModel("viewModel"),
                oRequestDetails = oViewModel.getProperty("/requestDetails");
            let sType = oViewModel.getProperty("/selectedType");
            let sReqNo = oViewModel.getProperty("/Requestnum");
            let oView = this.getView();
            let aIEPF1Data = oViewModel.getProperty("/IEPF1") || [];
            let aIEPF4Data = oViewModel.getProperty("/IEPF4") || [];
            let aIEPF7Data = oViewModel.getProperty("/IEPF7") || [];
            let aIEPF1Selected = oView.byId("idIEPF1Table").getSelectedItems()
                .map(oItem => oItem.getBindingContext("viewModel").getObject());
            let aIEPF4Selected = oView.byId("idIEPF4Table").getSelectedItems()
                .map(oItem => oItem.getBindingContext("viewModel").getObject());
            let aIEPF7Selected = oView.byId("idIEPF7Table").getSelectedItems()
                .map(oItem => oItem.getBindingContext("viewModel").getObject());
            let sKeyType = oViewModel.getProperty("/keyType");

            let sIEPF1 = sReqNo ? aIEPF1Data : aIEPF1Selected;
            let sIEPF4 = sReqNo ? aIEPF4Data : aIEPF4Selected;
            let sIEPF7 = sReqNo ? aIEPF7Data : aIEPF7Selected;
            var oPayload = {
                Empid: oRequestDetails.EmployeeId,
                Empname: oRequestDetails.EmployeeName,
                Compcode: oRequestDetails.CompanyCode,
                Empgradecode: oRequestDetails.EmployeeGrade,
                Empsubgrp: oRequestDetails.EmployeeSubgrp,
                Empsubgrptxt: oRequestDetails.EmployeeSubgrpText,
                Empsubarea: oRequestDetails.PersonnelSubArea,
                Empsubareatext: oRequestDetails.PersonnelSubAreaText,
                Empdept: oRequestDetails.Department,
                Empposition: oRequestDetails.PositionText,
                Uploadtype: oViewModel.getProperty("/selectedType"),
                Keytype: oViewModel.getProperty("/keyType"),
                Claimantname: oViewModel.getProperty("/nameOfClaimant"),
                Srnwebiepf5: oViewModel.getProperty("/SrnOfWebIEPF5"),
                Srneverification: oViewModel.getProperty("/SRNForEVerification"),
                Dofipf5: oViewModel.getProperty("/DateOfFilingOfIEPF5"),
                Status: oViewModel.getProperty("/Status"),
                Remarks: oRequestDetails.Remarks,
                to_Dividend1: [],
                to_Dividend7: [],
                to_Share: []
            };
            if (sReqNo) {
                oPayload.Requestnum = sReqNo;
            } else {
                oPayload.Requestnum = "";
            }
            oPayload.to_Dividend1 = sIEPF1.map(i => ({
                Finyr: i.Finyr,
                Dividendtype: i.Dividendtype,
                Invamounttransfered: i.Invamounttransfered,
                Transid: i.Transid,
                Sno: i.Sno,
                Iepftype: i.Iepftype
            }));
            oPayload.to_Dividend7 = sIEPF7.map(i => ({
                Finyr: i.Finyr,
                Dividendtype: i.Dividendtype,
                Invamounttransfered: i.Invamounttransfered,
                Transid: i.Transid,
                Sno: i.Sno,
                Iepftype: i.Iepftype
            }));
            if (sType === "B") {
                oPayload.to_Share = sIEPF4.map(i => ({
                    Finyr: i.Finyr,
                    Invnominalvalueofshare: i.Invnominalvalueofshare,
                    Transid: i.Transid,
                    Sno: i.Sno,
                    Iepftype: i.Iepftype,
                    Dpid: i.Dpid,
                    Clientid: i.Clientid,
                    Foliono: i.Foliono,
                    Invnoofshares: i.Invnoofshares
                }));
            }
            if (sKeyType === "C") {
                oPayload.Clientid = oViewModel.getProperty("/ClientID");
                oPayload.Dpid = oViewModel.getProperty("/DPID");
            } else if (sKeyType === "F") {
                oPayload.Foliono = oViewModel.getProperty("/FolioNumber");
            }
            return oPayload;
        },

        handleSubmitBtnPress: async function (oEvent) {
            let isValid = this.validateSubmitRequestDetails();
            let oResourceBundle = this.getResourceBundle();
            if (!isValid) {
                return;
            }
            let oViewModel = this.getModel("viewModel");
            oViewModel.setProperty("/submitEnabled", "false");
            oViewModel.setProperty("/requestDetails/Remarks", "");
            if (!this._oRemarksDialog) {
                this._oRemarksDialog = await Fragment.load({
                    id: this.getView().getId(),
                    name: "com.nhpc.zhriepfentrecs1.fragments.Remarks",
                    controller: this
                });

                this.getView().addDependent(this._oRemarksDialog);
            }
            this._oRemarksDialog.open();
        },

        onDecisionSubmit: function () {
            let oModel = this.getModel();
            BusyIndicator.show(0);
            let oResourceBundle = this.getResourceBundle();
            let oPayload = this.createRequestPayload();
            let oViewModel = this.getModel("viewModel");
            let that = this;
            oModel.create("/ZHCM_ROOT_CDS_IEPF_HEAD2", oPayload, {
                success: function (oResp) {
                    this.Requestnum = oResp.Requestnum;
                    oViewModel.setProperty("/Requestnum", oResp.Requestnum)
                    that.fileUpload(oViewModel.getProperty("/attachmentList"));
                    BusyIndicator.hide();
                    this._oRemarksDialog.close();
                    messenger.success(oResourceBundle.getText("iepfRequestFinalSuccessMsg", oResp.Requestnum), () => {
                        this.getRouter().navTo("RouteDashboard", {}, {}, true);
                    });
                }.bind(this),
                error: function (oError) {
                    BusyIndicator.hide();
                    messenger.error(JSON.parse(oError.responseText).error.message.value);
                }.bind(this)
            });
        },

        onDecisionCancel: function () {
            let oViewModel = this.getModel("viewModel");
            oViewModel.setProperty("/requestDetails/Remarks", "");
            this._oRemarksDialog.close();
        },

        // handleSubmitBtnPress: function (oEvent) {
        //     var oResourceBundle = this.getResourceBundle(),
        //         sTitle = oResourceBundle.getText("CONFIRM_TITLE"),
        //         sText = oResourceBundle.getText("CONFIRM_TEXT_FINAL_REQUEST"),
        //         bProceed = this.validateSubmitRequestDetails();
        //     var oModel = this.getView().getModel();
        //     let oViewModel = this.getModel("viewModel");
        //     let that = this;
        //     if (bProceed) {
        //         messenger.confirm(sTitle, sText, "Confirm", null, function () {
        //             BusyIndicator.show(0);
        //             let oPayload = this.createRequestPayload();
        //             oModel.create("/ZHCM_ROOT_CDS_IEPF_HEAD2", oPayload, {
        //                 success: function (oResp) {
        //                     if (oResp.Requestnum) {
        //                         this.Requestnum = oResp.Requestnum;
        //                         oViewModel.setProperty("/Requestnum", oResp.Requestnum)
        //                         that.fileUpload(oViewModel.getProperty("/attachmentList"));
        //                         BusyIndicator.hide();
        //                         messenger.success(oResourceBundle.getText("iepfRequestFinalSuccessMsg", oResp.Requestnum), () => {
        //                             this.getOwnerComponent().getRouter().navTo("RouteDashboard", {}, {}, true);
        //                         });
        //                     }
        //                 }.bind(this),
        //                 error: function (oError) {
        //                     BusyIndicator.hide();
        //                     messenger.error(JSON.parse(oError.responseText).error.message.value);
        //                 }.bind(this)
        //             });
        //         }.bind(this));
        //     }
        // },

        validateSubmitRequestDetails: function () {
            var oViewModel = this.getView().getModel("viewModel"),
                oResourceBundle = this.getResourceBundle(),
                oRequestDetails = oViewModel.getProperty("/requestDetails"),
                sNameOfClaimant = oViewModel.getProperty("/nameOfClaimant"),
                sSrnOfWebIEPF5 = oViewModel.getProperty("/SrnOfWebIEPF5"),
                sSRNForEVerification = oViewModel.getProperty("/SRNForEVerification"),
                sDateOfFilingOfIEPF5 = oViewModel.getProperty("/DateOfFilingOfIEPF5"),
                sStatus = oViewModel.getProperty("/Status"),
                sType = oViewModel.getProperty("/chooseType"),
                bProceed = true,
                sMessage = "";
            let oView = this.getView();
            let sIEPF1Data = oViewModel.getProperty("/IEPF1") || [];
            let sIEPF4Data = oViewModel.getProperty("/IEPF4") || [];
            let sIEPF7Data = oViewModel.getProperty("/IEPF7") || [];
            let aIEPF1Selected = oView.byId("idIEPF1Table").getSelectedItems()
                .map(oItem => oItem.getBindingContext("viewModel").getObject());
            let aIEPF4Selected = oView.byId("idIEPF4Table").getSelectedItems()
                .map(oItem => oItem.getBindingContext("viewModel").getObject());
            let aIEPF7Selected = oView.byId("idIEPF7Table").getSelectedItems()
                .map(oItem => oItem.getBindingContext("viewModel").getObject());
            const sReqNum = oViewModel.getProperty("/Requestnum");

            let aIEPF1 = sReqNum ? sIEPF1Data : aIEPF1Selected;
            let aIEPF4 = sReqNum ? sIEPF4Data : aIEPF4Selected;
            let aIEPF7 = sReqNum ? sIEPF7Data : aIEPF7Selected;

            if (!sNameOfClaimant) {
                bProceed = false;
                oViewModel.setProperty("/valueState/nameOfClaimant", ValueState.Error);
                oViewModel.setProperty("/valueStateText/nameOfClaimant", oResourceBundle.getText("nameOfClaimantErrorMsg"));
            } else {
                oViewModel.setProperty("/valueState/nameOfClaimant", ValueState.None);
                oViewModel.setProperty("/valueStateText/nameOfClaimant", "");
            }
            if (!sSrnOfWebIEPF5) {
                bProceed = false;
                oViewModel.setProperty("/valueState/SrnOfWebIEPF5", ValueState.Error);
                oViewModel.setProperty("/valueStateText/SrnOfWebIEPF5", oResourceBundle.getText("srnOfWebIEPF5ErrorMsg"));
            } else {
                oViewModel.setProperty("/valueState/SrnOfWebIEPF5", ValueState.None);
                oViewModel.setProperty("/valueStateText/SrnOfWebIEPF5", "");
            }
            if (!sSRNForEVerification) {
                bProceed = false;
                oViewModel.setProperty("/valueState/SRNForEVerification", ValueState.Error);
                oViewModel.setProperty("/valueStateText/SRNForEVerification", oResourceBundle.getText("srnForEVerificationErrorMsg"));
            } else {
                oViewModel.setProperty("/valueState/SRNForEVerification", ValueState.None);
                oViewModel.setProperty("/valueStateText/SRNForEVerification", "");
            }
            if (!sDateOfFilingOfIEPF5) {
                bProceed = false;
                oViewModel.setProperty("/valueState/DateOfFilingOfIEPF5", ValueState.Error);
                oViewModel.setProperty("/valueStateText/DateOfFilingOfIEPF5", oResourceBundle.getText("dateOfFilingOfIEPF5ErrorMsg"));
            } else {
                oViewModel.setProperty("/valueState/DateOfFilingOfIEPF5", ValueState.None);
                oViewModel.setProperty("/valueStateText/DateOfFilingOfIEPF5", "");
            }
            if (!sStatus) {
                bProceed = false;
                oViewModel.setProperty("/valueState/Status", ValueState.Error);
                oViewModel.setProperty("/valueStateText/Status", oResourceBundle.getText("statusErrorMsg"));
            } else {
                oViewModel.setProperty("/valueState/Status", ValueState.None);
                oViewModel.setProperty("/valueStateText/Status", "");
            }
            if (!bProceed) {
                messenger.error(oResourceBundle.getText("fillAllFieldsErrorMsg"));
            } else {
                const bIEPF1Valid = sIEPF1Data.length === 0 || aIEPF1.length > 0;
                const bIEPF7Valid = sIEPF7Data.length === 0 || aIEPF7.length > 0;
                const bIEPF4Valid = sIEPF4Data.length === 0 || aIEPF4.length > 0;
                const bLineItemsValid = sType === "D"
                    ? (bIEPF1Valid && bIEPF7Valid)
                    : (bIEPF1Valid && bIEPF4Valid && bIEPF7Valid);
                if (
                    !sReqNum &&
                    !bLineItemsValid
                ) {
                    bProceed = false;
                    messenger.error(
                        oResourceBundle.getText("pleaseFillAtleastOneLineItemErrorMsg")
                    );
                } else {
                    const oAttachments = oViewModel.getProperty("/attachmentList");
                    if(oAttachments.length === 0){
                        bProceed = false;
                        messenger.error(
                        oResourceBundle.getText("attachmentMandatoryErrorMsg")
                    );
                    }
                }
            }
            return bProceed;
        },

        onIEPF1UpdateFinish: function (oEvent) {
            let oTable = oEvent.getSource();
            let iLength = oEvent.getParameter("total");
            let oResourceBundle = this.getResourceBundle();
            this.byId("idIEPF1Title").setText(oResourceBundle.getText("IEPF1", [iLength]));
        },

        onIEPF4UpdateFinish: function (oEvent) {
            let oTable = oEvent.getSource();
            let iLength = oEvent.getParameter("total");
            let oResourceBundle = this.getResourceBundle();
            this.byId("idIEPF4Title").setText(oResourceBundle.getText("IEPF4", [iLength]));
        },

        onIEPF7UpdateFinish: function (oEvent) {
            let oTable = oEvent.getSource();
            let iLength = oEvent.getParameter("total");
            let oResourceBundle = this.getResourceBundle();
            this.byId("idIEPF7Title").setText(oResourceBundle.getText("IEPF7", [iLength]));
        },

        onRemarksChange: function (oEvent) {
            let oControl = oEvent.getSource();
            let sValue = oControl.getValue();
            let oViewModel = this.getModel("viewModel");
            if (!sValue) {
                oViewModel.setProperty("/submitEnabled", "false");
            } else {
                oControl.setValueState("None");
                oControl.setValueStateText("");
                oViewModel.setProperty("/submitEnabled", "true");
            }
        }

    });
});