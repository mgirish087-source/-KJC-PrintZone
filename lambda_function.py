import json
from admin_login import handle_admin_login
from verify_otp import handler_verify_otp
from otp_generation import handler_user_otp

def lambda_handler(event, context):
    print("Received event:", json.dumps(event))

    path = event.get("path", "")
    method = event.get("httpMethod", "").upper()

    print("Path:", path)
    print("Method:", method)

    if method == "OPTIONS":
        return {
            "statusCode": 200,
            "headers": {
                "Access-Control-Allow-Origin": "*",
                "Access-Control-Allow-Methods": "POST,OPTIONS",
                "Access-Control-Allow-Headers": "Content-Type"
            },
            "body": json.dumps({"message": "CORS preflight success"})
        }

    if path.rstrip("/") == "/admin-login" and method == "POST":
        return handle_admin_login(event, context)

    if path.rstrip("/") == "/send-otp" and method == "POST":
        return handler_user_otp(event, context)

    if path.rstrip("/") == "/verify-otp" and method == "POST":
        return handler_verify_otp(event, context)

    return {
        "statusCode": 404,
        "headers": {
            "Access-Control-Allow-Origin": "*"
        },
        "body": json.dumps({"error": "Route not found"})
    }
