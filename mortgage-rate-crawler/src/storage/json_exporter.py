"""JSON exporter for MCP server integration"""
import json
from typing import List, Dict, Any, Optional
from datetime import datetime
from pathlib import Path
import structlog

from ..models import MortgageRatePackage, Bank
from .database import MortgageRateDatabase

logger = structlog.get_logger(__name__)


class JSONExporter:
    """
    Exports mortgage rate data to JSON format for MCP server consumption.

    Output format:
    {
        "metadata": {
            "exported_at": "2025-10-10T...",
            "banks_count": 3,
            "packages_count": 42
        },
        "banks": {
            "DBS": {
                "packages": [...],
                "last_updated": "2025-10-10T..."
            },
            ...
        }
    }
    """

    def __init__(
        self,
        database: MortgageRateDatabase,
        output_path: str = "data/rates_latest.json",
    ):
        """
        Initialize JSON exporter.

        Args:
            database: Database to export from
            output_path: Output file path
        """
        self.db = database
        self.output_path = Path(output_path)
        self.output_path.parent.mkdir(parents=True, exist_ok=True)

    def export_all_banks(self) -> str:
        """
        Export all active packages from all banks to JSON.

        Returns:
            Path to exported file
        """
        logger.info("json_export_started", output_path=str(self.output_path))

        # Get all active packages
        all_packages = self.db.get_active_packages()

        # Group by bank
        banks_data = self._group_packages_by_bank(all_packages)

        # Build export structure
        export_data = {
            "metadata": {
                "exported_at": datetime.now().isoformat(),
                "banks_count": len(banks_data),
                "packages_count": len(all_packages),
                "version": "1.0",
            },
            "banks": banks_data,
        }

        # Write to file
        with open(self.output_path, "w", encoding="utf-8") as f:
            json.dump(export_data, f, indent=2, default=str)

        logger.info(
            "json_export_completed",
            output_path=str(self.output_path),
            banks=len(banks_data),
            packages=len(all_packages),
        )

        return str(self.output_path)

    def export_bank(self, bank: Bank) -> str:
        """
        Export packages for specific bank to JSON.

        Args:
            bank: Bank to export

        Returns:
            Path to exported file
        """
        output_path = self.output_path.parent / f"{bank.value.lower()}_rates.json"

        packages = self.db.get_active_packages(bank=bank)

        export_data = {
            "metadata": {
                "bank": bank.value,
                "exported_at": datetime.now().isoformat(),
                "packages_count": len(packages),
            },
            "packages": [self._package_to_dict(pkg) for pkg in packages],
        }

        with open(output_path, "w", encoding="utf-8") as f:
            json.dump(export_data, f, indent=2, default=str)

        logger.info(
            "bank_json_exported",
            bank=bank.value,
            output_path=str(output_path),
            packages=len(packages),
        )

        return str(output_path)

    def export_comparison_view(
        self,
        packages: Optional[List[MortgageRatePackage]] = None,
    ) -> str:
        """
        Export packages in comparison-optimized format.

        Format optimized for comparing rates across banks:
        - Flattened structure
        - Effective rate calculated
        - Sorted by rate

        Args:
            packages: Optional specific packages (defaults to all active)

        Returns:
            Path to exported file
        """
        output_path = self.output_path.parent / "rates_comparison.json"

        if packages is None:
            packages = self.db.get_active_packages()

        # Convert to comparison format
        comparison_data = []
        for pkg in packages:
            comparison_data.append({
                "bank": pkg.bank.value,
                "bank_full_name": pkg.bank_full_name,
                "package_name": pkg.package_name,
                "effective_rate": pkg.rate_breakdown[0].rate_percent if pkg.rate_breakdown else 0,
                "rate_type": pkg.package_type.value,
                "property_type": [pt.value for pt in pkg.property_type],
                "purpose": [p.value for p in pkg.purpose],
                "lock_in_months": pkg.lock_in_months,
                "has_cashback": bool(pkg.subsidy_cashback_details),
                "has_clawback": bool(pkg.clawback_details),
                "source_url": pkg.source_url,
                "crawled_at": pkg.crawled_at.isoformat(),
            })

        # Sort by effective rate
        comparison_data.sort(key=lambda x: x["effective_rate"])

        export_data = {
            "metadata": {
                "exported_at": datetime.now().isoformat(),
                "packages_count": len(comparison_data),
                "format": "comparison",
            },
            "packages": comparison_data,
        }

        with open(output_path, "w", encoding="utf-8") as f:
            json.dump(export_data, f, indent=2, default=str)

        logger.info(
            "comparison_json_exported",
            output_path=str(output_path),
            packages=len(comparison_data),
        )

        return str(output_path)

    def export_changelog(
        self,
        changes: List[Dict[str, Any]],
        output_path: Optional[str] = None,
    ) -> str:
        """
        Export change history to JSONL format.

        Each line is a separate JSON object representing one change event.

        Args:
            changes: List of change records
            output_path: Optional custom output path

        Returns:
            Path to exported file
        """
        if output_path:
            changelog_path = Path(output_path)
        else:
            changelog_path = self.output_path.parent / "changes.jsonl"

        changelog_path.parent.mkdir(parents=True, exist_ok=True)

        # Append to changelog (JSONL format)
        with open(changelog_path, "a", encoding="utf-8") as f:
            for change in changes:
                f.write(json.dumps(change, default=str) + "\n")

        logger.info(
            "changelog_exported",
            output_path=str(changelog_path),
            changes_count=len(changes),
        )

        return str(changelog_path)

    def _group_packages_by_bank(
        self,
        packages: List[MortgageRatePackage],
    ) -> Dict[str, Dict[str, Any]]:
        """Group packages by bank"""
        banks_data = {}

        for pkg in packages:
            bank_key = pkg.bank.value

            if bank_key not in banks_data:
                banks_data[bank_key] = {
                    "bank_full_name": pkg.bank_full_name,
                    "packages": [],
                    "last_updated": pkg.crawled_at.isoformat(),
                    "source_url": pkg.source_url,
                }

            banks_data[bank_key]["packages"].append(self._package_to_dict(pkg))

            # Update last_updated if this package is newer
            if pkg.crawled_at.isoformat() > banks_data[bank_key]["last_updated"]:
                banks_data[bank_key]["last_updated"] = pkg.crawled_at.isoformat()

        return banks_data

    def _package_to_dict(self, pkg: MortgageRatePackage) -> Dict[str, Any]:
        """Convert package to JSON-serializable dict"""
        return {
            "id": pkg.id,
            "canonical_key": pkg.canonical_key,
            "package_name": pkg.package_name,
            "package_type": pkg.package_type.value,
            "property_type": [pt.value for pt in pkg.property_type],
            "purpose": [p.value for p in pkg.purpose],
            "rate_breakdown": [
                {
                    "year_start": rb.year_start,
                    "year_end": rb.year_end,
                    "rate_percent": rb.rate_percent,
                    "rate_type": rb.rate_type.value,
                    "base_rate": rb.base_rate,
                    "spread": rb.spread,
                }
                for rb in pkg.rate_breakdown
            ],
            "lock_in_months": pkg.lock_in_months,
            "clawback_details": pkg.clawback_details,
            "subsidy_cashback_details": pkg.subsidy_cashback_details,
            "features": pkg.features.model_dump() if pkg.features else {},
            "eligibility": pkg.eligibility,
            "minimum_loan_amount": pkg.minimum_loan_amount,
            "maximum_loan_amount": pkg.maximum_loan_amount,
            "minimum_property_value": pkg.minimum_property_value,
            "maximum_ltv_percent": pkg.maximum_ltv_percent,
            "crawled_at": pkg.crawled_at.isoformat(),
            "source_url": pkg.source_url,
            "crawl_strategy": pkg.crawl_strategy,
        }

    def get_latest_export_metadata(self) -> Optional[Dict[str, Any]]:
        """
        Get metadata from latest export file.

        Returns:
            Metadata dict or None if file doesn't exist
        """
        if not self.output_path.exists():
            return None

        try:
            with open(self.output_path, "r", encoding="utf-8") as f:
                data = json.load(f)
                return data.get("metadata")
        except Exception as e:
            logger.error(
                "failed_to_read_export_metadata",
                error=str(e),
            )
            return None
