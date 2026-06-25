import json
import boto3
from boto3.dynamodb.conditions import Key

dynamodb = boto3.resource('dynamodb')
user_table = dynamodb.Table('User')

def handler_change_password(event, context):
    try:
        
        if isinstance(event, str):
            event = json.loads(event)
        
        event_body = json.loads(event['body']) if isinstance(event.get('body'), str) else event.get('body', {})
        user_id = event_body.get('user_Id')
        role = event_body.get('role')
        current_password = event_body.get('currentPassword')
        new_password = event_body.get('newPassword')
        
        if not all([user_id, current_password, new_password]):
            return {
                'statusCode': 400,
                'body': json.dumps({'error': 'All fields are required'})
            }

        response = user_table.get_item(Key={'user_Id': user_id,'role': role})
        user_data = response.get('Item')
        
        if not user_data:
            return {
                'statusCode': 404,
                'body': json.dumps({'error': 'User not found'})
            }

        
        if user_data.get('password') != current_password:
            return {
                'statusCode': 401,
                'body': json.dumps({'error': 'Current password is incorrect'})
            }
        
        hashed_pw = hashlib.sha256(new_password.encode()).hexdigest()
        
        user_table.update_item(
            Key={'user_Id': user_id},
            UpdateExpression='SET password = :pw',
            ExpressionAttributeValues={':pw': hashed_pw}
        )

        return {
            'statusCode': 200,
            'headers': {
                'Access-Control-Allow-Origin': '*',
                'Content-Type': 'application/json'
            },
            'body': json.dumps({'message': 'Password updated successfully'})
        }

    except Exception as e:
        return {
            'statusCode': 500,
            'headers': {
                'Access-Control-Allow-Origin': '*',
                'Content-Type': 'application/json'
            },
            'body': json.dumps({'error': str(e)})
        }