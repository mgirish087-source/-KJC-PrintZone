import json
import boto3
from boto3.dynamodb.conditions import Attr

dynamodb = boto3.resource('dynamodb')

def lambda_handler(event, context):
    shop_table = dynamodb.Table('Shops')
    user_table = dynamodb.Table('User')

    
    shop_data = shop_table.scan()
    total_shops = len(shop_data.get('Items', []))

    
    active_shops = [s for s in shop_data['Items'] if s.get('status') == 'active']
    total_active_shops = len(active_shops)

   
    user_data = user_table.scan()
    admin_users = [u for u in user_data['Items'] if u.get('role') == 'admin']
    total_admins = len(admin_users)

    return {
        'statusCode': 200,
        'headers': {
            'Access-Control-Allow-Origin': '*',
            'Content-Type': 'application/json'
        },
        'body': json.dumps({
            'total_shops': total_shops,
            'active_shops': total_active_shops,
            'total_admins': total_admins
        })
    }
