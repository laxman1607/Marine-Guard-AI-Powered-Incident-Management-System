# Marine Guard Validator Testing Guide

## Overview
This guide provides instructions for testing the validator functionality in the Marine Guard application.

## Prerequisites
- Backend server running
- Frontend development server running
- User accounts with both citizen and validator roles

## Test Accounts Setup
1. Create a citizen account:
   - Email: citizen@example.com
   - Password: password123
   - Role: citizen

2. Create a validator account:
   - Email: validator@example.com  
   - Password: password123
   - Role: validator

## Testing Procedure

### Step 1: Generate Test Incidents
1. Open a terminal and navigate to the backend directory
2. Run the test incident generator script:
   ```
   python generate_test_incidents.py
   ```
3. Verify that test incidents are created successfully

### Step 2: Citizen View Testing
1. Log in to the Marine Guard application as a citizen
2. Navigate to the "My Reports" tab
3. Verify that reported incidents are displayed with "Processing" status badges
4. Click on an incident to view details
5. Verify that the incident details modal shows the correct information and images

### Step 3: Validator View Testing
1. Log out from the citizen account
2. Log in to the application as a validator
3. Verify that the validator dashboard shows all reported incidents
4. Validate an incident:
   - Find a pending incident
   - Click the "Validate" button
   - Verify that the incident status changes to "Validated"
   - Check that the incident moves to the validated incidents count

5. Reject an incident:
   - Find another pending incident
   - Click the "Reject" button
   - Verify that the incident is removed from the pending list
   
6. Mark an incident for investigation:
   - Open an incident's details
   - Click "Mark for Investigation"
   - Verify that the incident shows the "Investigating" status

7. Complete an investigation:
   - Find an incident with "Investigating" status
   - Open its details
   - Click "Complete Investigation & Validate" 
   - Verify the status changes to "Validated"

### Step 4: Verify Status Synchronization
1. Log out from the validator account
2. Log back in as the citizen
3. Check "My Reports" tab
4. Verify that the status badges reflect the changes made by the validator:
   - Validated incidents show "Validated" badge
   - Investigating incidents show "Investigating" badge

## Troubleshooting
- If incidents don't appear, check backend connectivity
- If status updates don't work, check console for API errors
- If images don't appear, verify Cloudinary configuration

## Expected Results
- Validators can see all reported incidents
- Validators can update incident status
- Citizens can see the updated status of their reports
- All status changes are persisted in the database