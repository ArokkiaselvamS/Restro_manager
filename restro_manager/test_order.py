import urllib.request
import json

def api(method, path, body=None, token=None):
    url = f"http://localhost:8000{path}"
    headers = {"Content-Type": "application/json"}
    if token:
        headers["Authorization"] = f"Bearer {token}"
    if body:
        data = json.dumps(body).encode()
    else:
        data = None
    req = urllib.request.Request(url, data=data, headers=headers, method=method)
    try:
        res = urllib.request.urlopen(req)
        return json.loads(res.read())
    except urllib.error.HTTPError as e:
        return {"error": e.read().decode()}

# 1. Login as waiter
r = api("POST", "/auth/login", {"username": "waiter1", "password": "w123", "role": "waiter"})
print("Waiter login:", "OK" if "access_token" in r else r)
w_token = r.get("access_token")

# 2. Place order with 3 items
order = api("POST", "/orders/", {
    "table_no": 7,
    "items": [
        {"menu_item_id": 1, "quantity": 1},
        {"menu_item_id": 2, "quantity": 2},
        {"menu_item_id": 3, "quantity": 1}
    ],
    "note": "extra spicy"
}, token=w_token)
if "error" in order:
    print("Order placement FAILED:", order)
else:
    print(f"Order placed! id={order['id']} items={len(order['items'])}")
    for i in order["items"]:
        print(f"  Item: {i['name']} x{i['quantity']} status={i['status']}")

# 3. Kitchen queue
q = api("GET", "/kitchen/queue", token=w_token)
if isinstance(q, list):
    print(f"\nKitchen queue: {len(q)} items waiting")
    for i in q:
        print(f"  id={i['id']} {i['name']} table={i['table_no']} status={i['status']}")
else:
    print("Kitchen queue error:", q)

# 4. Login as chef and claim one item
r2 = api("POST", "/auth/login", {"username": "chef1", "password": "c123", "role": "chef"})
print("\nChef login:", "OK" if "access_token" in r2 else r2)
c_token = r2.get("access_token")

if isinstance(q, list) and q:
    item_id = q[0]["id"]
    claim = api("PUT", f"/kitchen/{item_id}/claim", token=c_token)
    if "error" in claim:
        print("Claim FAILED:", claim)
    else:
        print(f"Chef claimed item {item_id} ({claim['name']}), status={claim['status']}, chef_id={claim['chef_id']}")

    # 5. Check parent order status
    oid = q[0]["order_id"]
    updated_order = api("GET", f"/orders/{oid}", token=w_token)
    print(f"Parent order status after claim: {updated_order.get('status')}")
    for i in updated_order.get("items", []):
        print(f"  Item {i['id']} {i['name']} status={i['status']}")
