"""Change detection system for mortgage rate packages"""
from typing import List, Dict, Optional, Tuple
from datetime import datetime
import structlog

from ..models import (
    MortgageRatePackage,
    Bank,
    RateChange,
    ChangeType,
    ChangeSeverity,
    FieldDiff,
)
from ..storage.database import MortgageRateDatabase

logger = structlog.get_logger(__name__)


class ChangeDetector:
    """
    Detects and analyzes changes in mortgage rate packages.

    Change detection strategy:
    1. Compare new packages against latest active packages
    2. Identify NEW, MODIFIED, REMOVED packages
    3. Calculate field-level diffs for modified packages
    4. Assign severity based on rate changes (MAJOR >20bps, MINOR 10-20bps)
    5. Generate human-readable change descriptions
    """

    def __init__(
        self,
        database: MortgageRateDatabase,
        major_threshold_bps: int = 20,
        minor_threshold_bps: int = 10,
    ):
        """
        Initialize change detector.

        Args:
            database: Database for retrieving historical packages
            major_threshold_bps: Basis points threshold for MAJOR changes
            minor_threshold_bps: Basis points threshold for MINOR changes
        """
        self.db = database
        self.major_threshold_bps = major_threshold_bps
        self.minor_threshold_bps = minor_threshold_bps

    def detect_changes(
        self,
        bank: Bank,
        new_packages: List[MortgageRatePackage],
    ) -> List[RateChange]:
        """
        Detect changes between new packages and existing packages.

        Args:
            bank: Bank being analyzed
            new_packages: Newly crawled packages

        Returns:
            List of RateChange objects
        """
        logger.info(
            "change_detection_started",
            bank=bank.value,
            new_packages_count=len(new_packages),
        )

        # Get current active packages for comparison
        old_packages = self.db.get_active_packages(bank=bank)

        # Build lookup dicts by canonical key
        old_dict = {pkg.canonical_key: pkg for pkg in old_packages}
        new_dict = {pkg.canonical_key: pkg for pkg in new_packages}

        changes = []

        # Detect NEW packages
        new_keys = set(new_dict.keys()) - set(old_dict.keys())
        for key in new_keys:
            change = RateChange(
                canonical_key=key,
                change_type=ChangeType.NEW,
                severity=ChangeSeverity.TRIVIAL,
                old_package=None,
                new_package=new_dict[key],
                diff=[
                    FieldDiff(
                        field="package",
                        old_value=None,
                        new_value=new_dict[key].package_name,
                        description=f"New package added: {new_dict[key].package_name}",
                    )
                ],
            )
            changes.append(change)

        # Detect REMOVED packages
        removed_keys = set(old_dict.keys()) - set(new_dict.keys())
        for key in removed_keys:
            change = RateChange(
                canonical_key=key,
                change_type=ChangeType.REMOVED,
                severity=ChangeSeverity.MINOR,
                old_package=old_dict[key],
                new_package=None,
                diff=[
                    FieldDiff(
                        field="package",
                        old_value=old_dict[key].package_name,
                        new_value=None,
                        description=f"Package removed: {old_dict[key].package_name}",
                    )
                ],
            )
            changes.append(change)

        # Detect MODIFIED packages
        common_keys = set(old_dict.keys()) & set(new_dict.keys())
        for key in common_keys:
            old_pkg = old_dict[key]
            new_pkg = new_dict[key]

            diffs = self._compare_packages(old_pkg, new_pkg)
            if diffs:
                severity = self._calculate_severity(diffs)
                change = RateChange(
                    canonical_key=key,
                    change_type=ChangeType.MODIFIED,
                    severity=severity,
                    old_package=old_pkg,
                    new_package=new_pkg,
                    diff=diffs,
                )
                changes.append(change)

        logger.info(
            "change_detection_completed",
            bank=bank.value,
            total_changes=len(changes),
            new=len(new_keys),
            modified=sum(1 for c in changes if c.change_type == ChangeType.MODIFIED),
            removed=len(removed_keys),
        )

        return changes

    def _compare_packages(
        self,
        old_pkg: MortgageRatePackage,
        new_pkg: MortgageRatePackage,
    ) -> List[FieldDiff]:
        """
        Compare two packages and generate field-level diffs.

        Args:
            old_pkg: Old package version
            new_pkg: New package version

        Returns:
            List of FieldDiff objects (empty if no changes)
        """
        diffs = []

        # Compare rate breakdown
        rate_diff = self._compare_rates(old_pkg, new_pkg)
        if rate_diff:
            diffs.append(rate_diff)

        # Compare lock-in period
        if old_pkg.lock_in_months != new_pkg.lock_in_months:
            diffs.append(
                FieldDiff(
                    field="lock_in_months",
                    old_value=str(old_pkg.lock_in_months),
                    new_value=str(new_pkg.lock_in_months),
                    description=f"Lock-in period changed from {old_pkg.lock_in_months} to {new_pkg.lock_in_months} months",
                )
            )

        # Compare features
        if old_pkg.features and new_pkg.features:
            feature_diffs = self._compare_features(old_pkg.features, new_pkg.features)
            diffs.extend(feature_diffs)

        # Compare cashback/subsidy
        if old_pkg.subsidy_cashback_details != new_pkg.subsidy_cashback_details:
            diffs.append(
                FieldDiff(
                    field="subsidy_cashback",
                    old_value=old_pkg.subsidy_cashback_details or "None",
                    new_value=new_pkg.subsidy_cashback_details or "None",
                    description="Cashback/subsidy details changed",
                )
            )

        # Compare clawback
        if old_pkg.clawback_details != new_pkg.clawback_details:
            diffs.append(
                FieldDiff(
                    field="clawback",
                    old_value=old_pkg.clawback_details or "None",
                    new_value=new_pkg.clawback_details or "None",
                    description="Clawback details changed",
                )
            )

        # Compare loan limits
        if old_pkg.minimum_loan_amount != new_pkg.minimum_loan_amount:
            diffs.append(
                FieldDiff(
                    field="minimum_loan",
                    old_value=str(old_pkg.minimum_loan_amount),
                    new_value=str(new_pkg.minimum_loan_amount),
                    description=f"Minimum loan changed from ${old_pkg.minimum_loan_amount:,.0f} to ${new_pkg.minimum_loan_amount:,.0f}",
                )
            )

        if old_pkg.maximum_loan_amount != new_pkg.maximum_loan_amount:
            diffs.append(
                FieldDiff(
                    field="maximum_loan",
                    old_value=str(old_pkg.maximum_loan_amount),
                    new_value=str(new_pkg.maximum_loan_amount),
                    description=f"Maximum loan changed from ${old_pkg.maximum_loan_amount:,.0f} to ${new_pkg.maximum_loan_amount:,.0f}",
                )
            )

        return diffs

    def _compare_rates(
        self,
        old_pkg: MortgageRatePackage,
        new_pkg: MortgageRatePackage,
    ) -> Optional[FieldDiff]:
        """Compare rate breakdowns between packages"""

        # Get effective rate (first year rate for comparison)
        old_rate = old_pkg.rate_breakdown[0].rate_percent if old_pkg.rate_breakdown else 0
        new_rate = new_pkg.rate_breakdown[0].rate_percent if new_pkg.rate_breakdown else 0

        if old_rate != new_rate:
            change_bps = int((new_rate - old_rate) * 100)
            direction = "increased" if change_bps > 0 else "decreased"

            return FieldDiff(
                field="rate",
                old_value=f"{old_rate:.2f}%",
                new_value=f"{new_rate:.2f}%",
                description=f"Rate {direction} by {abs(change_bps)} bps (from {old_rate:.2f}% to {new_rate:.2f}%)",
                change_bps=change_bps,
            )

        return None

    def _compare_features(self, old_features, new_features) -> List[FieldDiff]:
        """Compare package features"""
        diffs = []

        # Convert to dict for comparison
        old_dict = old_features.model_dump()
        new_dict = new_features.model_dump()

        for field, old_value in old_dict.items():
            new_value = new_dict.get(field)
            if old_value != new_value:
                diffs.append(
                    FieldDiff(
                        field=f"features.{field}",
                        old_value=str(old_value),
                        new_value=str(new_value),
                        description=f"Feature '{field}' changed",
                    )
                )

        return diffs

    def _calculate_severity(self, diffs: List[FieldDiff]) -> ChangeSeverity:
        """
        Calculate change severity based on diffs.

        Rules:
        - MAJOR: Rate change >20bps, or removal of key features
        - MINOR: Rate change 10-20bps, lock-in changes, feature changes
        - TRIVIAL: Cosmetic changes only
        """

        # Check for rate changes
        for diff in diffs:
            if diff.field == "rate" and diff.change_bps is not None:
                abs_bps = abs(diff.change_bps)
                if abs_bps >= self.major_threshold_bps:
                    return ChangeSeverity.MAJOR
                elif abs_bps >= self.minor_threshold_bps:
                    return ChangeSeverity.MINOR

        # Check for significant feature changes
        significant_fields = ["lock_in_months", "subsidy_cashback", "minimum_loan", "maximum_loan"]
        for diff in diffs:
            if diff.field in significant_fields:
                return ChangeSeverity.MINOR

        # Default to trivial for other changes
        return ChangeSeverity.TRIVIAL

    def generate_change_summary(
        self,
        bank: Bank,
        changes: List[RateChange],
    ) -> Dict:
        """
        Generate human-readable change summary.

        Args:
            bank: Bank name
            changes: List of detected changes

        Returns:
            Summary dict with statistics and highlights
        """
        summary = {
            "bank": bank.value,
            "total_changes": len(changes),
            "by_type": {
                "new": sum(1 for c in changes if c.change_type == ChangeType.NEW),
                "modified": sum(1 for c in changes if c.change_type == ChangeType.MODIFIED),
                "removed": sum(1 for c in changes if c.change_type == ChangeType.REMOVED),
            },
            "by_severity": {
                "major": sum(1 for c in changes if c.severity == ChangeSeverity.MAJOR),
                "minor": sum(1 for c in changes if c.severity == ChangeSeverity.MINOR),
                "trivial": sum(1 for c in changes if c.severity == ChangeSeverity.TRIVIAL),
            },
            "highlights": [],
            "timestamp": datetime.now().isoformat(),
        }

        # Add highlights for major changes
        for change in changes:
            if change.severity == ChangeSeverity.MAJOR:
                if change.change_type == ChangeType.MODIFIED and change.new_package:
                    rate_diff = next((d for d in change.diff if d.field == "rate"), None)
                    if rate_diff:
                        summary["highlights"].append({
                            "package": change.new_package.package_name,
                            "change": rate_diff.description,
                            "severity": "major",
                        })

        # Add highlights for new competitive rates
        for change in changes:
            if change.change_type == ChangeType.NEW and change.new_package:
                rate = change.new_package.rate_breakdown[0].rate_percent
                if rate < 2.5:  # Competitive threshold
                    summary["highlights"].append({
                        "package": change.new_package.package_name,
                        "change": f"New competitive package at {rate:.2f}%",
                        "severity": "minor",
                    })

        logger.info(
            "change_summary_generated",
            bank=bank.value,
            total_changes=summary["total_changes"],
            major_changes=summary["by_severity"]["major"],
        )

        return summary

    def should_notify(self, changes: List[RateChange]) -> bool:
        """
        Determine if changes warrant notification.

        Args:
            changes: List of detected changes

        Returns:
            True if notification should be sent
        """
        # Notify if any major changes
        if any(c.severity == ChangeSeverity.MAJOR for c in changes):
            return True

        # Notify if 3+ minor changes
        minor_count = sum(1 for c in changes if c.severity == ChangeSeverity.MINOR)
        if minor_count >= 3:
            return True

        # Notify if any removals
        if any(c.change_type == ChangeType.REMOVED for c in changes):
            return True

        return False
