"""Configuration loader for mortgage rate crawler"""
import os
import json
import yaml
from pathlib import Path
from typing import Dict, Any
from dotenv import load_dotenv
import structlog

logger = structlog.get_logger(__name__)


class Config:
    """
    Application configuration loader.

    Loads configuration from:
    1. Environment variables (.env file)
    2. YAML settings file (config/settings.yaml)
    3. JSON bank URLs (config/bank_urls.json)
    """

    def __init__(self, config_dir: str = "config"):
        """
        Initialize configuration.

        Args:
            config_dir: Configuration directory path (relative to project root)
        """
        # Load environment variables
        load_dotenv()

        self.config_dir = Path(config_dir)
        if not self.config_dir.exists():
            raise FileNotFoundError(f"Config directory not found: {config_dir}")

        # Load configurations
        self.settings = self._load_settings()
        self.bank_urls = self._load_bank_urls()

        logger.info(
            "config_loaded",
            config_dir=str(self.config_dir),
            banks_count=len(self.bank_urls.get("banks", {})),
        )

    def _load_settings(self) -> Dict[str, Any]:
        """Load settings from YAML file"""
        settings_file = self.config_dir / "settings.yaml"

        if not settings_file.exists():
            logger.warning("settings_file_not_found", using_defaults=True)
            return self._default_settings()

        with open(settings_file, "r") as f:
            settings = yaml.safe_load(f)

        logger.debug("settings_loaded", file=str(settings_file))
        return settings

    def _load_bank_urls(self) -> Dict[str, Any]:
        """Load bank URLs from JSON file"""
        urls_file = self.config_dir / "bank_urls.json"

        if not urls_file.exists():
            raise FileNotFoundError(f"Bank URLs file not found: {urls_file}")

        with open(urls_file, "r") as f:
            bank_urls = json.load(f)

        logger.debug(
            "bank_urls_loaded",
            file=str(urls_file),
            banks=list(bank_urls.get("banks", {}).keys()),
        )
        return bank_urls

    def _default_settings(self) -> Dict[str, Any]:
        """Default settings if YAML file not found"""
        return {
            "crawling": {
                "max_workers": 2,
                "rate_limit_delay_seconds": 5,
                "request_timeout_seconds": 60,
                "max_retries": 3,
            },
            "cache": {
                "enabled": True,
                "ttl_days": 14,
            },
            "database": {
                "retention_days": 90,
            },
            "logging": {
                "level": "INFO",
                "format": "json",
            },
        }

    @property
    def firecrawl_api_key(self) -> str:
        """Get Firecrawl API key from environment"""
        api_key = os.getenv("FIRECRAWL_API_KEY")
        if not api_key:
            raise ValueError("FIRECRAWL_API_KEY environment variable not set")
        return api_key

    @property
    def database_path(self) -> str:
        """Get database file path"""
        return os.getenv("DATABASE_PATH", "data/rates.db")

    @property
    def json_export_path(self) -> str:
        """Get JSON export file path"""
        return os.getenv("JSON_EXPORT_PATH", "data/rates_latest.json")

    @property
    def changelog_path(self) -> str:
        """Get changelog file path"""
        return os.getenv("CHANGELOG_PATH", "data/changes.jsonl")

    @property
    def cache_dir(self) -> str:
        """Get cache directory path"""
        return os.getenv("CACHE_DIR", "data/cache")

    @property
    def log_file(self) -> str:
        """Get log file path"""
        return os.getenv("LOG_FILE", "logs/crawler.log")

    @property
    def log_level(self) -> str:
        """Get log level"""
        return os.getenv("LOG_LEVEL", "INFO")

    @property
    def max_workers(self) -> int:
        """Get max parallel workers"""
        return int(os.getenv(
            "MAX_WORKERS",
            self.settings.get("crawling", {}).get("max_workers", 2)
        ))

    @property
    def rate_limit_delay(self) -> float:
        """Get rate limit delay in seconds"""
        return float(os.getenv(
            "RATE_LIMIT_DELAY_SECONDS",
            self.settings.get("crawling", {}).get("rate_limit_delay_seconds", 5)
        ))

    @property
    def request_timeout(self) -> int:
        """Get request timeout in seconds"""
        return int(os.getenv(
            "REQUEST_TIMEOUT_SECONDS",
            self.settings.get("crawling", {}).get("request_timeout_seconds", 60)
        ))

    @property
    def max_retries(self) -> int:
        """Get max retry attempts"""
        return int(os.getenv(
            "MAX_RETRIES",
            self.settings.get("crawling", {}).get("max_retries", 3)
        ))

    def get_bank_config(self, bank: str) -> Dict[str, Any]:
        """
        Get configuration for specific bank.

        Args:
            bank: Bank name (e.g., "DBS", "OCBC")

        Returns:
            Bank configuration dict

        Raises:
            KeyError: Bank not found in configuration
        """
        banks = self.bank_urls.get("banks", {})
        if bank not in banks:
            raise KeyError(f"Bank '{bank}' not found in configuration")

        return banks[bank]

    def get_all_banks(self) -> list[str]:
        """Get list of all configured bank names"""
        return list(self.bank_urls.get("banks", {}).keys())
