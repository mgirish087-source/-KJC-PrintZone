import boto3
import json
import random
import time
from boto3.dynamodb.conditions import Attr

dynamodb = boto3.resource('dynamodb')
ses = boto3.client('ses', region_name='ap-south-1')

TABLE_NAME = "User"
FROM_EMAIL = "24mcaa17@kristujayanti.com"

def generate_otp():
    return ''.join([str(random.randint(0, 9)) for _ in range(6)])

def handler_user_otp(event, context):
    try:
        print("Received event:", event)
        body = json.loads(event.get("body", "{}"))
        email = body.get("email")

        if not email:
            return _response(400, {"error": "Email is required"})

        otp = generate_otp()
        timestamp = int(time.time())
        table = dynamodb.Table(TABLE_NAME)

       
        response = table.scan(
            FilterExpression=Attr("email").eq(email)
        )
        items = response.get("Items", [])
        user_exists = len(items) > 0

        if user_exists:
            user = items[0]
            user_id = user["user_Id"]
            table.update_item(
                Key={"user_Id": user_id},
                UpdateExpression="SET otp = :otp, timestamp = :ts",
                ExpressionAttributeValues={
                    ":otp": otp,
                    ":ts": timestamp
                }
            )
        else:
            
            scan_response = table.scan(ProjectionExpression="user_Id")
            existing_ids = [
                item['user_Id']
                for item in scan_response.get("Items", [])
                if item.get("user_Id", "").startswith("U")
            ]
            new_user_id = generate_next_user_id(existing_ids)

            
            table.put_item(
                Item={
                    "user_Id": new_user_id,
                    "role": "user",
                    "email": email,
                    "otp": otp,
                    "timestamp": timestamp
                }
            )

       
        ses.send_email(
            Source=FROM_EMAIL,
            Destination={"ToAddresses": [email]},
            Message={
                "Subject": {"Data": "Your OTP for KJC PrintZone"},
                "Body": {
                    "Text": {
                        "Data": f"Your OTP is: {otp}. It is valid for 30 seconds."
                    }
                }
            }
        )

        return _response(200, {"message": "OTP sent successfully"})

    except Exception as e:
        print("Error:", str(e))
        return _response(500, {"error": "Failed to send OTP"})

def generate_next_user_id(existing_ids):
    max_id = 0
    for uid in existing_ids:
        try:
            number = int(uid[1:])
            if number > max_id:
                max_id = number
        except:
            continue
    return f"U{str(max_id + 1).zfill(3)}"

def _response(status, body):
    return {
        "statusCode": status,
        "headers": {
            "Access-Control-Allow-Origin": "*",
            "Access-Control-Allow-Headers": "*"
        },
        "body": json.dumps(body)
    }
