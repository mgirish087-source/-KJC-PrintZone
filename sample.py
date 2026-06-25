import json
import hashlib
import boto3

dynamodb = boto3.resource("dynamodb")
table = dynamodb.Table("User")

CORS_HEADERS = {
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Methods": "POST,OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type"
}

def handle_admin_login(event, context):
    try:
        body = json.loads(event['body'])
        email = body.get('email')
        password = body.get('password')

        if not email or not password:
            return {
                "statusCode": 400,
                "headers": CORS_HEADERS,
                "body": json.dumps({"message": "Email and password required"})
            }

        
        input_hash = hashlib.sha256(password.encode()).hexdigest()

        
        response = table.get_item(Key={'user_Id': 'A001', 'role': 'superadmin'})

        if 'Item' not in response:
            return {
                "statusCode": 401,
                "headers": CORS_HEADERS,
                "body": json.dumps({"message": "User not found"})
            }

        stored_hash = response['Item']['password']

        if input_hash == stored_hash:
            return {
                "statusCode": 200,
                "headers": CORS_HEADERS,
                "body": json.dumps({"message": "Login successful", "role": "superadmin"})
            }
        else:
            return {
                "statusCode": 401,
                "headers": CORS_HEADERS,
                "body": json.dumps({"message": "Incorrect password"})
            }

    except Exception as e:
        return {
            "statusCode": 500,
            "headers": CORS_HEADERS,
            "body": json.dumps({"error": str(e)})
        }


def lambda_handler(event, context):
    return handle_admin_login(event, context)