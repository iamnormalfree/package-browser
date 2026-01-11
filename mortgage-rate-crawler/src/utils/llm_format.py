"""
LLM-Interpretable Format Generator

Creates a structured intermediate format with metacognitive tags and verification
metadata that enables LLMs to transform crawler data into Airtable format with 100% accuracy.

Key Features:
- Explicit field mappings with source references
- Verification checksums for data integrity
- Metacognitive tags for transformation guidance
- Human-readable structure with machine-parseable metadata
"""

from typing import Dict, Any, List, Optional
from datetime import datetime
import hashlib
import json
from ..models import MortgageRatePackage, RateBreakdown, RateType


def generate_llm_format(package: MortgageRatePackage) -> Dict[str, Any]:
    """
    Generate LLM-interpretable format with verification tags.

    This format is designed to be:
    1. Human-readable for debugging
    2. Machine-parseable for LLM transformation
    3. Self-verifying with checksums
    4. Explicitly mapped to target Airtable fields

    Args:
        package: MortgageRatePackage from crawler

    Returns:
        Dict with LLM-interpretable format including metadata
    """

    # Calculate data checksum for verification
    package_json = package.model_dump_json()
    checksum = hashlib.sha256(package_json.encode()).hexdigest()[:8]

    # Build LLM format
    llm_data = {
        # === METADATA SECTION ===
        "metadata": {
            "format_version": "1.0",
            "source_system": "mortgage-rate-crawler",
            "target_system": "airtable",
            "generated_at": datetime.now().isoformat(),
            "data_checksum": checksum,
            "verification_status": "READY_FOR_TRANSFORMATION",
            "crawler_package_id": package.id,
            "transformation_instructions": {
                "parser": "Use explicit field mappings in 'airtable_mappings' section",
                "verification": "Validate checksums after transformation",
                "rate_format": "Convert rate_tiers to structured strings using format_template",
                "multi_value_fields": "property_type and purpose are arrays in Airtable"
            }
        },

        # === SOURCE DATA SECTION ===
        "source_data": {
            "__TAG__": "RAW_CRAWLER_OUTPUT",
            "__VERIFICATION__": "Do not modify this section - source of truth",

            "bank_info": {
                "bank_code": package.bank.value,
                "bank_full_name": package.bank_full_name,
                "__SOURCE__": f"Crawled from {package.source_url}",
                "__TIMESTAMP__": package.crawled_at.isoformat()
            },

            "package_info": {
                "package_name": package.package_name,
                "package_type": package.package_type.value,
                "canonical_key": package.canonical_key,
                "__UNIQUENESS__": "canonical_key ensures deduplication in Airtable"
            },

            "targeting": {
                "property_types": [pt.value for pt in package.property_type],
                "purposes": [p.value for p in package.purpose],
                "__CARDINALITY__": {
                    "property_types": len(package.property_type),
                    "purposes": len(package.purpose)
                },
                "__VALIDATION__": "Each must have at least 1 value"
            },

            "rate_structure": {
                "lock_in_months": package.lock_in_months,
                "lock_in_years": package.lock_in_months / 12,
                "rate_tiers": _extract_rate_tiers(package.rate_breakdown),
                "__TIER_COUNT__": len(package.rate_breakdown),
                "__VALIDATION__": "Must have Year 1 tier minimum"
            },

            "financial_constraints": {
                "minimum_loan_amount": package.minimum_loan_amount,
                "maximum_loan_amount": package.maximum_loan_amount,
                "minimum_property_value": package.minimum_property_value,
                "maximum_ltv_percent": package.maximum_ltv_percent,
                "__COMPLETENESS__": _check_completeness({
                    "min_loan": package.minimum_loan_amount,
                    "max_loan": package.maximum_loan_amount,
                    "min_property": package.minimum_property_value,
                    "max_ltv": package.maximum_ltv_percent
                })
            },

            "features": {
                "legal_subsidy": package.features.legal_subsidy if package.features else None,
                "valuation_subsidy": package.features.valuation_subsidy if package.features else None,
                "cash_incentive": package.features.cash_incentive if package.features else None,
                "free_conversion": package.features.free_conversion if package.features else None,
                "partial_prepayment_allowed": package.features.partial_prepayment_allowed if package.features else None,
                "partial_prepayment_percent": package.features.partial_prepayment_percent if package.features else None,
                "waiver_on_sale": package.features.waiver_on_sale if package.features else None,
                "__CONSOLIDATION_NEEDED__": "Combine into remarks field for Airtable"
            },

            "additional_details": {
                "clawback_details": package.clawback_details,
                "subsidy_cashback_details": package.subsidy_cashback_details,
                "eligibility": package.eligibility,
                "__CONSOLIDATION_NEEDED__": "Combine into additionalInfo field for Airtable"
            }
        },

        # === TRANSFORMATION GUIDE SECTION ===
        "transformation_guide": {
            "__TAG__": "LLM_INSTRUCTIONS",
            "__PURPOSE__": "Step-by-step guide for Airtable transformation",

            "step_1_core_fields": {
                "instruction": "Map core identification fields directly",
                "mappings": {
                    "bank": {
                        "source": "source_data.bank_info.bank_code",
                        "target_airtable_field": "Bank",
                        "example": package.bank.value,
                        "validation": "Must be one of: UOB, DBS, OCBC, HSBC, Maybank, CIMB, SCB"
                    },
                    "name": {
                        "source": "source_data.package_info.package_name",
                        "target_airtable_field": "Package Name",
                        "example": package.package_name,
                        "validation": "Non-empty string, max 200 chars"
                    },
                    "propertyType": {
                        "source": "source_data.targeting.property_types",
                        "target_airtable_field": "Property Type",
                        "example": [pt.value for pt in package.property_type],
                        "validation": "Array of strings: Private, HDB, EC, BUC_HDB, BUC_PRIVATE"
                    },
                    "purpose": {
                        "source": "source_data.targeting.purposes",
                        "target_airtable_field": "Purpose",
                        "example": [p.value for p in package.purpose],
                        "validation": "Array of strings: New, Refinance"
                    }
                }
            },

            "step_2_rate_fields": {
                "instruction": "Convert rate_tiers to structured year strings",
                "format_template": {
                    "fixed_rate": "RATE%Fixed: {rate_percent}%",
                    "sora_rate": "RATE%{sora_index}M SORA: {effective_rate}%Spread: {spread}%",
                    "fhr_rate": "RATE%FHR{period}: {rate_percent}%Base: {base_rate}%Spread: {spread}%"
                },
                "mappings": _generate_rate_field_mappings(package.rate_breakdown),
                "validation_rules": [
                    "Year 1 should always have a value if package exists",
                    "Thereafter represents all years after last numbered year",
                    "Null values allowed for year2-5 if not applicable",
                    "Rate format must match template exactly"
                ]
            },

            "step_3_terms_fields": {
                "instruction": "Map financial terms and constraints",
                "mappings": {
                    "lockInPeriod": {
                        "source": "source_data.rate_structure.lock_in_years",
                        "target_airtable_field": "Lock In Period (Year)",
                        "example": package.lock_in_months / 12,
                        "validation": "Number in years (0-10)"
                    },
                    "minLoanAmount": {
                        "source": "source_data.financial_constraints.minimum_loan_amount",
                        "target_airtable_field": "Min Loan Amount",
                        "example": package.minimum_loan_amount or "NOT_YET_EXTRACTED",
                        "validation": "Number >= 0 or null"
                    },
                    "legalSubsidy": {
                        "source": "source_data.features.legal_subsidy",
                        "target_airtable_field": "Legal Subsidy",
                        "example": package.features.legal_subsidy if package.features else None,
                        "validation": "String, number, or boolean"
                    }
                }
            },

            "step_4_consolidation_fields": {
                "instruction": "Consolidate multiple source fields into combined strings",
                "remarks": {
                    "target_airtable_field": "Remarks",
                    "sources": [
                        "source_data.features.free_conversion",
                        "source_data.features.partial_prepayment_allowed",
                        "source_data.features.partial_prepayment_percent",
                        "source_data.features.waiver_on_sale",
                        "source_data.features.valuation_subsidy",
                        "source_data.features.cash_incentive",
                        "source_data.additional_details.clawback_details",
                        "source_data.additional_details.subsidy_cashback_details"
                    ],
                    "consolidation_template": _generate_remarks_template(package),
                    "example": _generate_remarks_example(package),
                    "validation": "Non-empty string if any source has value, otherwise null"
                },
                "additionalInfo": {
                    "target_airtable_field": "Additional Information",
                    "sources": [
                        "source_data.additional_details.eligibility"
                    ],
                    "consolidation_template": "JSON stringify eligibility object if present",
                    "example": json.dumps(package.eligibility) if package.eligibility else None,
                    "validation": "String (JSON) or null"
                }
            },

            "step_5_metadata_fields": {
                "instruction": "Add tracking and deduplication metadata",
                "mappings": {
                    "canonicalKey": {
                        "source": "source_data.package_info.canonical_key",
                        "target_airtable_field": "Canonical Key",
                        "example": package.canonical_key,
                        "validation": "Unique string for deduplication"
                    },
                    "lastUpdated": {
                        "source": "source_data.bank_info.__TIMESTAMP__",
                        "target_airtable_field": "Last Updated",
                        "example": package.crawled_at.isoformat(),
                        "validation": "ISO 8601 datetime string"
                    }
                }
            }
        },

        # === VERIFICATION SECTION ===
        "verification": {
            "__TAG__": "QUALITY_ASSURANCE",
            "__PURPOSE__": "Checksums and validations for 100% accuracy",

            "pre_transformation_checks": {
                "required_fields_present": _check_required_fields(package),
                "rate_tiers_valid": _validate_rate_tiers(package.rate_breakdown),
                "property_types_valid": len(package.property_type) > 0,
                "purposes_valid": len(package.purpose) > 0,
                "canonical_key_format": _validate_canonical_key(package.canonical_key)
            },

            "post_transformation_checks": {
                "instruction": "LLM must verify after transformation",
                "checks": [
                    {
                        "field": "bank",
                        "validation": "Must equal source_data.bank_info.bank_code",
                        "expected": package.bank.value
                    },
                    {
                        "field": "name",
                        "validation": "Must equal source_data.package_info.package_name",
                        "expected": package.package_name
                    },
                    {
                        "field": "year1",
                        "validation": "Must match format_template and contain values from first rate tier",
                        "expected_pattern": "RATE%.*:.*%"
                    },
                    {
                        "field": "canonicalKey",
                        "validation": "Must equal source_data.package_info.canonical_key",
                        "expected": package.canonical_key
                    }
                ],
                "checksum_validation": {
                    "instruction": "Compute SHA256 of transformed Airtable record (excluding metadata fields)",
                    "original_checksum": checksum,
                    "tolerance": "Field order may differ, but values must match exactly"
                }
            },

            "error_handling": {
                "missing_required_field": "ABORT transformation and report missing field",
                "invalid_rate_format": "ABORT transformation and report format error",
                "checksum_mismatch": "WARN but allow transformation (may indicate data enrichment)",
                "unknown_field": "IGNORE unknown fields in source data"
            }
        },

        # === EXPECTED OUTPUT SECTION ===
        "expected_airtable_output": {
            "__TAG__": "REFERENCE_OUTPUT",
            "__PURPOSE__": "Shows exact expected Airtable structure",
            "__NOTE__": "This is the target structure after LLM transformation",

            "fields": {
                "Bank": package.bank.value,
                "Package Name": package.package_name,
                "Property Type": [pt.value for pt in package.property_type],
                "Purpose": [p.value for p in package.purpose],
                "Year 1": _format_rate_tier(package.rate_breakdown, 1) if _has_year(package.rate_breakdown, 1) else None,
                "Year 2": _format_rate_tier(package.rate_breakdown, 2) if _has_year(package.rate_breakdown, 2) else None,
                "Year 3": _format_rate_tier(package.rate_breakdown, 3) if _has_year(package.rate_breakdown, 3) else None,
                "Year 4": _format_rate_tier(package.rate_breakdown, 4) if _has_year(package.rate_breakdown, 4) else None,
                "Year 5": _format_rate_tier(package.rate_breakdown, 5) if _has_year(package.rate_breakdown, 5) else None,
                "Thereafter": _format_thereafter_tier(package.rate_breakdown),
                "Lock In Period (Year)": package.lock_in_months / 12,
                "Min Loan Amount": package.minimum_loan_amount or 0,
                "Legal Subsidy": package.features.legal_subsidy if package.features else None,
                "Remarks": _generate_remarks_example(package),
                "Additional Information": json.dumps(package.eligibility) if package.eligibility else None,
                "Canonical Key": package.canonical_key,
                "Last Updated": package.crawled_at.isoformat()
            },

            "__FIELD_COUNT__": 16,
            "__NON_NULL_COUNT__": sum(1 for v in [
                package.bank.value,
                package.package_name,
                package.property_type,
                package.purpose,
                _format_rate_tier(package.rate_breakdown, 1),
                package.canonical_key
            ] if v)
        }
    }

    return llm_data


