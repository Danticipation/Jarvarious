// ✅ PRODUCTION-READY BACKEND METRICS MODULE — FULL AUTOMATION, NO PARAMETERS

import axios from 'axios';

export class CommandCenterMetrics {
  baseId = process.env.AIRTABLE_BASE_ID || process.env.COMMAND_CENTER_BASE_ID || 'appRt8V3tH4g5Z5if';
  tableId = process.env.AIRTABLE_TABLE_ID || process.env.METRICS_TABLE_ID || 'tblhxA9YOTf4ynJi2';
  integrationTestTable = process.env.INTEGRATION_TEST_TABLE_ID || 'tblvEZM0GLZP58m8m';
  localBackup: any[] = [];

  private getApiKey() {
    const key = process.env.AIRTABLE_API_KEY;
    if (!key) {
      throw new Error('AIRTABLE_API_KEY is not set');
    }
    return key;
  }

  async logMetricsAction(fields: Record<string, any>) {
    const payload = {
      records: [{ fields }]
    };

    try {
      await axios.post(
        `https://api.airtable.com/v0/${this.baseId}/${this.tableId}`,
        payload,
        {
          headers: {
            Authorization: `Bearer ${this.getApiKey()}`,
            'Content-Type': 'application/json'
          }
        }
      );
      console.log('✅ Metrics logged');
      this.localBackup.push({ ...fields });
    } catch (err) {
      console.error('❌ Failed to log metrics:', err);
    }
  }

  async logIntegrationTest(fields: Record<string, any>) {
    const payload = {
      records: [{ fields }]
    };

    try {
      await axios.post(
        `https://api.airtable.com/v0/${this.baseId}/${this.integrationTestTable}`,
        payload,
        {
          headers: {
            Authorization: `Bearer ${this.getApiKey()}`,
            'Content-Type': 'application/json'
          }
        }
      );
      console.log('📌 Integration test log sent');
    } catch (err) {
      console.error('❌ Integration test log failed:', err);
    }
  }

  getLocalBackupLog() {
    return this.localBackup;
  }
}
