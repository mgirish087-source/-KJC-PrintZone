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

def handler_forgot_password(event, context):
    try:
        body = json.loads(event.get("body", "{}"))
        email = body.get("email")

        if not email:
            return _response(400, {"error": "Email is required"})

        table = dynamodb.Table(TABLE_NAME)
        response = table.scan(FilterExpression=Attr("email").eq(email))
        items = response.get("Items", [])

        if not items:
            return _response(404, {"error": "Email not found"})

        user = items[0]
        user_id = user.get("user_Id")
        role = user.get("role")
        otp = generate_otp()
        timestamp = int(time.time())

        table.update_item(
            Key={"user_Id": user_id, "role": role},
            UpdateExpression="SET otp = :otp, #ts = :ts",
            ExpressionAttributeValues={
                ":otp": otp,
                ":ts": timestamp
            },
            ExpressionAttributeNames={"#ts": "timestamp"}
        )

        ses.send_email(
            Source=FROM_EMAIL,
            Destination={"ToAddresses": [email]},
            Message={
                'Body': {
                    'Text': {
                        'Data': f'Your OTP is: {otp}. It is valid for 60 seconds.',
                    },
                },
                'Subject': {
                    'Charset': 'UTF-8',
                    'Data': 'Password Reset OTP - KJC PrintZone',
                },
            },
        )

        return _response(200, {"message": "OTP sent successfully"})

    except Exception as e:
        print("Error:", str(e))
        return _response(500, {"error": "Failed to send OTP"})

def _response(status, body):
    return {
        "statusCode": status,
        "headers": {
            "Access-Control-Allow-Origin": "*",
            "Access-Control-Allow-Headers": "*"
        },
        "body": json.dumps(body)
    }
