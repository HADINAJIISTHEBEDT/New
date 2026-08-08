from app.auth import get_password_hash
from app.database import SessionLocal, engine, Base
from app.models import Category, Product, Supplier, User, UserRole


def seed_database():
    Base.metadata.create_all(bind=engine)
    db = SessionLocal()

    if db.query(User).first():
        db.close()
        return

    admin = User(
        username="admin",
        email="admin@supermart.com",
        full_name="System Administrator",
        role=UserRole.ADMIN,
        hashed_password=get_password_hash("admin123"),
    )
    manager = User(
        username="manager",
        email="manager@supermart.com",
        full_name="Store Manager",
        role=UserRole.MANAGER,
        hashed_password=get_password_hash("manager123"),
    )
    cashier = User(
        username="cashier",
        email="cashier@supermart.com",
        full_name="Front Desk Cashier",
        role=UserRole.CASHIER,
        hashed_password=get_password_hash("cashier123"),
    )
    db.add_all([admin, manager, cashier])

    categories = [
        Category(name="Dairy & Eggs", description="Milk, cheese, yogurt, and eggs"),
        Category(name="Bakery", description="Bread, pastries, and baked goods"),
        Category(name="Fruits & Vegetables", description="Fresh produce"),
        Category(name="Meat & Seafood", description="Fresh and frozen proteins"),
        Category(name="Beverages", description="Drinks and juices"),
        Category(name="Snacks", description="Chips, cookies, and confectionery"),
        Category(name="Household", description="Cleaning and household supplies"),
        Category(name="Personal Care", description="Health and beauty products"),
    ]
    db.add_all(categories)
    db.flush()

    suppliers = [
        Supplier(name="Fresh Farms Co.", contact_person="John Miller", phone="+1-555-0101", email="orders@freshfarms.com"),
        Supplier(name="Global Beverages Ltd.", contact_person="Sarah Chen", phone="+1-555-0102", email="sales@globalbev.com"),
        Supplier(name="Daily Essentials Inc.", contact_person="Mike Johnson", phone="+1-555-0103", email="supply@dailyess.com"),
    ]
    db.add_all(suppliers)
    db.flush()

    products = [
        Product(sku="DAI-001", barcode="1001001001001", name="Whole Milk 1L", category_id=categories[0].id, supplier_id=suppliers[0].id, cost_price=1.20, selling_price=2.49, stock_quantity=120, reorder_level=30, unit="bottle"),
        Product(sku="DAI-002", barcode="1001001001002", name="Large Eggs (12 pack)", category_id=categories[0].id, supplier_id=suppliers[0].id, cost_price=2.10, selling_price=4.29, stock_quantity=80, reorder_level=20, unit="pack"),
        Product(sku="DAI-003", barcode="1001001001003", name="Cheddar Cheese 200g", category_id=categories[0].id, supplier_id=suppliers[0].id, cost_price=2.50, selling_price=4.99, stock_quantity=45, reorder_level=15, unit="pack"),
        Product(sku="BAK-001", barcode="1002001001001", name="White Bread Loaf", category_id=categories[1].id, supplier_id=suppliers[2].id, cost_price=0.80, selling_price=1.99, stock_quantity=60, reorder_level=20, unit="loaf"),
        Product(sku="BAK-002", barcode="1002001001002", name="Croissants (4 pack)", category_id=categories[1].id, supplier_id=suppliers[2].id, cost_price=1.50, selling_price=3.49, stock_quantity=35, reorder_level=10, unit="pack"),
        Product(sku="FRU-001", barcode="1003001001001", name="Bananas (per kg)", category_id=categories[2].id, supplier_id=suppliers[0].id, cost_price=0.60, selling_price=1.29, stock_quantity=200, reorder_level=50, unit="kg"),
        Product(sku="FRU-002", barcode="1003001001002", name="Red Apples (per kg)", category_id=categories[2].id, supplier_id=suppliers[0].id, cost_price=1.10, selling_price=2.49, stock_quantity=150, reorder_level=40, unit="kg"),
        Product(sku="FRU-003", barcode="1003001001003", name="Tomatoes (per kg)", category_id=categories[2].id, supplier_id=suppliers[0].id, cost_price=0.90, selling_price=1.99, stock_quantity=8, reorder_level=25, unit="kg"),
        Product(sku="MEA-001", barcode="1004001001001", name="Chicken Breast (per kg)", category_id=categories[3].id, supplier_id=suppliers[0].id, cost_price=4.50, selling_price=8.99, stock_quantity=40, reorder_level=15, unit="kg"),
        Product(sku="MEA-002", barcode="1004001001002", name="Ground Beef (per kg)", category_id=categories[3].id, supplier_id=suppliers[0].id, cost_price=5.20, selling_price=10.49, stock_quantity=30, reorder_level=12, unit="kg"),
        Product(sku="BEV-001", barcode="1005001001001", name="Orange Juice 1L", category_id=categories[4].id, supplier_id=suppliers[1].id, cost_price=1.80, selling_price=3.49, stock_quantity=90, reorder_level=25, unit="bottle"),
        Product(sku="BEV-002", barcode="1005001001002", name="Mineral Water 500ml", category_id=categories[4].id, supplier_id=suppliers[1].id, cost_price=0.30, selling_price=0.99, stock_quantity=300, reorder_level=80, unit="bottle"),
        Product(sku="BEV-003", barcode="1005001001003", name="Cola 2L", category_id=categories[4].id, supplier_id=suppliers[1].id, cost_price=1.10, selling_price=2.49, stock_quantity=75, reorder_level=20, unit="bottle"),
        Product(sku="SNK-001", barcode="1006001001001", name="Potato Chips 150g", category_id=categories[5].id, supplier_id=suppliers[2].id, cost_price=0.90, selling_price=2.29, stock_quantity=100, reorder_level=30, unit="bag"),
        Product(sku="SNK-002", barcode="1006001001002", name="Chocolate Bar 100g", category_id=categories[5].id, supplier_id=suppliers[2].id, cost_price=0.70, selling_price=1.79, stock_quantity=5, reorder_level=20, unit="bar"),
        Product(sku="HOU-001", barcode="1007001001001", name="Dish Soap 500ml", category_id=categories[6].id, supplier_id=suppliers[2].id, cost_price=1.20, selling_price=2.99, stock_quantity=55, reorder_level=15, unit="bottle"),
        Product(sku="HOU-002", barcode="1007001001002", name="Paper Towels (6 rolls)", category_id=categories[6].id, supplier_id=suppliers[2].id, cost_price=3.00, selling_price=6.49, stock_quantity=40, reorder_level=12, unit="pack"),
        Product(sku="PER-001", barcode="1008001001001", name="Shampoo 400ml", category_id=categories[7].id, supplier_id=suppliers[2].id, cost_price=2.80, selling_price=5.99, stock_quantity=35, reorder_level=10, unit="bottle"),
        Product(sku="PER-002", barcode="1008001001002", name="Toothpaste 100ml", category_id=categories[7].id, supplier_id=suppliers[2].id, cost_price=1.10, selling_price=2.49, stock_quantity=70, reorder_level=20, unit="tube"),
    ]
    db.add_all(products)
    db.commit()
    db.close()


if __name__ == "__main__":
    seed_database()
    print("Database seeded successfully!")
