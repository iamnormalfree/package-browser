"""Scrapers module for bank-specific rate extraction"""
from .base import BaseScraper, ScrapingException
from .ocbc import OCBCScraper
from .ocbc_orchestrator import OCBCScraperOrchestrator
from .hsbc import HSBCScraper
from .dbs import DBSScraper

__all__ = [
    "BaseScraper",
    "ScrapingException",
    "OCBCScraper",
    "OCBCScraperOrchestrator",
    "HSBCScraper",
    "DBSScraper",
]
