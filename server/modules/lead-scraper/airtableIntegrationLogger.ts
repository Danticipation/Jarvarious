<<<<<<< HEAD
// Airtable Integration Test Logger for YoBot Command Center

import {
  COMMAND_CENTER_BASE_ID,
  TABLE_NAMES,
  tableUrl,
  getApiKey,
  getAirtableApiKey
} from '@shared/airtableConfig';

const AIRTABLE_BASE_ID = COMMAND_CENTER_BASE_ID; // YoBot Command Center (Live Ops)
const INTEGRATION_TEST_LOG_TABLE = TABLE_NAMES.INTEGRATION_TEST_LOG;



interface IntegrationTestLog {
  integrationName: string;
  passOrFail: boolean;
  notes: string;
  qaOwner: string;
  outputDataPopulated: boolean;
  recordCreated: boolean;
  retryAttempted: boolean;
  moduleType: string;
  relatedScenarioLink: string;
}

export async function logIntegrationTest(testData: IntegrationTestLog): Promise<boolean> {
  const apiKey = getAirtableApiKey();
  if (!apiKey) {
    console.warn('Missing Airtable API key for integration test logging');
    return false;
  }

  try {
    const timestamp = new Date().toISOString();
    
    const response = await fetch(tableUrl(COMMAND_CENTER_BASE_ID, INTEGRATION_TEST_LOG_TABLE), {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${apiKey}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        records: [{
          fields: {
            'Integration Name': testData.integrationName,
            'Pass/Fail': testData.passOrFail ? 'Pass' : 'Fail',
            'Notes': testData.notes,
            'QA Owner': testData.qaOwner,
            'Output Data Populated': testData.outputDataPopulated,
            'Record Created': testData.recordCreated,
            'Retry Attempted': testData.retryAttempted,
            'Module Type': testData.moduleType,
            'Related Scenario Link': testData.relatedScenarioLink,
            'Test Date': timestamp,
            'Status': testData.passOrFail ? 'Completed' : 'Failed'
          }
        }]
      })
    });

    if (response.ok) {
      console.log(`Integration test logged: ${testData.integrationName} - ${testData.passOrFail ? 'PASS' : 'FAIL'}`);
      return true;
    } else {
      const errorText = await response.text();
      console.error(`Failed to log integration test: ${response.status} ${errorText}`);
      return false;
    }
  } catch (error) {
    console.error('Error logging integration test:', error);
    return false;
  }
=======
import axios from 'axios';
import { COMMAND_CENTER_BASE_ID, getAirtableApiKey } from '../../../shared/airtableConfig';

// Log events to Airtable
export async function logEventToAirtable(
  eventType: string, 
  source: string, 
  target: string, 
  status: 'SUCCESS' | 'ERROR' | 'PARTIAL', 
  details: string
): Promise<boolean> {
  try {
    const apiKey = getAirtableApiKey();
    if (!apiKey) {
      console.error('Missing Airtable API key for event logging');
      return false;
    }

    const url = `https://api.airtable.com/v0/${COMMAND_CENTER_BASE_ID}/tblEventLog`;
    const headers = {
      'Authorization': `Bearer ${apiKey}`,
      'Content-Type': 'application/json'
    };

    const payload = {
      records: [{
        fields: {
          'Event Type': eventType,
          'Source': source,
          'Target': target,
          'Status': status,
          'Details': details,
          'Timestamp': new Date().toISOString()
        }
      }]
    };

    const response = await axios.post(url, payload, { headers });
    return response.status === 200;
  } catch (error) {
    console.error('Failed to log event to Airtable:', error);
    return false;
  }
}

// Log operation for general purpose logging
export function logOperation(
  operation: string, 
  data: any, 
  result: 'success' | 'error' | 'blocked', 
  message: string
): void {
  const logEntry = {
    timestamp: new Date().toISOString(),
    operation,
    data,
    result,
    message
  };
  
  console.log(`[LOG] ${operation}: ${message}`, logEntry);
>>>>>>> dev
}