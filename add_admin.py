import json
import boto3
import uuid
import base64
import hashlib

dynamodb = boto3.resource("dynamodb")
table = dynamodb.Table("User")

s3 = boto3.client("s3")
BUCKET_NAME = "kjcprintzone"

def add_admin_handler(event, context):
    method = event["httpMethod"]

    # 🟢 CREATE (POST)
    if method == "POST":
        body = json.loads(event["body"])
        user_id = "U" + str(uuid.uuid4())[:6]

        # hash password
        raw_password = body["password"]
        input_hash = hashlib.sha256(raw_password.encode()).hexdigest()

        image_url = None
        if body.get("image"):
            try:
                image_data = base64.b64decode(body["image"].split(",")[-1])
                image_key = f"users/{user_id}.png"
                s3.put_object(
                    Bucket=BUCKET_NAME,
                    Key=image_key,
                    Body=image_data,
                    ContentType="image/png"
                )
                image_url = f"http://{BUCKET_NAME}.s3-website.ap-south-1.amazonaws.com/{image_key}"
            except Exception as e:
                print("Image upload failed:", e)

        item = {
            "user_Id": user_id,
            "role": "Admin",
            "name": body["name"],
            "email": body["email"],
            "phone": body["phone"],
            "password": input_hash,
            "image_url": image_url or "",
            "shop_id": body["shop_id"]
        }

        table.put_item(Item=item)
        return {"statusCode": 200, "body": json.dumps(item)}

    # 🟢 READ (GET)
    elif method == "GET":
        try:
            response = table.scan(
                FilterExpression="#rl = :r",
                ExpressionAttributeNames={"#rl": "role"},
                ExpressionAttributeValues={":r": "Admin"}
            )
            return {
                "statusCode": 200,
                "headers": {"Access-Control-Allow-Origin": "*"},
                "body": json.dumps(response["Items"])
            }
        except Exception as e:
            print("Error fetching admins:", str(e))
            return {
                "statusCode": 500,
                "headers": {"Access-Control-Allow-Origin": "*"},
                "body": json.dumps({"error": "Failed to fetch admins"})
            }

    # 🟢 UPDATE (PUT)
    elif method == "PUT":
        body = json.loads(event["body"])
        user_id = body["user_Id"]

        update_expr = "set #nm=:n, email=:e, phone=:p, shop_id=:s"
        expr_attr = {
             ":n": body["name"],
             ":e": body["email"],
             ":p": body["phone"],
             ":s": body["shop_id"]
             }
        expr_names = {"#nm": "name"}

        if "image" in body and body["image"]:
            try:
                image_data = base64.b64decode(body["image"].split(",")[-1])
                image_key = f"users/{user_id}.png"
                s3.put_object(
                    Bucket=BUCKET_NAME,
                    Key=image_key,
                    Body=image_data,
                    ContentType="image/png"
                )
                image_url = f"http://{BUCKET_NAME}.s3-website.ap-south-1.amazonaws.com/{image_key}"
                update_expr += ", image_url=:img"
                expr_attr[":img"] = image_url
            except Exception as e:
                print("Image update failed:", e)

        if "password" in body and body["password"]:
            raw_password = body["password"]
            input_hash = hashlib.sha256(raw_password.encode()).hexdigest()
            update_expr += ", password=:pw"
            expr_attr[":pw"] = input_hash

        table.update_item(
            Key={"user_Id": user_id, "role": "Admin"},
            UpdateExpression=update_expr,
            ExpressionAttributeValues=expr_attr,
            ExpressionAttributeNames=expr_names
        )
        return {"statusCode": 200, "body": json.dumps({"message": "Updated"})}

    # 🟢 DELETE
    elif method == "DELETE":
        user_id = event["queryStringParameters"]["user_Id"]

        try:
            image_key = f"users/{user_id}.png"
            s3.delete_object(Bucket=BUCKET_NAME, Key=image_key)
        except Exception as e:
            print("Image delete failed:", e)

        table.delete_item(Key={"user_Id": user_id, "role": "Admin"})
        return {"statusCode": 200, "body": json.dumps({"message": "Deleted"})}

    # ❌ INVALID
    else:
        return {"statusCode": 400, "body": json.dumps({"error": "Invalid method"})}