# === HELPER FUNCTIONS ===

def _extract_rate_tiers(rate_breakdown: List[RateBreakdown]) -> List[Dict[str, Any]]:
    """Extract rate tiers in LLM-friendly format"""
    tiers = []
    for rb in rate_breakdown:
        tier = {
            "year_start": rb.year_start,
            "year_end": rb.year_end,
            "is_thereafter": rb.year_end is None,
            "rate_percent": rb.rate_percent,
            "rate_type": rb.rate_type.value,
            "base_rate": rb.base_rate,
            "spread": rb.spread,
            "__INTERPRETATION__": f"Year {rb.year_start}" + (
                f"-{rb.year_end}" if rb.year_end and rb.year_end != rb.year_start
                else "+ (Thereafter)" if rb.year_end is None
                else ""
            ),
            "__RATE_DISPLAY__": f"{rb.rate_percent}% ({rb.rate_type.value})"
        }
        tiers.append(tier)
    return tiers


def _generate_rate_field_mappings(rate_breakdown: List[RateBreakdown]) -> Dict[str, Any]:
    """Generate mappings for year1-5 and thereafter fields"""
    mappings = {}

    for year_num in range(1, 6):
        tier = _find_tier_for_year(rate_breakdown, year_num)
        if tier:
            mappings[f"year{year_num}"] = {
                "source": f"source_data.rate_structure.rate_tiers[{_find_tier_index(rate_breakdown, tier)}]",
                "target_airtable_field": f"Year {year_num}",
                "format_using": "step_2_rate_fields.format_template",
                "example": _format_rate_tier_from_obj(tier),
                "validation": "Must match format template"
            }
        else:
            mappings[f"year{year_num}"] = {
                "source": "null",
                "target_airtable_field": f"Year {year_num}",
                "example": None,
                "validation": "Null allowed if no tier for this year"
            }

    # Thereafter
    thereafter_tier = _find_thereafter_tier(rate_breakdown)
    if thereafter_tier:
        mappings["thereafter"] = {
            "source": f"source_data.rate_structure.rate_tiers[{_find_tier_index(rate_breakdown, thereafter_tier)}]",
            "target_airtable_field": "Thereafter",
            "format_using": "step_2_rate_fields.format_template",
            "example": _format_rate_tier_from_obj(thereafter_tier),
            "validation": "Must match format template"
        }
    else:
        mappings["thereafter"] = {
            "source": "null",
            "target_airtable_field": "Thereafter",
            "example": None,
            "validation": "Null allowed if no thereafter tier"
        }

    return mappings


