# quickbooks.py (router)

from flask import Flask
from .qbo_invoice_trigger import qbo_invoice_trigger
from .qbo_webhook_handler import qbo_webhook_handler

app = Flask(__name__)

# Register blueprints
app.register_blueprint(qbo_invoice_trigger)
app.register_blueprint(qbo_webhook_handler)

if __name__ == '__main__':
    app.run(host='0.0.0.0', port=8081)
