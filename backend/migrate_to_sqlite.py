import sys
import os
from sqlalchemy import create_engine, inspect, MetaData, Table
from sqlalchemy.orm import sessionmaker

# Add backend directory to path
sys.path.append(os.path.dirname(os.path.abspath(__file__)))

from app.database import engine as sqlserver_engine
from app.models import Base

# Path to seed database in electron assets
SQLITE_DB_PATH = r"g:\aiquotatuon\desktop-shell\assets\seed.db"

def main():
    print("Starting database migration from SQL Server to SQLite...")
    
    # Ensure assets folder exists
    os.makedirs(os.path.dirname(SQLITE_DB_PATH), exist_ok=True)
    
    # If old SQLite seed exists, delete it first for a clean transfer
    if os.path.exists(SQLITE_DB_PATH):
        try:
            os.remove(SQLITE_DB_PATH)
            print("Removed old seed.db file.")
        except Exception as e:
            print(f"Could not remove old seed.db: {e}")
            
    # Create SQLite Engine
    sqlite_engine = create_engine(f"sqlite:///{SQLITE_DB_PATH}")
    
    # Create all tables in SQLite
    print("Creating tables schema in SQLite...")
    Base.metadata.create_all(bind=sqlite_engine)
    print("Schema created successfully!")

    # Disable foreign keys temporarily for insert ease
    with sqlite_engine.connect() as sqlite_conn:
        sqlite_conn.exec_driver_sql("PRAGMA foreign_keys = OFF;")
        
    # Set up sessions
    SqlServerSession = sessionmaker(bind=sqlserver_engine)
    SqliteSession = sessionmaker(bind=sqlite_engine)
    
    sql_session = SqlServerSession()
    sqlite_session = SqliteSession()
    
    inspector = inspect(sqlserver_engine)
    all_db_tables = inspector.get_table_names()
    
    # Only migrate tables defined in app.models
    app_tables = list(Base.metadata.tables.keys())
    tables_to_migrate = [t for t in all_db_tables if t in app_tables]
    
    print("Tables to migrate:", tables_to_migrate)
    
    metadata = MetaData()
    metadata.reflect(bind=sqlserver_engine)
    
    for table_name in tables_to_migrate:
        print(f"Migrating table: {table_name}...")
        
        # Reflect table structures
        src_table = Table(table_name, metadata, autoload_with=sqlserver_engine)
        dest_table = Base.metadata.tables[table_name]
        
        # Read from SQL Server
        rows = sql_session.execute(src_table.select()).fetchall()
        print(f"Found {len(rows)} rows to copy in {table_name}.")
        
        if not rows:
            continue
            
        # Write to SQLite
        try:
            # We map row values to column names
            keys = src_table.columns.keys()
            insert_data = [dict(zip(keys, row)) for row in rows]
            
            # Perform bulk insert
            sqlite_session.execute(dest_table.insert(), insert_data)
            sqlite_session.commit()
            print(f"Successfully migrated {len(rows)} rows into SQLite table {table_name}!")
        except Exception as e:
            sqlite_session.rollback()
            print(f"Error migrating table {table_name}: {e}")
            
    sql_session.close()
    sqlite_session.close()
    
    # Verify by enabling foreign keys
    with sqlite_engine.connect() as sqlite_conn:
        sqlite_conn.exec_driver_sql("PRAGMA foreign_keys = ON;")
        
    print("\nMigration fully completed!")
    print(f"SQLite seed database saved to: {SQLITE_DB_PATH}")

if __name__ == "__main__":
    main()
