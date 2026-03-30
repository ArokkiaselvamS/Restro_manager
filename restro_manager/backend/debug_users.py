import urllib.request
import json

def test_users():
    # We need a token. Let's login as admin first.
    login_data = json.dumps({"email": "muthuselvik234@gmail.com", "password": "admin123", "role": "admin"}).encode()
    req = urllib.request.Request("http://127.0.0.1:8000/auth/login", data=login_data, headers={"Content-Type": "application/json"})
    try:
        with urllib.request.urlopen(req) as res:
            data = json.loads(res.read().decode())
            token = data["access_token"]
            print("Login successful.")
            
            # Now call /users/
            req2 = urllib.request.Request("http://127.0.0.1:8000/users/", headers={"Authorization": f"Bearer {token}"})
            with urllib.request.urlopen(req2) as res2:
                users = json.loads(res2.read().decode())
                print(f"Users found: {len(users)}")
                for u in users:
                    print(f"- {u['username']} ({u['role']})")
    except Exception as e:
        print(f"Error: {e}")
        if hasattr(e, 'read'):
            print(f"Response: {e.read().decode()}")

if __name__ == "__main__":
    test_users()
