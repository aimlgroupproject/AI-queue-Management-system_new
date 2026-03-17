import requests
import os
from dotenv import load_dotenv
load_dotenv()

TOKEN_WEBHOOK    = os.getenv("N8N_TOKEN_WEBHOOK", "")
ALERT_WEBHOOK    = os.getenv("N8N_ALERT_WEBHOOK", "")
FEEDBACK_WEBHOOK = os.getenv("N8N_FEEDBACK_WEBHOOK", "")

print("=== WEBHOOK CHECK ===")
print(f"Token:    {TOKEN_WEBHOOK or 'NOT SET'}")
print(f"Alert:    {ALERT_WEBHOOK or 'NOT SET'}")
print(f"Feedback: {FEEDBACK_WEBHOOK or 'NOT SET'}")
print("====================")

def _post(url, payload):
    try:
        if not url or "placeholder" in url or url.strip() == "":
            print("[N8N] Webhook not configured - skipping")
            return
        r = requests.post(url, json=payload, timeout=6)
        print(f"[N8N] Sent - Status: {r.status_code}")
    except Exception as e:
        print(f"[N8N] Failed but app continues: {e}")

def notify_token_issued(name, phone, token, service, eta, dept_info=None):
    print(f"[DEBUG] notify_token_issued called — name:{name} phone:{phone} token:{token}")
    try:
        location = dept_info.get("location", "Main Counter") if dept_info else "Main Counter"
        print(f"[DEBUG] About to post to: {TOKEN_WEBHOOK}")
        _post(TOKEN_WEBHOOK, {
            "event":    "token_issued",
            "name":     str(name or ""),
            "phone":    str(phone or ""),
            "token":    int(token or 0),
            "service":  str(service or ""),
            "eta":      int(eta or 0),
            "location": location
        })
        print(f"[DEBUG] _post finished")
    except Exception as e:
        print(f"[DEBUG] Exception in notify_token_issued: {e}")

def notify_almost_turn(name, phone, token):
    try:
        _post(ALERT_WEBHOOK, {
            "event": "almost_turn",
            "name":  str(name or ""),
            "phone": str(phone or ""),
            "token": int(token or 0)
        })
    except Exception:
        pass

def notify_feedback_request(name, phone, token):
    try:
        _post(FEEDBACK_WEBHOOK, {
            "event": "feedback_request",
            "name":  str(name or ""),
            "phone": str(phone or ""),
            "token": int(token or 0)
        })
    except Exception:
        pass