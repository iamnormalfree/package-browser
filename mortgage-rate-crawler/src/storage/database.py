"""SQLite database layer for mortgage rate storage"""
import sqlite3
import json
from typing import List, Optional, Dict, Any
from datetime import datetime, timedelta
from pathlib import Path
import structlog

from ..models import (
    MortgageRatePackage,
    Bank,
    RateChange,
    ChangeType,
)
from ..utils.canonical import generate_hash

logger = structlog.get_logger(__name__)


class DatabaseError(Exception):
    """Base exception for database errors"""
    pass


class MortgageRateDatabase:
    """
    SQLite database for storing mortgage rate packages and change history.

    Schema:
    - packages: Current and historical rate packages
    - changes: Audit trail of rate changes
    - snapshots: Point-in-time bank snapshots (for rollback)
    """

    def __init__(self, db_path: str = "data/rates.db"):
        """Initialize database connection and create tables"""
        self.db_path = Path(db_path)
        self.db_path.parent.mkdir(parents=True, exist_ok=True)

        self.conn = sqlite3.connect(
            str(self.db_path),
            check_same_thread=False,
            isolation_level=None,  # Autocommit mode
        )
        self.conn.row_factory = sqlite3.Row  # Dict-like access

        self._create_tables()
        logger.info("database_initialized", db_path=str(self.db_path))

    def _create_tables(self):
        """Create database schema"""
        cursor = self.conn.cursor()

        # Packages table - stores all rate packages (current + historical)
        cursor.execute("""
            CREATE TABLE IF NOT EXISTS packages (
                id TEXT PRIMARY KEY,
                canonical_key TEXT NOT NULL,
                bank TEXT NOT NULL,
                bank_full_name TEXT NOT NULL,
                package_name TEXT NOT NULL,
                package_type TEXT NOT NULL,
                property_type TEXT NOT NULL,
                purpose TEXT NOT NULL,
                rate_breakdown TEXT NOT NULL,
                lock_in_months INTEGER NOT NULL,
                clawback_details TEXT,
                subsidy_cashback_details TEXT,
                features TEXT NOT NULL,
                eligibility TEXT,
                minimum_loan_amount REAL,
                maximum_loan_amount REAL,
                minimum_property_value REAL,
                maximum_ltv_percent REAL,
                crawled_at TEXT NOT NULL,
                source_url TEXT NOT NULL,
                crawl_strategy TEXT NOT NULL,
                is_active BOOLEAN DEFAULT 1,
                deprecated_at TEXT,
                created_at TEXT NOT NULL,
                updated_at TEXT NOT NULL,
                UNIQUE(canonical_key, crawled_at)
            )
        """)

        # Indexes for common queries
        cursor.execute("""
            CREATE INDEX IF NOT EXISTS idx_packages_bank
            ON packages(bank)
        """)
        cursor.execute("""
            CREATE INDEX IF NOT EXISTS idx_packages_canonical_key
            ON packages(canonical_key)
        """)
        cursor.execute("""
            CREATE INDEX IF NOT EXISTS idx_packages_active
            ON packages(is_active) WHERE is_active = 1
        """)
        cursor.execute("""
            CREATE INDEX IF NOT EXISTS idx_packages_crawled_at
            ON packages(crawled_at DESC)
        """)

        # Changes table - audit trail of rate changes
        cursor.execute("""
            CREATE TABLE IF NOT EXISTS changes (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                bank TEXT NOT NULL,
                canonical_key TEXT,
                change_type TEXT NOT NULL,
                severity TEXT NOT NULL,
                old_package TEXT,
                new_package TEXT,
                diff TEXT NOT NULL,
                detected_at TEXT NOT NULL,
                created_at TEXT NOT NULL
            )
        """)

        cursor.execute("""
            CREATE INDEX IF NOT EXISTS idx_changes_bank
            ON changes(bank)
        """)
        cursor.execute("""
            CREATE INDEX IF NOT EXISTS idx_changes_detected_at
            ON changes(detected_at DESC)
        """)

        # Snapshots table - point-in-time bank snapshots
        cursor.execute("""
            CREATE TABLE IF NOT EXISTS snapshots (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                bank TEXT NOT NULL,
                snapshot_hash TEXT NOT NULL,
                packages_json TEXT NOT NULL,
                package_count INTEGER NOT NULL,
                crawled_at TEXT NOT NULL,
                created_at TEXT NOT NULL,
                UNIQUE(bank, snapshot_hash)
            )
        """)

        cursor.execute("""
            CREATE INDEX IF NOT EXISTS idx_snapshots_bank
            ON snapshots(bank)
        """)
        cursor.execute("""
            CREATE INDEX IF NOT EXISTS idx_snapshots_crawled_at
            ON snapshots(crawled_at DESC)
        """)

        self.conn.commit()
        logger.debug("database_tables_created")

    def save_packages(
        self,
        packages: List[MortgageRatePackage],
        deprecate_missing: bool = True
    ) -> Dict[str, int]:
        """
        Save mortgage rate packages to database.

        Args:
            packages: List of packages to save
            deprecate_missing: If True, mark existing packages not in new list as inactive

        Returns:
            Dict with counts: {"inserted": X, "updated": Y, "deprecated": Z}
        """
        if not packages:
            logger.warning("save_packages_empty_list")
            return {"inserted": 0, "updated": 0, "deprecated": 0}

        cursor = self.conn.cursor()
        stats = {"inserted": 0, "updated": 0, "deprecated": 0}

        bank = packages[0].bank.value
        crawled_at = packages[0].crawled_at.isoformat()
        now = datetime.now().isoformat()

        # Get current active canonical keys for this bank
        cursor.execute("""
            SELECT canonical_key FROM packages
            WHERE bank = ? AND is_active = 1
        """, (bank,))
        active_keys = {row["canonical_key"] for row in cursor.fetchall()}

        # Insert or update each package
        new_keys = set()
        for pkg in packages:
            new_keys.add(pkg.canonical_key)

            # Check if package already exists (by canonical_key + crawled_at)
            cursor.execute("""
                SELECT id FROM packages
                WHERE canonical_key = ? AND crawled_at = ?
            """, (pkg.canonical_key, crawled_at))
            existing = cursor.fetchone()

            if existing:
                # Update existing package
                cursor.execute("""
                    UPDATE packages SET
                        package_name = ?,
                        rate_breakdown = ?,
                        lock_in_months = ?,
                        features = ?,
                        updated_at = ?
                    WHERE id = ?
                """, (
                    pkg.package_name,
                    json.dumps([rb.model_dump() for rb in pkg.rate_breakdown]),
                    pkg.lock_in_months,
                    json.dumps(pkg.features.model_dump() if pkg.features else {}),
                    now,
                    existing["id"],
                ))
                stats["updated"] += 1
            else:
                # Insert new package
                cursor.execute("""
                    INSERT INTO packages (
                        id, canonical_key, bank, bank_full_name, package_name,
                        package_type, property_type, purpose, rate_breakdown,
                        lock_in_months, clawback_details, subsidy_cashback_details,
                        features, eligibility, minimum_loan_amount, maximum_loan_amount,
                        minimum_property_value, maximum_ltv_percent, crawled_at,
                        source_url, crawl_strategy, is_active, created_at, updated_at
                    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                """, (
                    pkg.id,
                    pkg.canonical_key,
                    pkg.bank.value,
                    pkg.bank_full_name,
                    pkg.package_name,
                    pkg.package_type.value,
                    json.dumps([pt.value for pt in pkg.property_type]),
                    json.dumps([p.value for p in pkg.purpose]),
                    json.dumps([rb.model_dump() for rb in pkg.rate_breakdown]),
                    pkg.lock_in_months,
                    pkg.clawback_details,
                    pkg.subsidy_cashback_details,
                    json.dumps(pkg.features.model_dump() if pkg.features else {}),
                    json.dumps(pkg.eligibility) if pkg.eligibility else None,
                    pkg.minimum_loan_amount,
                    pkg.maximum_loan_amount,
                    pkg.minimum_property_value,
                    pkg.maximum_ltv_percent,
                    crawled_at,
                    pkg.source_url,
                    pkg.crawl_strategy,
                    True,
                    now,
                    now,
                ))
                stats["inserted"] += 1

        # Deprecate packages that are no longer present
        if deprecate_missing:
            deprecated_keys = active_keys - new_keys
            if deprecated_keys:
                placeholders = ",".join("?" * len(deprecated_keys))
                cursor.execute(f"""
                    UPDATE packages SET
                        is_active = 0,
                        deprecated_at = ?
                    WHERE bank = ?
                        AND canonical_key IN ({placeholders})
                        AND is_active = 1
                """, (now, bank, *deprecated_keys))
                stats["deprecated"] = cursor.rowcount

        self.conn.commit()

        logger.info(
            "packages_saved",
            bank=bank,
            inserted=stats["inserted"],
            updated=stats["updated"],
            deprecated=stats["deprecated"],
        )

        return stats

    def get_active_packages(
        self,
        bank: Optional[Bank] = None
    ) -> List[MortgageRatePackage]:
        """
        Get all active packages, optionally filtered by bank.

        Args:
            bank: Optional bank filter

        Returns:
            List of active MortgageRatePackage objects
        """
        cursor = self.conn.cursor()

        if bank:
            cursor.execute("""
                SELECT * FROM packages
                WHERE bank = ? AND is_active = 1
                ORDER BY bank, package_name
            """, (bank.value,))
        else:
            cursor.execute("""
                SELECT * FROM packages
                WHERE is_active = 1
                ORDER BY bank, package_name
            """)

        packages = [self._row_to_package(row) for row in cursor.fetchall()]

        logger.debug(
            "active_packages_retrieved",
            bank=bank.value if bank else "all",
            count=len(packages),
        )

        return packages

    def get_package_history(
        self,
        canonical_key: str,
        days: int = 90
    ) -> List[MortgageRatePackage]:
        """
        Get historical versions of a package.

        Args:
            canonical_key: Canonical key of package
            days: Number of days of history to retrieve

        Returns:
            List of package versions, newest first
        """
        cursor = self.conn.cursor()
        cutoff = (datetime.now() - timedelta(days=days)).isoformat()

        cursor.execute("""
            SELECT * FROM packages
            WHERE canonical_key = ? AND crawled_at >= ?
            ORDER BY crawled_at DESC
        """, (canonical_key, cutoff))

        packages = [self._row_to_package(row) for row in cursor.fetchall()]

        logger.debug(
            "package_history_retrieved",
            canonical_key=canonical_key,
            versions=len(packages),
        )

        return packages

    def save_changes(self, changes: List[RateChange], bank: Bank):
        """
        Save rate changes to audit trail.

        Args:
            changes: List of RateChange objects
            bank: Bank that changed
        """
        if not changes:
            return

        cursor = self.conn.cursor()
        now = datetime.now().isoformat()

        for change in changes:
            cursor.execute("""
                INSERT INTO changes (
                    bank, canonical_key, change_type, severity,
                    old_package, new_package, diff, detected_at, created_at
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
            """, (
                bank.value,
                change.canonical_key if hasattr(change, 'canonical_key') else None,
                change.change_type.value,
                change.severity.value,
                json.dumps(change.old_package.model_dump(), default=str) if change.old_package else None,
                json.dumps(change.new_package.model_dump(), default=str) if change.new_package else None,
                json.dumps([d.model_dump() for d in change.diff], default=str),
                now,
                now,
            ))

        self.conn.commit()

        logger.info(
            "changes_saved",
            bank=bank.value,
            count=len(changes),
        )

    def get_recent_changes(
        self,
        bank: Optional[Bank] = None,
        days: int = 30
    ) -> List[Dict[str, Any]]:
        """
        Get recent rate changes.

        Args:
            bank: Optional bank filter
            days: Number of days to look back

        Returns:
            List of change records
        """
        cursor = self.conn.cursor()
        cutoff = (datetime.now() - timedelta(days=days)).isoformat()

        if bank:
            cursor.execute("""
                SELECT * FROM changes
                WHERE bank = ? AND detected_at >= ?
                ORDER BY detected_at DESC
            """, (bank.value, cutoff))
        else:
            cursor.execute("""
                SELECT * FROM changes
                WHERE detected_at >= ?
                ORDER BY detected_at DESC
            """, (cutoff,))

        changes = [dict(row) for row in cursor.fetchall()]

        logger.debug(
            "recent_changes_retrieved",
            bank=bank.value if bank else "all",
            count=len(changes),
        )

        return changes

    def save_snapshot(
        self,
        bank: Bank,
        packages: List[MortgageRatePackage]
    ) -> str:
        """
        Save point-in-time snapshot of all bank packages.

        Args:
            bank: Bank to snapshot
            packages: List of packages

        Returns:
            Snapshot hash
        """
        cursor = self.conn.cursor()
        now = datetime.now().isoformat()

        # Serialize packages to JSON
        packages_json = json.dumps(
            [pkg.model_dump() for pkg in packages],
            default=str,
        )

        # Generate hash
        snapshot_hash = generate_hash(packages_json)

        # Check if identical snapshot already exists
        cursor.execute("""
            SELECT id FROM snapshots
            WHERE bank = ? AND snapshot_hash = ?
        """, (bank.value, snapshot_hash))

        if cursor.fetchone():
            logger.debug(
                "snapshot_already_exists",
                bank=bank.value,
                hash=snapshot_hash[:8],
            )
            return snapshot_hash

        # Insert new snapshot
        cursor.execute("""
            INSERT INTO snapshots (
                bank, snapshot_hash, packages_json,
                package_count, crawled_at, created_at
            ) VALUES (?, ?, ?, ?, ?, ?)
        """, (
            bank.value,
            snapshot_hash,
            packages_json,
            len(packages),
            packages[0].crawled_at.isoformat() if packages else now,
            now,
        ))

        self.conn.commit()

        logger.info(
            "snapshot_saved",
            bank=bank.value,
            hash=snapshot_hash[:8],
            packages=len(packages),
        )

        return snapshot_hash

    def get_latest_snapshot(self, bank: Bank) -> Optional[Dict[str, Any]]:
        """
        Get most recent snapshot for bank.

        Args:
            bank: Bank to query

        Returns:
            Snapshot record or None
        """
        cursor = self.conn.cursor()

        cursor.execute("""
            SELECT * FROM snapshots
            WHERE bank = ?
            ORDER BY crawled_at DESC
            LIMIT 1
        """, (bank.value,))

        row = cursor.fetchone()
        return dict(row) if row else None

    def cleanup_old_data(self, retention_days: int = 90):
        """
        Clean up old historical data beyond retention period.

        Args:
            retention_days: Number of days to retain
        """
        cursor = self.conn.cursor()
        cutoff = (datetime.now() - timedelta(days=retention_days)).isoformat()

        # Delete old inactive packages
        cursor.execute("""
            DELETE FROM packages
            WHERE is_active = 0 AND deprecated_at < ?
        """, (cutoff,))
        deleted_packages = cursor.rowcount

        # Delete old changes
        cursor.execute("""
            DELETE FROM changes
            WHERE detected_at < ?
        """, (cutoff,))
        deleted_changes = cursor.rowcount

        # Delete old snapshots (keep latest 3 per bank)
        cursor.execute("""
            DELETE FROM snapshots
            WHERE id NOT IN (
                SELECT id FROM snapshots s1
                WHERE (
                    SELECT COUNT(*) FROM snapshots s2
                    WHERE s2.bank = s1.bank AND s2.crawled_at >= s1.crawled_at
                ) <= 3
            )
        """)
        deleted_snapshots = cursor.rowcount

        self.conn.commit()

        logger.info(
            "cleanup_completed",
            retention_days=retention_days,
            deleted_packages=deleted_packages,
            deleted_changes=deleted_changes,
            deleted_snapshots=deleted_snapshots,
        )

    def _row_to_package(self, row: sqlite3.Row) -> MortgageRatePackage:
        """Convert database row to MortgageRatePackage"""
        from ..models import PropertyType, LoanPurpose, RateType, RateBreakdown, PackageFeatures

        return MortgageRatePackage(
            id=row["id"],
            canonical_key=row["canonical_key"],
            bank=Bank(row["bank"]),
            bank_full_name=row["bank_full_name"],
            package_name=row["package_name"],
            package_type=RateType(row["package_type"]),
            property_type=[PropertyType(pt) for pt in json.loads(row["property_type"])],
            purpose=[LoanPurpose(p) for p in json.loads(row["purpose"])],
            rate_breakdown=[
                RateBreakdown(**rb) for rb in json.loads(row["rate_breakdown"])
            ],
            lock_in_months=row["lock_in_months"],
            clawback_details=row["clawback_details"],
            subsidy_cashback_details=row["subsidy_cashback_details"],
            features=PackageFeatures(**json.loads(row["features"])) if row["features"] else None,
            eligibility=json.loads(row["eligibility"]) if row["eligibility"] else None,
            minimum_loan_amount=row["minimum_loan_amount"],
            maximum_loan_amount=row["maximum_loan_amount"],
            minimum_property_value=row["minimum_property_value"],
            maximum_ltv_percent=row["maximum_ltv_percent"],
            crawled_at=datetime.fromisoformat(row["crawled_at"]),
            source_url=row["source_url"],
            crawl_strategy=row["crawl_strategy"],
        )

    def close(self):
        """Close database connection"""
        if self.conn:
            self.conn.close()
            logger.info("database_closed")

    def __enter__(self):
        """Context manager entry"""
        return self

    def __exit__(self, exc_type, exc_val, exc_tb):
        """Context manager exit"""
        self.close()
