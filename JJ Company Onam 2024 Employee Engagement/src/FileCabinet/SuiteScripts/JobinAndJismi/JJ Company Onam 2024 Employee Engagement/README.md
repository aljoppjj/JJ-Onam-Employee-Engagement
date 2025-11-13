# J&J Onam 2024 Employee Commission Calculator

## Overview
This Suitelet calculates and manages 2% commission for active sales representatives based on their 2023 sales performance.

## Files
- `jj_sl_onam2024_employee_engagement.js` - Suitelet (server-side)
- `jj_cs_onam2024_employee_engagement.js` - Client Script

## Prerequisites

### 1. Custom Record: Employee Commission
Create a custom record type with the following fields:
- **Record Type ID**: `customrecord_employee_commission`
- **Fields**:
  - `custrecord_employee` (List/Record: Employee) - The employe
  - `custrecord_commission_amount` (Currency) - Commission amount
  - `custrecord_commission_year` (Integer) - Year (2023)
  - `custrecord_expense_report_ref` (List/Record: Expense Report) - Reference to expense report

### 2. GL Account & Expense Category
- Set up a GL account for commission expenses
- Create an expense category for "Employee Commission"
- Update the script with actual IDs:
  - Line 217: `value: 1` - Replace with expense category ID
  - Line 224: `value: 1` - Replace with GL account ID

## Features

### Eligibility Criteria
- Employee must be an active sales representative
- Automatically validated when employee is selected

### Commission Calculation
1. Select an employee from the dropdown
2. System automatically:
   - Validates employee is active sales rep
   - Retrieves total 2023 sales
   - Calculates 2% commission
3. Commission amount is editable before submission

### Record Management
- **Employee Commission Record**:
  - Creates new record if none exists
  - Updates existing record if found
  
- **Expense Report**:
  - Creates one expense report per employee
  - Updates existing expense report if found
  - Links expense report to commission record

## Deployment

### 1. Upload Scripts
Upload both JavaScript files to the File Cabinet

### 2. Create Script Records

#### Suitelet Script
- Script Type: Suitelet
- Script File: `jj_sl_onam2024_employee_engagement.js`
- Deployments: Create deployment with public access

#### Client Script
- Script Type: Client Script
- Script File: `jj_cs_onam2024_employee_engagement.js`
- Note: This is referenced by the Suitelet, no separate deployment needed

### 3. Update Script IDs
Replace placeholder IDs in the code:
- Custom record type ID (multiple locations)
- Custom field IDs (multiple locations)
- GL account ID (line 224)
- Expense category ID (line 217)

## Usage
1. Navigate to the Suitelet URL
2. Select an eligible employee
3. Review auto-calculated commission (editable)
4. Click "Calculate & Save Commission"
5. System creates/updates commission and expense records

## Notes
- Commission rate: 2% (configurable via COMMISSION_RATE constant)
- Sales year: 2023 (configurable via SALES_YEAR constant)
- One commission record per employee per year
- One expense report per employee