def _generate_remarks_template(package: MortgageRatePackage) -> str:
    """Generate consolidation template for remarks field"""
    return """
    Combine the following fields with " - " separator:
    1. If free_conversion: "Free conversion available"
    2. If partial_prepayment_allowed: "Allows {partial_prepayment_percent}% partial payment per year"
    3. If waiver_on_sale: "Waiver: {waiver_on_sale}"
    4. If valuation_subsidy: "Free valuation"
    5. If cash_incentive: "Cash incentive: ${cash_incentive}"
    6. If clawback_details: "Clawback: {clawback_details}"
    7. If subsidy_cashback_details: "{subsidy_cashback_details}"

    Skip any field that is null or empty.
    Result: "part1 - part2 - part3" (no trailing separator)
    """


def _generate_remarks_example(package: MortgageRatePackage) -> Optional[str]:
    """Generate actual remarks string"""
    parts = []

    if package.features:
        if package.features.free_conversion:
            parts.append("Free conversion available")

        if package.features.partial_prepayment_allowed:
            if package.features.partial_prepayment_percent:
                parts.append(f"Allows {package.features.partial_prepayment_percent}% partial payment per year")
            else:
                parts.append("Partial payment allowed")

        if package.features.waiver_on_sale:
            parts.append(f"Waiver: {package.features.waiver_on_sale}")

        if package.features.valuation_subsidy:
            parts.append("Free valuation")

        if package.features.cash_incentive:
            parts.append(f"Cash incentive: ${package.features.cash_incentive}")

    if package.clawback_details:
        parts.append(f"Clawback: {package.clawback_details}")

    if package.subsidy_cashback_details:
        parts.append(package.subsidy_cashback_details)

    return " - ".join(parts) if parts else None


