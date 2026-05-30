import os
from pathlib import Path
from pydantic_settings import BaseSettings

class Settings(BaseSettings):
    PROJECT_NAME: str = "TRANSOFT INFOTECH AI Document Workspace"
    API_V1_STR: str = "/api/v1"
    
    # Desktop App User Data Directory
    @property
    def USER_DATA_DIR(self) -> str:
        # Determine the user's Documents folder
        home = Path.home()
        user_docs = home / "Documents" / "TransoftQuotationAI"
        
        # Ensure all folders exist
        for folder in ["database", "uploads", "quotations", "templates", "backups", "logs", "product_library"]:
            (user_docs / folder).mkdir(parents=True, exist_ok=True)
            
        return str(user_docs)

    @property
    def DATABASE_URL(self) -> str:
        db_path = os.path.join(self.USER_DATA_DIR, "database", "database.db")
        return f"sqlite:///{db_path}"

    @property
    def UPLOAD_DIR(self) -> str:
        return os.path.join(self.USER_DATA_DIR, "uploads")

    @property
    def EXPORT_DIR(self) -> str:
        return os.path.join(self.USER_DATA_DIR, "quotations")

    @property
    def LOG_DIR(self) -> str:
        return os.path.join(self.USER_DATA_DIR, "logs")

    @property
    def BACKUP_DIR(self) -> str:
        return os.path.join(self.USER_DATA_DIR, "backups")

    # Security
    SECRET_KEY: str = os.getenv("SECRET_KEY", "transoft_ultra_secret_key_2026_go_wild")
    ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 60 * 24 * 7  # 1 week

    # AI Configurations
    OLLAMA_URL: str = os.getenv("OLLAMA_URL", "http://localhost:11434")
    OLLAMA_MODEL: str = os.getenv("OLLAMA_MODEL", "qwen2.5:3b-instruct") # Fallback to 3b model if not specified

    class Config:
        case_sensitive = True

settings = Settings()
