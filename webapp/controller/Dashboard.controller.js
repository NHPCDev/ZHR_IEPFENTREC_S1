sap.ui.define([
    "com/nhpc/zhriepfentrecs1/controller/BaseController",
    "sap/ui/model/Filter",
    "sap/ui/model/FilterOperator",
    "sap/ui/export/Spreadsheet",
    "sap/ui/core/Fragment",
    "sap/ui/core/ValueState",
    "com/nhpc/zhriepfentrecs1/utils/formatter",
    "com/nhpc/zhriepfentrecs1/utils/messenger",
    "sap/ui/export/library",
    "sap/m/PDFViewer"
], (BaseController, Filter, FilterOperator, Spreadsheet, Fragment, ValueState, formatter, messenger, exportLibrary, PDFViewer) => {
    "use strict";
    var EdmType = exportLibrary.EdmType;
    return BaseController.extend("com.nhpc.zhriepfentrecs1.controller.Dashboard", {
        formatter: formatter,
        onInit() {
            this._pdfViewer = new PDFViewer({ isTrustedSource: true });
        },
        onCreate: function () {
            let oViewModel = this.getModel("viewModel");
            oViewModel.setProperty("/keyType", "");
            oViewModel.setProperty("/DPID", "");
            oViewModel.setProperty("/ClientID", "");
            oViewModel.setProperty("/FolioNumber", "");
            oViewModel.setProperty("/valueState/DPID", "None");
            oViewModel.setProperty("/valueState/ClientID", "None");
            oViewModel.setProperty("/valueStateText/DPID", null);
            oViewModel.setProperty("/valueStateText/ClientID", null);
            oViewModel.setProperty("/valueStateText/FolioNumber", null);
            oViewModel.setProperty("/valueStateText/keyType", null);
            oViewModel.setProperty("/valueState/FolioNumber", "None");
            oViewModel.setProperty("/valueState/keyType", "None");
            oViewModel.setProperty("/valueState/selectedType", ValueState.None);
            oViewModel.setProperty("/valueStateText/selectedType", null);
            oViewModel.setProperty("/selectedType", null);
            // oViewModel.setProperty("/valueState/iepfType", ValueState.None);
            // oViewModel.setProperty("/valueStateText/iepfType", null);
            // oViewModel.setProperty("/iepfType", null);
            let oView = this.getView();
            if (!this.oCreateDialog) {
                this.oCreateDialog = Fragment.load({
                    id: oView.getId(),
                    name: "com.nhpc.zhriepfentrecs1.fragments.Create",
                    controller: this
                }).then(function (oDialog) {
                    oView.addDependent(oDialog);
                    oDialog.open();
                    return oDialog;
                });
            } else {
                this.oCreateDialog.then(function (oDialog) {
                    oDialog.open();
                });
            }
        },
        onCloseDialog: function () {
            this.oCreateDialog.then(function (oDialog) {
                oDialog.close();
            });
        },
        onIDSelect: function () {
            let oViewModel = this.getModel("viewModel");
            let oModel = this.getModel();
            let oResourceBundle = this.getResourceBundle();
            let that = this;
            if (!this.checkValidation()) {
                return;
            }
            let sKeyType = oViewModel.getProperty("/keyType");
            let sType = oViewModel.getProperty("/selectedType")
            let sClientID = oViewModel.getProperty("/ClientID") || "";
            let sDPID = oViewModel.getProperty("/DPID") || "";
            let sFolioNumber = oViewModel.getProperty("/FolioNumber") || "";
            let aFilters = [
                // new Filter("Uploadtype", FilterOperator.EQ, sType),
                new Filter("Accessmode", FilterOperator.EQ, "I")
            ];
            if (sKeyType === "C") {
                aFilters.push(new Filter("Dpid", FilterOperator.EQ, sDPID));
                aFilters.push(new Filter("Clientid", FilterOperator.EQ, sClientID));
            } else if (sKeyType === "F") {
                aFilters.push(new Filter("Foliono", FilterOperator.EQ, sFolioNumber));
            }
            oModel.read("/ZHCM_ROOT_CDS_IEPF_HEAD2", {
                filters: aFilters,
                urlParameters: {
                    "$expand": "to_Dividend1,to_Dividend7,to_Share"
                },
                success: function (oData) {
                    let aResults = oData.results || [];
                    if (aResults.length === 0) {
                        messenger.error(oResourceBundle.getText("noDataText"));
                        return;
                    }
                    if (aResults[0].Errorlog === "E") {
                        messenger.error(oResourceBundle.getText(aResults[0].Errormessage));
                        return;
                    }
                    let oItem = aResults[0];
                    oViewModel.setProperty("/nameOfClaimant", oItem.Claimantname);
                    oViewModel.setProperty(
                        "/IEPF1",
                        oItem.to_Dividend1?.results || []
                    );
                    oViewModel.setProperty(
                        "/IEPF7",
                        oItem.to_Dividend7?.results || []
                    );
                    if (sType === "B") {
                        oViewModel.setProperty(
                            "/IEPF4",
                            oItem.to_Share?.results || []
                        );
                    } else {
                        oViewModel.setProperty("/IEPF4", []);
                    }
                    that.getRouter().navTo("RouteDetail", {
                        RequestNumber: ""
                    });
                },
                error: function (oError) {
                    messenger.error(oResourceBundle.getText("errorFetchingData"));
                }
            });
        },
        // onIDSelect: function () {
        //     let oViewModel = this.getModel("viewModel");
        //     let oModel = this.getModel();
        //     let that = this;
        //     if (!this.checkValidation()) {
        //         return;
        //     }
        //     let sType = oViewModel.getProperty("/selectedType");
        //     let sKeyType = oViewModel.getProperty("/keyType");
        //     let sClientID = oViewModel.getProperty("/ClientID") || "";
        //     let sDPID = oViewModel.getProperty("/DPID") || "";
        //     let sFolioNumber = oViewModel.getProperty("/FolioNumber") || "";
        //     let aFilters = [
        //         new Filter("Isprocess", FilterOperator.EQ, "")
        //     ];
        //     if (sKeyType === "C") {
        //         aFilters.push(new Filter("Dpid", FilterOperator.EQ, sDPID));
        //         aFilters.push(new Filter("Clientid", FilterOperator.EQ, sClientID));
        //     } else if (sKeyType === "F") {
        //         aFilters.push(new Filter("Invfolionumber", FilterOperator.EQ, sFolioNumber));
        //     }
        //     let aEntitySets = ["/ZHCM_ROOT_CDS_IEPF_HEAD2"];
        //     let aResults = [];
        //     let iCompleted = 0;
        //     aEntitySets.forEach(function (sEntitySet) {
        //         oModel.read(sEntitySet, {
        //             filters: aFilters,
        //             success: function (oData) {
        //                 aResults = aResults.concat(oData.results || []);
        //                 iCompleted++;
        //                 if (iCompleted === aEntitySets.length) {
        //                     navigateToDetail();
        //                 }
        //             },
        //             error: function () {
        //                 iCompleted++;
        //                 if (iCompleted === aEntitySets.length) {
        //                     navigateToDetail();
        //                 }
        //             }
        //         });
        //     });

        //     function navigateToDetail() {
        //         if (aResults.length === 0) {
        //             messenger.error("No data found.");
        //             return;
        //         }
        //         oViewModel.setProperty("/requestData", aResults);
        //         that.getRouter().navTo("RouteDetail", {
        //             RequestNumber: ""
        //         });
        //     }
        // },
        checkValidation: function () {
            let sValid = true;
            let oViewModel = this.getModel("viewModel");
            let oResourceBundle = this.getResourceBundle();
            let sSelectedType = oViewModel.getProperty("/selectedType");
            let sKeyType = oViewModel.getProperty("/keyType");
            let sDPID = oViewModel.getProperty("/DPID");
            let sClientID = oViewModel.getProperty("/ClientID");
            let sFolioNumber = oViewModel.getProperty("/FolioNumber");

            if (!sSelectedType) {
                sValid = false;
                oViewModel.setProperty("/valueState/selectedType", "Error");
                oViewModel.setProperty("/valueStateText/selectedType", oResourceBundle.getText("selectedTypeErrorMsg"));
            }
            if (!sKeyType) {
                sValid = false;
                oViewModel.setProperty("/valueState/keyType", "Error");
                oViewModel.setProperty("/valueStateText/keyType", oResourceBundle.getText("selectKeyTypeErrorMsg"));
            }
            if (!sKeyType || !sSelectedType) {
                return sValid;
            }
            if ((!sClientID || !sDPID) && sKeyType === "C") {
                sValid = false;
                if (!sDPID) {
                    oViewModel.setProperty("/valueState/DPID", "Error");
                    oViewModel.setProperty("/valueStateText/DPID", oResourceBundle.getText("selectDPIDErrorMsg"));
                }
                if (!sClientID) {
                    oViewModel.setProperty("/valueState/ClientID", "Error");
                    oViewModel.setProperty("/valueStateText/ClientID", oResourceBundle.getText("selectClientIDErrorMsg"));
                }
            }
            if (!sFolioNumber && sKeyType === "F") {
                sValid = false;
                oViewModel.setProperty("/valueState/FolioNumber", "Error");
                oViewModel.setProperty("/valueStateText/FolioNumber", oResourceBundle.getText("selectFolioNumberErrorMsg"));
            }
            return sValid;
        },
        onListItemPress: function (oEvent) {
            let sReqNum = oEvent.getSource().getBindingContext().getProperty("Requestnum");
            if (sReqNum) {
                this.getRouter().navTo("RouteDetail", {
                    RequestNumber: sReqNum
                })
            }
        },
        onSearchBtn: function () {
            let oViewModel = this.getModel("viewModel");
            let sReqNum = oViewModel.getProperty("/filterData/ReqNo");
            let sType = oViewModel.getProperty("/filterData/Uploadtype");
            let sSRN = oViewModel.getProperty("/filterData/Srnwebiepf5");
            let sCreatedOn = oViewModel.getProperty("/filterData/Uploadeddate");
            let sStatus = oViewModel.getProperty("/filterData/Status");
            let oTable = this.byId("idDashboardTable");
            let oBinding = oTable.getBinding("items");
            let aFilters = [];
            if (sReqNum) {
                aFilters.push(new Filter(
                    "Requestnum",
                    FilterOperator.Contains,
                    sReqNum
                ));
            }
            if (sType) {
                aFilters.push(new Filter(
                    "Uploadtype",
                    FilterOperator.EQ,
                    sType
                ));
            }
            if (sSRN) {
                aFilters.push(new Filter(
                    "Srnwebiepf5",
                    FilterOperator.Contains,
                    sSRN
                ));
            }
            if (sCreatedOn) {
                aFilters.push(new Filter(
                    "Uploadeddate",
                    FilterOperator.EQ,
                    sCreatedOn
                ));
            }
            if (sStatus) {
                aFilters.push(new Filter(
                    "Status",
                    FilterOperator.EQ,
                    sStatus
                ));
            }
            oBinding.filter(aFilters);
        },
        onDashboardTableUpdateFinish: function (oEvent) {
            let iLength = oEvent.getParameter("total");
            let oResourceBundle = this.getResourceBundle();
            this.byId("dashBoardTitle").setText(oResourceBundle.getText("dashboardTableTitle", [iLength]));
        },
        onDownload: function () {
            var oTable = this.byId("idDashboardTable");
            var oBinding = oTable.getBinding("items");
            var aCols = this.createColumnConfig();
            var oSettings = {
                workbook: {
                    columns: aCols
                },
                dataSource: oBinding,
                fileType: "xlsx",
                fileName: this.getResourceBundle().getText("title")
            };
            var oSheet = new Spreadsheet(oSettings);
            oSheet.build()
                .finally(function () {
                    oSheet.destroy();
                });
        },
        createColumnConfig: function () {
            var aCols = [];
            aCols.push({
                label: this.getResourceBundle().getText("requestno"),
                property: "Requestnum"
            });
            aCols.push({
                label: this.getResourceBundle().getText("createdBy"),
                property: "Empid"
            });
            aCols.push({
                label: this.getResourceBundle().getText("createdByName"),
                property: "Empname"
            });
            aCols.push({
                label: this.getResourceBundle().getText("createdOn"),
                property: "Uploadeddate",
                type: EdmType.Date,
                inputFormat: "yyyymmdd",
                format: "dd.mm.yyyy"
            });
            aCols.push({
                label: this.getResourceBundle().getText("status"),
                property: "Statustext"
            });
            return aCols;
        },
        onDownloadPDF: function (oEvent) {
            var oModel = this.getModel();
            var sUrl =
                oModel.sServiceUrl +
                "/ZHCM_IEPF_IEPFDATASet('1')/$value";
            this._pdfViewer.setSource(sUrl);
            this._pdfViewer.setTitle(this.getText("attachmentTitle"));
            this._pdfViewer.open();
        },
        onDownloadConsolidatedExcel: function () {
            let oModel = this.getModel();
            let aCols = this.createColumnConsolidatedExcel();
            let oResourceBundle = this.getResourceBundle();

            oModel.read("/ZHCM_CDS_IEPF_CONSOLIDATEDRPT", {
                urlParameters: {
                    "$orderby": "Requestnum desc"
                },
                success: function (oData) {
                    let oSettings = {
                        workbook: {
                            columns: aCols
                        },
                        dataSource: oData.results,
                        fileType: "xlsx",
                        fileName: oResourceBundle.getText("consolidatedExcelDownload")
                    }
                    var oSheet = new Spreadsheet(oSettings);
                    oSheet.build()
                        .finally(function () {
                            oSheet.destroy();
                        });
                },
                error: function (oError) {
                    messenger.error(oResourceBundle.getText("errorDataNotFound"));
                }
            });
        },
        createColumnConsolidatedExcel: function () {
            let aCols = [];
            aCols.push({
                label: this.getResourceBundle().getText("requestno"),
                property: "Requestnum"
            });
            aCols.push({
                label: this.getResourceBundle().getText("keyType"),
                property: "KeytypeDesc"
            });
            aCols.push({
                label: this.getResourceBundle().getText("dpId"),
                property: "Dpid"
            });
            aCols.push({
                label: this.getResourceBundle().getText("clientID"),
                property: "Clientid"
            });
            aCols.push({
                label: this.getResourceBundle().getText("folioNumber"),
                property: "Foliono"
            });
            aCols.push({
                label: this.getResourceBundle().getText("nameOfTheClaimant"),
                property: "Claimantname"
            });
            aCols.push({
                label: this.getResourceBundle().getText("srnOfWebIEPF5"),
                property: "Srnwebiepf5"
            });
            aCols.push({
                label: this.getResourceBundle().getText("srnForEVerification"),
                property: "Srneverification"
            });
            aCols.push({
                label: this.getResourceBundle().getText("dateOfFilingOfIEPF5"),
                property: "Dofipf5",
                type: EdmType.Date,
                inputFormat: "yyyymmdd",
                format: "dd.mm.yyyy"
            });
            aCols.push({
                label: this.getResourceBundle().getText("status"),
                property: "Statustext"
            });
            aCols.push({
                label: this.getResourceBundle().getText("iepfType"),
                property: "Iepftype"
            });
            aCols.push({
                label: this.getResourceBundle().getText("dividendType"),
                property: "Dividendtypetxt"
            });
            aCols.push({
                label: this.getResourceBundle().getText("financialYear"),
                property: "Finyr"
            });
            aCols.push({
                label: this.getResourceBundle().getText("numberOfShares"),
                property: "Totalnosofshare"
            });
            aCols.push({
                label: this.getResourceBundle().getText("amount"),
                property: "Amount"
            });
            return aCols;
        }
    });
});