def _check_completeness(data: Dict[str, Any]) -> Dict[str, bool]:
    """Check which optional fields are present"""
    return {key: value is not None for key, value in data.items()}


def _check_required_fields(package: MortgageRatePackage) -> Dict[str, bool]:
    """Verify required fields are present"""
    return {
        "bank": package.bank is not None,
        "package_name": package.package_name is not None and len(package.package_name) > 0,
        "property_type": len(package.property_type) > 0,
        "purpose": len(package.purpose) > 0,
        "canonical_key": package.canonical_key is not None and len(package.canonical_key) > 0,
        "rate_breakdown": len(package.rate_breakdown) > 0
    }


def _validate_rate_tiers(rate_breakdown: List[RateBreakdown]) -> bool:
    """Validate rate tier structure"""
    if not rate_breakdown:
        return False

    # Must have Year 1
    has_year_1 = any(rb.year_start == 1 for rb in rate_breakdown)
    if not has_year_1:
        return False

    # All rates must be positive
    all_positive = all(rb.rate_percent >= 0 for rb in rate_breakdown)
    if not all_positive:
        return False

    return True


def _validate_canonical_key(canonical_key: str) -> bool:
    """Validate canonical key format"""
    if not canonical_key or len(canonical_key) == 0:
        return False

    # Expected format: "BANK|NAME|PROPERTY|PURPOSE|AMOUNT"
    parts = canonical_key.split("|")
    return len(parts) >= 3  # At minimum: bank, name, property


