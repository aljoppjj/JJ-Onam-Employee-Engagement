/**
 * @NApiVersion 2.1
 * @NScriptType Suitelet
 * @NModuleScope SameAccount
 */
define(['N/ui/serverWidget', 'N/search', 'N/record', 'N/log'],
    (serverWidget, search, record, log) => {
        
        const COMMISSION_RATE = 0.02; // 2% commission
        const SALES_YEAR = 2023;
        
        /**
         * Defines the Suitelet script trigger point.
         * @param {Object} scriptContext
         * @param {ServerRequest} scriptContext.request - Incoming request
         * @param {ServerResponse} scriptContext.response - Suitelet response
         */
        const onRequest = (scriptContext) => {
            if (scriptContext.request.method === 'GET') {
                displayForm(scriptContext);
            } else {
                handleFormSubmission(scriptContext);
            }
        }
        
        /**
         * Display the commission calculator form
         */
        const displayForm = (scriptContext) => {
            const form = serverWidget.createForm({
                title: 'J&J Onam 2024 Employee Commission Calculator'
            });
            
            // Add employee selection field
            const employeeField = form.addField({
                id: 'custpage_employee',
                type: serverWidget.FieldType.SELECT,
                label: 'Employee',
                source: 'employee'
            });
            employeeField.isMandatory = true;
            
            // Add filter to show only active sales reps
            employeeField.addSelectOption({
                value: '',
                text: '-- Select Employee --'
            });
            
            // Add 2023 sales field (read-only, populated via client script)
            form.addField({
                id: 'custpage_sales_2023',
                type: serverWidget.FieldType.CURRENCY,
                label: '2023 Total Sales'
            }).updateDisplayType({
                displayType: serverWidget.FieldDisplayType.INLINE
            });
            
            // Add calculated commission field (editable)
            form.addField({
                id: 'custpage_commission',
                type: serverWidget.FieldType.CURRENCY,
                label: 'Commission Amount (2%)'
            }).isMandatory = true;
            
            // Add submit button
            form.addSubmitButton({
                label: 'Calculate & Save Commission'
            });
            
            // Add client script
            form.clientScriptModulePath = './jj_cs_onam2024_employee_engagement.js';
            
            scriptContext.response.writePage(form);
        }
        
        /**
         * Handle form submission
         */
        const handleFormSubmission = (scriptContext) => {
            try {
                const request = scriptContext.request;
                const employeeId = request.parameters.custpage_employee;
                const commissionAmount = parseFloat(request.parameters.custpage_commission);
                
                if (!employeeId || !commissionAmount) {
                    throw new Error('Employee and Commission Amount are required');
                }
                
                // Check if employee commission record already exist
                const existingRecordId = findExistingCommissionRecord(employeeId);
                
                let commissionRecordId;
                if (existingRecordId) {
                    // Update existing record
                    commissionRecordId = updateCommissionRecord(existingRecordId, commissionAmount);
                    log.audit('Commission Updated', `Updated commission record ${commissionRecordId} for employee ${employeeId}`);
                } else {
                    // Create new record
                    commissionRecordId = createCommissionRecord(employeeId, commissionAmount);
                    log.audit('Commission Created', `Created commission record ${commissionRecordId} for employee ${employeeId}`);
                }
                
                // Handle expense report
                const expenseReportId = handleExpenseReport(employeeId, commissionAmount, commissionRecordId);
                
                // Update commission record with expense report reference
                record.submitFields({
                    type: 'customrecord_employee_commission', // Update with actual custom record ID
                    id: commissionRecordId,
                    values: {
                        'custrecord_expense_report_ref': expenseReportId // Update with actual field ID
                    }
                });
                
                // Redirect to success page
                const form = serverWidget.createForm({
                    title: 'Commission Saved Successfully'
                });
                
                form.addPageInitMessage({
                    type: serverWidget.MessageType.CONFIRMATION,
                    title: 'Success',
                    message: `Commission record saved successfully. Commission Record ID: ${commissionRecordId}, Expense Report ID: ${expenseReportId}`
                });
                
                form.addButton({
                    id: 'custpage_back',
                    label: 'Calculate Another Commission',
                    functionName: 'window.history.back()'
                });
                
                scriptContext.response.writePage(form);
                
            } catch (e) {
                log.error('Error in handleFormSubmission', e.message);
                throw e;
            }
        }
        
        /**
         * Find existing commission record for employee
         */
        const findExistingCommissionRecord = (employeeId) => {
            try {
                const commissionSearch = search.create({
                    type: 'customrecord_employee_commission', // Update with actual custom record ID
                    filters: [
                        ['custrecord_employee', 'anyof', employeeId], // Update with actual field ID
                        'AND',
                        ['custrecord_commission_year', 'is', SALES_YEAR] // Update with actual field ID
                    ],
                    columns: ['internalid']
                });
                
                const results = commissionSearch.run().getRange({ start: 0, end: 1 });
                return results.length > 0 ? results[0].id : null;
            } catch (e) {
                log.error('Error finding existing commission record', e.message);
                return null;
            }
        }
        
        /**
         * Create new commission record
         */
        const createCommissionRecord = (employeeId, commissionAmount) => {
            const commissionRecord = record.create({
                type: 'customrecord_employee_commission' // Update with actual custom record ID
            });
            
            commissionRecord.setValue({
                fieldId: 'custrecord_employee', // Update with actual field ID
                value: employeeId
            });
            
            commissionRecord.setValue({
                fieldId: 'custrecord_commission_amount', // Update with actual field ID
                value: commissionAmount
            });
            
            commissionRecord.setValue({
                fieldId: 'custrecord_commission_year', // Update with actual field ID
                value: SALES_YEAR
            });
            
            return commissionRecord.save();
        }
        
        /**
         * Update existing commission record
         */
        const updateCommissionRecord = (recordId, commissionAmount) => {
            record.submitFields({
                type: 'customrecord_employee_commission', // Update with actual custom record ID
                id: recordId,
                values: {
                    'custrecord_commission_amount': commissionAmount // Update with actual field ID
                }
            });
            
            return recordId;
        }
        
        /**
         * Handle expense report creation/update
         */
        const handleExpenseReport = (employeeId, commissionAmount, commissionRecordId) => {
            // Check if expense report already exists for this employee
            const existingExpenseId = findExistingExpenseReport(employeeId);
            
            if (existingExpenseId) {
                // Update existing expense report
                updateExpenseReport(existingExpenseId, commissionAmount);
                return existingExpenseId;
            } else {
                // Create new expense report
                return createExpenseReport(employeeId, commissionAmount);
            }
        }
        
        /**
         * Find existing expense report for employee
         */
        const findExistingExpenseReport = (employeeId) => {
            try {
                const expenseSearch = search.create({
                    type: search.Type.EXPENSE_REPORT,
                    filters: [
                        ['entity', 'anyof', employeeId],
                        'AND',
                        ['memo', 'contains', 'Onam 2024 Commission']
                    ],
                    columns: ['internalid']
                });
                
                const results = expenseSearch.run().getRange({ start: 0, end: 1 });
                return results.length > 0 ? results[0].id : null;
            } catch (e) {
                log.error('Error finding existing expense report', e.message);
                return null;
            }
        }
        
        /**
         * Create expense report
         */
        const createExpenseReport = (employeeId, commissionAmount) => {
            const expenseReport = record.create({
                type: record.Type.EXPENSE_REPORT
            });
            
            expenseReport.setValue({
                fieldId: 'entity',
                value: employeeId
            });
            
            expenseReport.setValue({
                fieldId: 'memo',
                value: 'Onam 2024 Commission - Employee Engagement'
            });
            
            // Add expense line
            expenseReport.setSublistValue({
                sublistId: 'expense',
                fieldId: 'category',
                line: 0,
                value: 1 // Update with actual expense category ID
            });
            
            expenseReport.setSublistValue({
                sublistId: 'expense',
                fieldId: 'amount',
                line: 0,
                value: commissionAmount
            });
            
            expenseReport.setSublistValue({
                sublistId: 'expense',
                fieldId: 'account',
                line: 0,
                value: 1 // Update with actual GL account ID for commission expense
            });
            
            expenseReport.setSublistValue({
                sublistId: 'expense',
                fieldId: 'memo',
                line: 0,
                value: 'Onam 2024 Employee Commission'
            });
            
            return expenseReport.save();
        }
        
        /**
         * Update expense report
         */
        const updateExpenseReport = (expenseId, commissionAmount) => {
            const expenseReport = record.load({
                type: record.Type.EXPENSE_REPORT,
                id: expenseId
            });
            
            // Update the first expense line
            expenseReport.setSublistValue({
                sublistId: 'expense',
                fieldId: 'amount',
                line: 0,
                value: commissionAmount
            });
            
            expenseReport.save();
        }

        return { onRequest }
    });
