import json
import boto3
import uuid
import base64
import hashlib

dynamodb = boto3.resource("dynamodb")
table = dynamodb.Table("Shops")

s3 = boto3.client("s3")
BUCKET_NAME = "kjcprintzone"

CORS_HEADERS = {
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Methods": "POST,GET,PUT,DELETE,OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type"
}

def add_shop_handler(event, context):
    method = event["httpMethod"]

    
    if method == "POST":
        body = json.loads(event["body"])
        shop_id = "S" + uuid.uuid4().hex[:8]

        image_url = None
        if body.get("image"):
            try:
                image_data = base64.b64decode(body["image"].split(",")[-1])
                image_key = f"shops/{shop_id}.png"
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
            "shop_Id": shop_id,
            "name": body["name"],
            "location": body["location"],
            "email": body["email"],
            "phone": body["phone"],
            "image_url": image_url or ""
        }

        print("item", item)

        table.put_item(Item=item)
        return {
            "statusCode": 200, 
            "headers": CORS_HEADERS,
            "body": json.dumps(item)
            }

   
    elif method == "GET":
        try:
            response = table.scan()
            return {
                "statusCode": 200,
                "headers": {"Access-Control-Allow-Origin": "*"},
                "body": json.dumps(response["Items"])
            }
        except Exception as e:
            print("Error fetching shops:", str(e))
            return {
                "statusCode": 500,
                "headers": {"Access-Control-Allow-Origin": "*"},
                "body": json.dumps({"error": "Failed to fetch shops"})
            }

   
    elif method == "PUT":
        body = json.loads(event["body"])
        shop_id = body["shop_id"]

        update_expr = "set #nm=:n, location=:l, email=:e, phone=:p"
        expr_attr = {
             ":n": body["name"],
             ":l": body["location"],
             ":e": body["email"],
             ":p": body["phone"]
        }
        expr_names = {"#nm": "name"}

        if "image" in body and body["image"]:
            try:
                image_data = base64.b64decode(body["image"].split(",")[-1])
                image_key = f"shops/{shop_id}.png"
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

        table.update_item(
            Key={"shop_Id": shop_id},
            UpdateExpression=update_expr,
            ExpressionAttributeValues=expr_attr,
            ExpressionAttributeNames=expr_names
        )
        return {"statusCode": 200, "body": json.dumps({"message": "Shop updated"})}

   
    elif method == "DELETE":
        shop_id = event["queryStringParameters"]["shop_id"]

        try:
            image_key = f"shops/{shop_id}.png"
            s3.delete_object(Bucket=BUCKET_NAME, Key=image_key)
        except Exception as e:
            print("Image delete failed:", e)

        table.delete_item(Key={"shop_Id": shop_id})
        return {"statusCode": 200, "body": json.dumps({"message": "Shop deleted"})}

  
    else:
        return {"statusCode": 400, "body": json.dumps({"error": "Invalid method"})}