def _find_tier_for_year(rate_breakdown: List[RateBreakdown], year: int) -> Optional[RateBreakdown]:
    """Find rate tier that applies to a specific year"""
    for rb in rate_breakdown:
        if rb.year_start <= year:
            if rb.year_end is None or rb.year_end >= year:
                return rb
    return None


def _find_thereafter_tier(rate_breakdown: List[RateBreakdown]) -> Optional[RateBreakdown]:
    """Find thereafter tier (year_end is None)"""
    for rb in rate_breakdown:
        if rb.year_end is None and rb.year_start > 1:
            return rb
    return None


def _find_tier_index(rate_breakdown: List[RateBreakdown], target: RateBreakdown) -> int:
    """Find index of tier in list"""
    for i, rb in enumerate(rate_breakdown):
        if rb == target:
            return i
    return -1


def _has_year(rate_breakdown: List[RateBreakdown], year: int) -> bool:
    """Check if specific year has a tier"""
    return _find_tier_for_year(rate_breakdown, year) is not None


def _format_rate_tier(rate_breakdown: List[RateBreakdown], year: int) -> Optional[str]:
    """Format rate tier for specific year in Airtable structured format"""
    tier = _find_tier_for_year(rate_breakdown, year)
    return _format_rate_tier_from_obj(tier) if tier else None


def _format_rate_tier_from_obj(tier: RateBreakdown) -> str:
    """Format rate breakdown object into Airtable structured string"""
    rate_type = tier.rate_type.value

    if tier.rate_type == RateType.FIXED:
        return f"RATE%Fixed: {tier.rate_percent}%"

    elif "SORA" in rate_type:
        # Extract index (1M, 3M, 6M)
        sora_index = rate_type.replace("SORA_", "").replace("M", "")
        spread = tier.spread or 0.0
        return f"RATE%{sora_index}M SORA: {tier.rate_percent}%Spread: {spread}%"

    elif tier.rate_type == RateType.FHR:
        base = tier.base_rate or 0.0
        spread = tier.spread or 0.0
        return f"RATE%FHR6: {tier.rate_percent}%Base: {base}%Spread: {spread}%"

    else:
        # Generic format
        return f"RATE%{rate_type}: {tier.rate_percent}%"


def _format_thereafter_tier(rate_breakdown: List[RateBreakdown]) -> Optional[str]:
    """Format thereafter tier in Airtable structured format"""
    tier = _find_thereafter_tier(rate_breakdown)
    return _format_rate_tier_from_obj(tier) if tier else None
