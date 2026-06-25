import boto3
import json
import time
from boto3.dynamodb.conditions import Attr

dynamodb = boto3.resource('dynamodb')
TABLE_NAME = "User"

def handler_verify_otp(event, context):
    try:
        body = json.loads(event.get("body", "{}"))
        email = body.get("email")
        otp_input = body.get("otp")

        if not email or not otp_input:
            return _response(400, {"error": "Email and OTP are required"})

        table = dynamodb.Table(TABLE_NAME)
        response = table.scan(FilterExpression=Attr("email").eq(email))
        items = response.get("Items", [])

        if not items:
            return _response(404, {"error": "User not found"})

        user = items[0]
        saved_otp = user.get("otp")
        timestamp = user.get("timestamp", 0)
        current_time = int(time.time())

        if current_time - timestamp > 30:
            return _response(401, {"error": "OTP expired. Please request a new one."})

        if otp_input != saved_otp:
            return _response(401, {"error": "Invalid OTP"})

        return _response(200, {"message": "OTP verified successfully"})

    except Exception as e:
        print("Error:", str(e))
        return _response(500, {"error": "Failed to verify OTP"})

def _response(status, body):
    return {
        "statusCode": status,
        "headers": {
            "Access-Control-Allow-Origin": "*",
            "Access-Control-Allow-Headers": "*"
        },
        "body": json.dumps(body)
    }
