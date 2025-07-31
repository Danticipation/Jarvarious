# backend/utils/invoice_formatter.py

from datetime import datetime

def format_invoice(airtable_record):
    """ Converts Airtable Sales Order into QBO invoice payload """

    customer_name = airtable_record.get("👤 Client Name")
    email = airtable_record.get("📧 Client Email")
    line_items_raw = airtable_record.get("🧾 Line Items", [])

    # Build line items
    line_items = []
    for item in line_items_raw:
        line_items.append({
            "Description": item.get("Label"),
            "Amount": item.get("Price"),
            "DetailType": "SalesItemLineDetail",
            "SalesItemLineDetail": {
                "ItemRef": {
                    "value": item.get("QBO_Item_ID", "1"),  # fallback
                    "name": item.get("Label")
                }
            }
        })

    invoice_payload = {
        "CustomerRef": {
            "value": airtable_record.get("QBO_Customer_ID", "1"),
            "name": customer_name
        },
        "BillEmail": {
            "Address": email
        },
        "TxnDate": datetime.today().strftime("%Y-%m-%d"),
        "Line": line_items
    }

    return invoice_payload
