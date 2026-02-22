import requests
import os
from dotenv import load_dotenv

load_dotenv()

TOKEN_WEBHOOK = os.getenv("N8N_TOKEN_WEBHOOK", "")
ALERT_WEBHOOK = os.getenv("N8N_ALERT_WEBHOOK", "")
FEEDBACK_WEBHOOK = os.getenv("N8N_FEEDBACK_WEBHOOK", "")


def _post(url, payload):
    try:
        if not url or "placeholder" in url or url.strip() == "":
            print("[SMS] Webhook not configured yet - skipping")
            return
        r = requests.post(url, json=payload, timeout=6)
        print("[SMS] Sent - Status: " + str(r.status_code))
    except Exception as e:
        print("[SMS] Failed but app continues normally: " + str(e))


def notify_token_issued(name, phone, token, service, eta, dept_info):
    try:
        _post(TOKEN_WEBHOOK, {
            "name": str(name or ""),
            "phone": str(phone or ""),
            "token": int(token or 0),
            "service": str(service or ""),
            "eta": int(eta or 0),
            "location": str(dept_info.get("location", "")) if dept_info else ""
        })
    except Exception:
        pass


def notify_almost_turn(name, phone, token):
    try:
        _post(ALERT_WEBHOOK, {
            "name": str(name or ""),
            "phone": str(phone or ""),
            "token": int(token or 0)
        })
    except Exception:
        pass


def notify_feedback_request(name, phone, token):
    try:
        _post(FEEDBACK_WEBHOOK, {
            "name": str(name or ""),
            "phone": str(phone or ""),
            "token": int(token or 0)
        })
    except Exception:
        pass