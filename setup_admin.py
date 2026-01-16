"""
Create default admin user for first-time setup
Run this script once to create the initial admin account
"""

from database import init_db, add_admin, get_all_admins

def setup_default_admin():
    """Create default admin user if no admins exist"""
    init_db()
    
    admins = get_all_admins()
    
    if len(admins) == 0:
        print("\n🔐 Creating default admin user...")
        print("-" * 50)
        
        # Default admin credentials
        username = "admin"
        password = "admin123"  # CHANGE THIS IN PRODUCTION!
        email = "admin@iris-system.local"
        full_name = "System Administrator"
        role = "superadmin"
        
        admin_id = add_admin(username, password, email, full_name, role)
        
        if admin_id:
            print("\n✅ Default admin created successfully!")
            print(f"   Username: {username}")
            print(f"   Password: {password}")
            print(f"   Email: {email}")
            print(f"   Role: {role}")
            print("\n⚠️  IMPORTANT: Change the default password immediately!")
            print("-" * 50)
        else:
            print("❌ Failed to create admin user")
    else:
        print(f"\n✅ Admin users already exist ({len(admins)} admin(s))")
        print("\nExisting admins:")
        for admin in admins:
            status = "🟢 Active" if admin['active'] else "🔴 Inactive"
            print(f"  - {admin['username']} ({admin['email']}) - {admin['role']} {status}")

def create_custom_admin():
    """Interactive admin creation"""
    print("\n🔐 Create New Admin User")
    print("-" * 50)
    
    username = input("Username: ")
    password = input("Password: ")
    email = input("Email: ")
    full_name = input("Full Name: ")
    
    print("\nRoles: operator, admin, superadmin")
    role = input("Role [operator]: ") or "operator"
    
    admin_id = add_admin(username, password, email, full_name, role)
    
    if admin_id:
        print(f"\n✅ Admin '{username}' created successfully (ID: {admin_id})")
    else:
        print("\n❌ Failed to create admin (username or email may already exist)")

if __name__ == "__main__":
    print("\n" + "="*50)
    print("📋 IRIS System - Admin Setup")
    print("="*50)
    
    setup_default_admin()
    
    print("\nOptions:")
    print("  1. Done (use default admin)")
    print("  2. Create additional admin user")
    
    choice = input("\nChoice [1]: ") or "1"
    
    if choice == "2":
        create_custom_admin()
    
    print("\n" + "="*50)
    print("Setup complete! Start the Flask server with:")
    print("  python app_flask.py")
    print("="*50 + "\n")
