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

        
        response = table.scan(
            FilterExpression=boto3.dynamodb.conditions.Attr('email').eq(email)
        )

        if not response['Items']:
            return {
                "statusCode": 401,
                "headers": CORS_HEADERS,
                "body": json.dumps({"message": "User not found"})
            }

        user = response['Items'][0]  

        stored_email = user['email']
        stored_hash = user['password']
        role = user.get('role', 'superadmin')  

        if email == stored_email and input_hash == stored_hash:
            return {
                "statusCode": 200,
                "headers": CORS_HEADERS,
                "body": json.dumps({
                    "message": "Login successful",
                    "role": role,
                    "user_Id": user.get("user_Id")
                })
            }
        else:
            return {
                "statusCode": 401,
                "headers": CORS_HEADERS,
                "body": json.dumps({"message": "Incorrect email or password"})
            }

    except Exception as e:
        return {
            "statusCode": 500,
            "headers": CORS_HEADERS,
            "body": json.dumps({"error": str(e)})
        }
