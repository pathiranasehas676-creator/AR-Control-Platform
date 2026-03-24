import bcrypt
from backend.database import SessionLocal, User
import uuid

def get_password_hash(password: str):
    # Hash a password for the first time
    # (Using the same method as passlib but directly)
    # salt = bcrypt.gensalt()
    # hashed = bcrypt.hashpw(password.encode('utf-8'), salt)
    
    # Actually, passlib with newer bcrypt is failing.
    # Let's try to just use a simple bcrypt hash manually.
    salt = bcrypt.gensalt()
    hashed = bcrypt.hashpw(password.encode('utf-8'), salt)
    return hashed.decode('utf-8')

def create_admin():
    db = SessionLocal()
    try:
        # Check if admin already exists
        admin = db.query(User).filter(User.username == "admin").first()
        if admin:
            # Update password for admin if it already exists
            admin.hashed_password = get_password_hash("admin")
            db.commit()
            print("Admin password updated to 'admin'.")
            return

        new_user = User(
            id=str(uuid.uuid4()),
            username="admin",
            hashed_password=get_password_hash("admin"),
            role="admin"
        )
        db.add(new_user)
        db.commit()
        print("Admin user 'admin' created successfully with password 'admin'.")
    except Exception as e:
        db.rollback()
        print(f"Error creating admin user: {e}")
    finally:
        db.close()

if __name__ == "__main__":
    create_admin()
