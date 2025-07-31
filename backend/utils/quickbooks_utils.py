import requests
import os
from typing import Dict, Any, List

QBO_BASE_URL = "https://quickbooks.api.intuit.com"
QBO_REALM_ID = os.getenv('QBO_REALM_ID')
QBO_ACCESS_TOKEN = os.getenv('QBO_ACCESS_TOKEN')


def create_invoice_in_qbo(record: Dict[str, Any]) -> Dict[str, Any]:
    """Create invoice in QuickBooks Online"""
    url = f"{QBO_BASE_URL}/v3/company/{QBO_REALM_ID}/invoice"
    headers = {
        "Authorization": f"Bearer {QBO_ACCESS_TOKEN}",
        "Content-Type": "application/json"
    }
    
    invoice_data = build_invoice_payload(record)
    response = requests.post(url, json=invoice_data, headers=headers)
    response.raise_for_status()
    return response.json().get("QueryResponse", {}).get("Invoice", [{}])[0]


def get_report(report_type: str) -> bytes:
    """Get QuickBooks report"""
    url = f"{QBO_BASE_URL}/v3/company/{QBO_REALM_ID}/reports/{report_type}?minorversion=65"
    headers = {"Authorization": f"Bearer {QBO_ACCESS_TOKEN}"}
    response = requests.get(url, headers=headers)
    response.raise_for_status()
    return response.content


def get_recent_transactions() -> List[Dict[str, Any]]:
    """Get recent transactions from QuickBooks"""
    url = f"{QBO_BASE_URL}/v3/company/{QBO_REALM_ID}/query"
    headers = {
        "Authorization": f"Bearer {QBO_ACCESS_TOKEN}",
        "Content-Type": "application/text"
    }
    query = "SELECT * FROM Invoice STARTPOSITION 1 MAXRESULTS 25"
    response = requests.post(url, data=query, headers=headers)
    response.raise_for_status()
    return response.json().get("QueryResponse", {}).get("Invoice", [])


def build_invoice_payload(record: Dict[str, Any]) -> Dict[str, Any]:
    """Build invoice payload for QuickBooks API"""
    return {
        "CustomerRef": {"value": record['fields'].get("🔗 QBO Customer ID", "1")},
        "Line": [{
            "Amount": float(record['fields'].get("💸 Total", 0)),
            "DetailType": "SalesItemLineDetail",
            "SalesItemLineDetail": {
                "ItemRef": {"value": "1", "name": "YoBot Service"}
            }
        }]
    }