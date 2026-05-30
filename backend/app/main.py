from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy import inspect, text
from app.config import settings
from app.database import engine, Base, SessionLocal
from app import models
from app.routers import auth, products, customers, documents, ocr


def migrate_database():
    """
    Inspect existing SQLite tables and add any columns defined in the ORM models
    that are missing from the live database.  This handles upgrades from older
    schema versions without requiring a manual database delete.
    """
    inspector = inspect(engine)
    existing_tables = inspector.get_table_names()

    # Map of SQLAlchemy types to simple SQLite type names
    _type_map = {
        "VARCHAR": "TEXT",
        "TEXT": "TEXT",
        "INTEGER": "INTEGER",
        "FLOAT": "REAL",
        "JSON": "TEXT",      # SQLite stores JSON as TEXT
        "DATETIME": "TEXT",
    }

    with engine.connect() as conn:
        for table in Base.metadata.sorted_tables:
            if table.name not in existing_tables:
                continue  # Table doesn't exist yet; create_all will handle it

            existing_cols = {c["name"] for c in inspector.get_columns(table.name)}
            for col in table.columns:
                if col.name not in existing_cols:
                    col_type_str = str(col.type).split("(")[0].upper()
                    sqlite_type = _type_map.get(col_type_str, "TEXT")
                    default_clause = ""
                    if col.default is not None and col.default.arg is not None:
                        default_val = col.default.arg
                        if isinstance(default_val, (int, float)):
                            default_clause = f" DEFAULT {default_val}"
                        elif isinstance(default_val, str):
                            default_clause = f" DEFAULT '{default_val}'"
                    stmt = f'ALTER TABLE "{table.name}" ADD COLUMN "{col.name}" {sqlite_type}{default_clause}'
                    print(f"[MIGRATION] {stmt}")
                    conn.execute(text(stmt))
        conn.commit()


# Run migrations first, then create any entirely new tables
migrate_database()
Base.metadata.create_all(bind=engine)

app = FastAPI(
    title=settings.PROJECT_NAME,
    version="1.0.0",
    docs_url="/docs"
)

# CORS Policy
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"], # In development, allow all origins
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Routers
app.include_router(auth.router, prefix=settings.API_V1_STR)
app.include_router(products.router, prefix=settings.API_V1_STR)
app.include_router(customers.router, prefix=settings.API_V1_STR)
app.include_router(documents.router, prefix=settings.API_V1_STR)
app.include_router(ocr.router, prefix=settings.API_V1_STR)

@app.get("/")
def read_root():
    return {
        "status": "online",
        "app": settings.PROJECT_NAME,
        "database_url": settings.DATABASE_URL.split("@")[-1]  # Hide credentials in health check
    }

