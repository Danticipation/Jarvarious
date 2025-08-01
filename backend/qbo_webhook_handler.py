from flask import Blueprint, request, jsonify
import os
import requests

SLACK_WEBHOOK_URL = os.getenv("SLACK_WEBHOOK_URL")

qbo_webhook_handler = Blueprint("qbo_webhook_handler", __name__)

@qbo_webhook_handler.route("/qbo/webhook", methods=["POST"])
def handle_qbo_webhook():
    data = request.json or {}
    if SLACK_WEBHOOK_URL:
        try:
            requests.post(SLACK_WEBHOOK_URL, json={"text": f"QBO Webhook: {data}"}, timeout=5)
        except Exception:
            pass
    return jsonify({"received": True})
