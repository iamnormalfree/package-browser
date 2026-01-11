"""Canonical key generation for package deduplication"""
import hashlib
from typing import List
from ..models import Bank, PropertyType, LoanPurpose


def generate_canonical_key(
    bank: Bank,
    package_name: str,
    property_types: List[PropertyType],
    purposes: List[LoanPurpose],
) -> str:
    """
    Generate canonical key for mortgage package deduplication.

    Format: {bank}:{normalized_package}:{property_types}:{purposes}
    Example: DBS:3M_SORA_0.70:Private:Refinance

    Args:
        bank: Bank enum
        package_name: Package name (e.g., "3M SORA + 0.70%")
        property_types: List of property types
        purposes: List of loan purposes

    Returns:
        Canonical key string
    """
    # Normalize package name: remove special chars, lowercase, collapse spaces
    normalized_package = (
        package_name
        .replace("+", "")
        .replace("%", "")
        .replace(" ", "_")
        .replace("__", "_")
        .strip("_")
    )

    # Sort property types and purposes for consistency
    sorted_properties = "_".join(sorted([pt.value for pt in property_types]))
    sorted_purposes = "_".join(sorted([p.value for p in purposes]))

    # Construct canonical key
    canonical_key = f"{bank.value}:{normalized_package}:{sorted_properties}:{sorted_purposes}"

    return canonical_key


def generate_hash(content: str) -> str:
    """
    Generate SHA256 hash of content.

    Used for change detection - comparing entire bank snapshots.

    Args:
        content: Content to hash (typically JSON string)

    Returns:
        SHA256 hex digest
    """
    return hashlib.sha256(content.encode("utf-8")).hexdigest()