# Seeding Logic
@app.on_event("startup")
def seed_database():
    db = SessionLocal()
    try:
        # Check if products already exist
        product_count = db.query(models.Product).count()
        if product_count == 0:
            print("Seeding initial product catalog and relationships...")
            
            # Products
            cctv_cam = models.Product(
                name="CP PLUS 2MP Full HD CCTV Camera", brand="CP PLUS", hsn="8525", gst=18.0, price=1500.0,
                category="Security", description_template="CP Plus 2MP Full HD outdoor IR bullet camera with night vision.",
                specifications="Resolution: 2MP Full HD (1920x1080) | Lens: 3.6mm | IR Range: 20 Mtrs | Weatherproof: IP66 | Signal: HD-AHD/TVI/CVI/CVBS",
                aliases=["CP PLUS Camera", "cctv camera", "CP PLUS bullet camera", "outdoor camera", "cctv cam"],
                keywords="camera, cctv, security, bullet, eye", stock=50
            )
            nvr = models.Product(
                name="CP PLUS 8 Channel NVR", brand="CP PLUS", hsn="8521", gst=18.0, price=6500.0,
                category="Security", description_template="CP Plus 8 Channel Network Video Recorder supporting up to 4K resolution.",
                specifications="Channels: 8 Channel IP | Decoding: 1-ch 8MP / 4-ch 1080P | Bandwidth: 80Mbps | Storage: 1 SATA Port up to 8TB | Network: 1 RJ45 100Mbps",
                aliases=["NVR", "CP PLUS NVR", "8 Channel NVR", "8CH Network Video Recorder", "recorder"],
                keywords="nvr, recorder, dvr, channel, dahu", stock=15
            )
            hdd = models.Product(
                name="Seagate SkyHawk 2Surveillance Hard Drive", brand="Seagate", hsn="8471", gst=18.0, price=5200.0,
                category="Storage", description_template="Seagate SkyHawk 2TB Internal Surveillance Hard Drive optimized for NVR DVR.",
                specifications="Capacity: 2TB | Interface: SATA 6Gb/s | Cache: 64MB | RPM: 5900 RPM | Optimized for 24x7 surveillance video workloads",
                aliases=["Surveillance HDD", "Seagate Hard Drive", "2TB HDD", "SkyHawk HDD", "Surveillance disk", "hard disk"],
                keywords="hdd, hard drive, storage, seagate, skyhawk, disk", stock=30
            )
            cable = models.Product(
                name="Finolex Cat6 Copper Networking Cable (Mtr)", brand="Finolex", hsn="8544", gst=18.0, price=35.0,
                category="Cabling", description_template="Finolex Cat6 solid copper networking cable UTP for CCTV networking.",
                specifications="Type: UTP Cat6 Solid Copper | Conductor Size: 23 AWG | Jacket: FR-PVC | Packaging: 305 Mtr Box | Color: Blue",
                aliases=["CAT6 wire", "networking cable", "LAN cable", "ethernet cable", "Finolex CAT6"],
                keywords="cable, wire, cat6, finolex, networking", stock=1000
            )
            poe_switch = models.Product(
                name="D-Link 8-Port Gigabit PoE Switch", brand="D-Link", hsn="8517", gst=18.0, price=3500.0,
                category="Networking", description_template="D-Link 8-Port Gigabit Desktop Switch with 4 PoE ports.",
                specifications="Ports: 8-Port 10/100/1000Mbps | POE Budget: 68W | Standards: IEEE 802.3af/at | Enclosure: Desktop Metal",
                aliases=["POE", "POE switch", "Gigabit switch", "D-Link POE", "8 port switch"],
                keywords="switch, poe, dlink, d-link, hub, port", stock=12
            )
            erp_software = models.Product(
                name="Transoft Enterprise ERP Software License", brand="TRANSOFT", hsn="9973", gst=18.0, price=45000.0,
                category="Software", description_template="Transoft Enterprise ERP Software lifetime license key for 5 active users.",
                specifications="License Type: Perpetual (Lifetime) | Platform: Windows/Web | Users: Up to 5 Concurrent Users | Modules: Accounts, Inventory, Billing, HR",
                aliases=["ERP license", "Transoft ERP", "Enterprise ERP Software", "ERP Key"],
                keywords="erp, software, license, billing, tally, accounting", stock=999
            )
            school_software = models.Product(
                name="Transoft School Management System License", brand="TRANSOFT", hsn="9973", gst=18.0, price=25000.0,
                category="Software", description_template="Transoft School Management System License for handling admissions, fees, and tests.",
                specifications="License Type: Perpetual (Lifetime) | Modules: Student Info, Fees, Exams, Timetable, Bus tracking",
                aliases=["School Management Software", "School ERP", "Student Portal License"],
                keywords="school, software, license, portal, college", stock=999
            )
            cabling_labor = models.Product(
                name="IT Cabling and Routing Labor (Per Point)", brand="Service", hsn="9987", gst=18.0, price=350.0,
                category="Services", description_template="Cabling installation, routing, punching, and patch cord setup labor charges.",
                specifications="Scope: Network cable routing, PVC conduit pipe fitting, patch panel punching, and final testing per node.",
                aliases=["Cabling labor", "routing charges", "networking installation fee", "wire pulling labor"],
                keywords="labor, cabling, service, installation, network routing", stock=999
            )
            camera_install = models.Product(
                name="CCTV Camera Installation Service (Per Unit)", brand="Service", hsn="9987", gst=18.0, price=500.0,
                category="Services", description_template="CCTV Camera bracket mount, focusing, power adapter setup, and test service fee.",
                specifications="Scope: Camera wall/ceiling mounting, bracket fitting, power adapter casing setup, angle setting, and video commission.",
                aliases=["Camera mounting", "CCTV installation", "camera commission service", "camera fitting"],
                keywords="installation, camera install, mount, focus, service", stock=999
            )
            
            db.add_all([cctv_cam, nvr, hdd, cable, poe_switch, erp_software, school_software, cabling_labor, camera_install])
            db.commit()
            
            # Re-fetch ids for dependencies
            db.refresh(cctv_cam)
            db.refresh(camera_install)
            db.refresh(cabling_labor)
            db.refresh(nvr)
            db.refresh(hdd)
            db.refresh(poe_switch)
            
            # Seed dependencies (Graph Engine Rules)
            # CCTV camera requires installation and cabling labor
            dep1 = models.ProductDependency(product_id=cctv_cam.id, required_product_id=camera_install.id, quantity_ratio=1.0)
            dep2 = models.ProductDependency(product_id=cctv_cam.id, required_product_id=cabling_labor.id, quantity_ratio=1.0)
            dep3 = models.ProductDependency(product_id=cctv_cam.id, required_product_id=cable.id, quantity_ratio=15.0) # 15 meters cable per camera
            
            # NVR requires HDD
            dep4 = models.ProductDependency(product_id=nvr.id, required_product_id=hdd.id, quantity_ratio=1.0)
            
            db.add_all([dep1, dep2, dep3, dep4])
            db.commit()
            
            # Seed a default admin user and customer
            admin_user = models.User(
                username="admin",
                password_hash="$2b$12$Z0C/m6e2UjKly6yq88c9yOnYg3o44yJ3m.i.oD2E8Z2T4b/mP7G/K", # bcrypt for "admin123"
                email="admin@tinfotech.com",
                role="admin"
            )
            
            staff_user = models.User(
                username="staff",
                password_hash="$2b$12$Z0C/m6e2UjKly6yq88c9yOnYg3o44yJ3m.i.oD2E8Z2T4b/mP7G/K", # bcrypt for "admin123"
                email="staff@tinfotech.com",
                role="staff"
            )
            
            sample_cust = models.Customer(
                name="Agra Public School",
                address="12/45, Sikandra Road, Agra, Uttar Pradesh, 282007",
                gstin="09AAXPA1234N1Z2",
                phone="0562-2254321",
                email="procurement@agrapublicschool.edu.in"
            )
            
            db.add_all([admin_user, staff_user, sample_cust])
            db.commit()
            print("Database seeded successfully with default catalog, users (admin/admin123, staff/admin123), and sample client.")
    except Exception as e:
        print(f"Error seeding database: {str(e)}")
        db.rollback()
    finally:
        db.close()
