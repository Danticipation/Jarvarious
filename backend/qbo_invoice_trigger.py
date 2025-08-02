from flask import Blueprint, jsonify
import os
import requests
from .utils.quickbooks_utils import create_invoice_in_qbo

AIRTABLE_API_KEY = os.getenv("AIRTABLE_API_KEY")
AIRTABLE_BASE_ID = os.getenv("AIRTABLE_BASE_ID")
SLACK_WEBHOOK_URL = os.getenv("SLACK_WEBHOOK_URL")

AIRTABLE_TABLE_ID = "tblSalesOrders"
TRIGGER_FIELD = "🚀 Sync to QuickBooks"
STATUS_FIELD = "📘 QBO Sync Status"
INVOICE_ID_FIELD = "🧾 QBO Invoice ID"

qbo_invoice_trigger = Blueprint("qbo_invoice_trigger", __name__)

def get_airtable_records(table_id: str, filter_by_formula: str | None = None):
    url = f"https://api.airtable.com/v0/{AIRTABLE_BASE_ID}/{table_id}"
    headers = {"Authorization": f"Bearer {AIRTABLE_API_KEY}"}
    params = {"filterByFormula": filter_by_formula} if filter_by_formula else {}
    response = requests.get(url, headers=headers, params=params, timeout=10)
    response.raise_for_status()
    return response.json().get("records", [])

def update_airtable_record(table_id: str, record_id: str, fields: dict):
    url = f"https://api.airtable.com/v0/{AIRTABLE_BASE_ID}/{table_id}/{record_id}"
    headers = {
        "Authorization": f"Bearer {AIRTABLE_API_KEY}",
        "Content-Type": "application/json",
    }
    response = requests.patch(url, json={"fields": fields}, headers=headers, timeout=10)
    response.raise_for_status()
    return response.json()

def post_slack_message(message: str) -> None:
    if not SLACK_WEBHOOK_URL:
        return
    try:
        requests.post(SLACK_WEBHOOK_URL, json={"text": message}, timeout=5)
    except Exception:
        pass

def run_invoice_trigger() -> None:
    records = get_airtable_records(
        AIRTABLE_TABLE_ID, filter_by_formula=f"{{{TRIGGER_FIELD}}} = 1"
    )
    for record in records:
        try:
            qbo_response = create_invoice_in_qbo(record)
            invoice_id = qbo_response.get("Id")
            update_airtable_record(
                AIRTABLE_TABLE_ID,
                record["id"],
                {
                    STATUS_FIELD: "✅ Synced",
                    INVOICE_ID_FIELD: invoice_id,
                    TRIGGER_FIELD: False,
                },
            )
            post_slack_message(
                f"✅ QBO Invoice Created for *{record['fields'].get('🏢 Company', 'Unknown')}* — ID: `{invoice_id}`"
            )
        except Exception as e:
            update_airtable_record(
                AIRTABLE_TABLE_ID,
                record["id"],
                {STATUS_FIELD: f"❌ Failed: {str(e)}"},
            )
            post_slack_message(
                f"🚨 QBO Sync FAILED for *{record['fields'].get('🏢 Company', 'Unknown')}* — `{str(e)}`"
            )

@qbo_invoice_trigger.route("/trigger-qbo-invoices", methods=["POST"])
def trigger_qbo_invoices():
    run_invoice_trigger()
    return jsonify({"status": "ok"})
