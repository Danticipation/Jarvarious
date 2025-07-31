import sys
import os
sys.path.append(os.path.join(os.path.dirname(__file__), 'utils'))

from quickbooks_utils import create_invoice_in_qbo
import requests

# Environment variables
AIRTABLE_API_KEY = os.getenv('AIRTABLE_API_KEY')
AIRTABLE_BASE_ID = os.getenv('AIRTABLE_BASE_ID')
SLACK_WEBHOOK_URL = os.getenv('SLACK_WEBHOOK_URL')

AIRTABLE_TABLE_ID = "tblSalesOrders"
TRIGGER_FIELD = "🚀 Sync to QuickBooks"
STATUS_FIELD = "📘 QBO Sync Status"
INVOICE_ID_FIELD = "🧾 QBO Invoice ID"

def get_airtable_records(table_id, filter_by_formula=None):
    url = f"https://api.airtable.com/v0/{AIRTABLE_BASE_ID}/{table_id}"
    headers = {"Authorization": f"Bearer {AIRTABLE_API_KEY}"}
    params = {"filterByFormula": filter_by_formula} if filter_by_formula else {}
    response = requests.get(url, headers=headers, params=params)
    response.raise_for_status()
    return response.json().get("records", [])

def update_airtable_record(table_id, record_id, fields):
    url = f"https://api.airtable.com/v0/{AIRTABLE_BASE_ID}/{table_id}/{record_id}"
    headers = {"Authorization": f"Bearer {AIRTABLE_API_KEY}", "Content-Type": "application/json"}
    response = requests.patch(url, json={"fields": fields}, headers=headers)
    response.raise_for_status()
    return response.json()

def post_slack_message(message):
    try:
        requests.post(SLACK_WEBHOOK_URL, json={"text": message})
    except:
        pass

def run_invoice_trigger():
    records = get_airtable_records(AIRTABLE_TABLE_ID, filter_by_formula=f"{{{TRIGGER_FIELD}}} = 1")

    for record in records:
        try:
            qbo_response = create_invoice_in_qbo(record)
            invoice_id = qbo_response.get("Id")

            update_airtable_record(AIRTABLE_TABLE_ID, record["id"], {
                STATUS_FIELD: "✅ Synced",
                INVOICE_ID_FIELD: invoice_id,
                TRIGGER_FIELD: False
            })

            post_slack_message(
                f"✅ QBO Invoice Created for *{record['fields'].get('🏢 Company', 'Unknown')}* — ID: `{invoice_id}`"
            )

        except Exception as e:
            update_airtable_record(AIRTABLE_TABLE_ID, record["id"], {
                STATUS_FIELD: f"❌ Failed: {str(e)}"
            })
            post_slack_message(
                f"🚨 QBO Sync FAILED for *{record['fields'].get('🏢 Company', 'Unknown')}* — `{str(e)}`"
            )