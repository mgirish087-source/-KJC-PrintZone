import boto3
import json
import time
import hashlib
from boto3.dynamodb.conditions import Attr

dynamodb = boto3.resource('dynamodb')
TABLE_NAME = "User"

def handler_verify_otp_and_update(event, context):
    try:
        body = json.loads(event.get("body", "{}"))
        email = body.get("email")
        otp_input = body.get("otp")
        new_password = body.get("newPassword")

        if not email or not otp_input:
            return _response(400, {"error": "Email, OTP are required"})

        table = dynamodb.Table(TABLE_NAME)
        response = table.scan(FilterExpression=Attr("email").eq(email))
        items = response.get("Items", [])

        if not items:
            return _response(404, {"error": "Email not found"})

        user = items[0]
        user_id = user["user_Id"]
        role = user.get("role")
        # stored_otp = user.get("otp")
        # stored_ts = user.get("timestamp", 0)

        # if int(time.time()) - stored_ts > 60:
        #     return _response(403, {"error": "OTP expired"})

        # if otp_input != stored_otp:
        #     return _response(403, {"error": "Invalid OTP"})

    
        hashed_pw = hashlib.sha256(new_password.encode()).hexdigest()

        
        table.update_item(
            Key={"user_Id": user_id, "role": role},
            UpdateExpression="SET password = :pw REMOVE otp, #ts",
            ExpressionAttributeValues={":pw": hashed_pw},
            ExpressionAttributeNames={"#ts": "timestamp"}
        )

        return _response(200, {"message": "Password updated successfully"})

    except Exception as e:
        print("Error:", str(e))
        return _response(500, {"error": "Failed to update password"})

def _response(status, body):
    return {
        "statusCode": status,
        "headers": {
            "Access-Control-Allow-Origin": "*",
            "Access-Control-Allow-Headers": "*"
        },
        "body": json.dumps(body)
    }
