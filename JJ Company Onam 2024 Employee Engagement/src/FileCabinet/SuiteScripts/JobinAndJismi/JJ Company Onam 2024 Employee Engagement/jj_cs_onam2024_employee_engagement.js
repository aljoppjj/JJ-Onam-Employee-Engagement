/**
 * @NApiVersion 2.1
 * @NScriptType ClientScript
 * @NModuleScope SameAccount
 */
define(['N/search', 'N/currentRecord', 'N/ui/dialog'],
    (search, currentRecord, dialog) => {
        
        const COMMISSION_RATE = 0.02; // 2% commission
        const SALES_YEAR = 2023;
        
        /**
         * Page Init function
         */
        const pageInit = (scriptContext) => {
            // Initialize form
        }
        
        /**
         * Field Changed function - triggers when employee is selected
         */
        const fieldChanged = (scriptContext) => {
            const currentRec = scriptContext.currentRecord;
            const fieldId = scriptContext.fieldId;
            
            if (fieldId === 'custpage_employee') {
                const employeeId = currentRec.getValue({ fieldId: 'custpage_employee' });
                
                if (employeeId) {
                    // Validate employee is active sales rep
                    validateEmployee(employeeId, currentRec);
                } else {
                    // Clear fields if no employee selected
                    currentRec.setValue({ fieldId: 'custpage_sales_2023', value: '' });
                    currentRec.setValue({ fieldId: 'custpage_commission', value: '' });
                }
            }
        }
        
        /**
         * Validate employee and calculate commission
         */
        const validateEmployee = (employeeId, currentRec) => {
            try {
                // Search for employee details and 2023 sales
                const employeeSearch = search.create({
                    type: search.Type.EMPLOYEE,
                    filters: [
                        ['internalid', 'anyof', employeeId],
                        'AND',
                        ['isinactive', 'is', 'F'], // Active employees only
                        'AND',
                        ['salesrep', 'is', 'T'] // Sales rep only
                    ],
                    columns: [
                        'entityid',
                        'salesrep'
                    ]
                });
                
                const employeeResults = employeeSearch.run().getRange({ start: 0, end: 1 });
                
                if (employeeResults.length === 0) {
                    dialog.alert({
                        title: 'Invalid Employee',
                        message: 'Selected employee is not an active sales representative.'
                    });
                    currentRec.setValue({ fieldId: 'custpage_employee', value: '' });
                    return;
                }
                
                // Get 2023 sales for the employee
                const totalSales = get2023Sales(employeeId);
                
                // Calculate commission
                const commission = totalSales * COMMISSION_RATE;
                
                // Populate fields
                currentRec.setValue({ fieldId: 'custpage_sales_2023', value: totalSales });
                currentRec.setValue({ fieldId: 'custpage_commission', value: commission });
                
            } catch (e) {
                console.error('Error validating employee', e);
                dialog.alert({
                    title: 'Error',
                    message: 'Error retrieving employee information: ' + e.message
                });
            }
        }
        
        /**
         * Get total sales for employee in 2023
         */
        const get2023Sales = (employeeId) => {
            try {
                // Search for all sales transactions in 2023
                const salesSearch = search.create({
                    type: search.Type.TRANSACTION,
                    filters: [
                        ['salesrep', 'anyof', employeeId],
                        'AND',
                        ['trandate', 'within', '1/1/2023', '12/31/2023'],
                        'AND',
                        ['type', 'anyof', 'CustInvc', 'CashSale'], // Invoices and Cash Sale
                        'AND',
                        ['mainline', 'is', 'T']
                    ],
                    columns: [
                        search.createColumn({
                            name: 'amount',
                            summary: search.Summary.SUM
                        })
                    ]
                });
                
                const results = salesSearch.run().getRange({ start: 0, end: 1 });
                
                if (results.length > 0) {
                    const totalSales = results[0].getValue({
                        name: 'amount',
                        summary: search.Summary.SUM
                    });
                    return parseFloat(totalSales) || 0;
                }
                
                return 0;
            } catch (e) {
                console.error('Error getting 2023 sales', e);
                return 0;
            }
        }
        
        /**
         * Save Record validation
         */
        const saveRecord = (scriptContext) => {
            const currentRec = scriptContext.currentRecord;
            
            const employeeId = currentRec.getValue({ fieldId: 'custpage_employee' });
            const commission = currentRec.getValue({ fieldId: 'custpage_commission' });
            
            if (!employeeId) {
                dialog.alert({
                    title: 'Validation Error',
                    message: 'Please select an employee.'
                });
                return false;
            }
            
            if (!commission || commission <= 0) {
                dialog.alert({
                    title: 'Validation Error',
                    message: 'Commission amount must be greater than zero.'
                });
                return false;
            }
            
            return true;
        }

        return {
            pageInit: pageInit,
            fieldChanged: fieldChanged,
            saveRecord: saveRecord
        }
    });
