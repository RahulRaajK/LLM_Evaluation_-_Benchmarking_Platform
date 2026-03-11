"""
Database initialization script.
Creates the llm_benchmark database and all tables.
"""
import pymysql
from database.connection import engine, Base
from database.models import Model, Prompt, Response, Evaluation, Dataset, DatasetItem


def create_database():
    """Create the llm_benchmark database if it doesn't exist."""
    connection = pymysql.connect(
        host="localhost",
        user="root",
        password="12345",
        port=3306
    )
    try:
        with connection.cursor() as cursor:
            cursor.execute("CREATE DATABASE IF NOT EXISTS llm_benchmark CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci")
            print("✅ Database 'llm_benchmark' created or already exists.")
    finally:
        connection.close()


def create_tables():
    """Create all tables defined in ORM models."""
    Base.metadata.create_all(bind=engine)
    print("✅ All tables created successfully.")


def init():
    """Full initialization."""
    print("🔧 Initializing LLM Benchmark Database...")
    create_database()
    create_tables()
    print("🚀 Database initialization complete!")


if __name__ == "__main__":
    init()
