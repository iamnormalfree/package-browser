"""
Export mortgage packages to LLM-interpretable format

Usage:
    python export_llm_format.py --bank OCBC --output data/llm_format_ocbc.json
"""

import sys
import json
import argparse
from pathlib import Path

# Add src to path
sys.path.insert(0, str(Path(__file__).parent))

from src.storage.database import MortgageRateDatabase
from src.models import Bank
from src.utils.llm_format import generate_llm_format


def export_llm_format(bank: str = None, output_path: str = "data/llm_format_packages.json"):
    """
    Export packages in LLM-interpretable format

    Args:
        bank: Bank name to filter (optional, None = all banks)
        output_path: Output JSON file path
    """
    db = MortgageRateDatabase()

    try:
        # Get active packages
        if bank:
            bank_enum = Bank(bank.upper())
            packages = db.get_active_packages(bank=bank_enum)
        else:
            packages = db.get_active_packages()

        if not packages:
            print(f"No packages found{' for bank ' + bank if bank else ''}")
            return

        print(f"Found {len(packages)} package(s)")

        # Convert to LLM format
        llm_packages = []
        for pkg in packages:
            try:
                llm_data = generate_llm_format(pkg)
                llm_packages.append(llm_data)
                print(f"OK Converted: {pkg.bank.value} - {pkg.package_name}")
            except Exception as e:
                print(f"ERROR converting {pkg.package_name}: {e}")

        # Create output structure
        output = {
            "document_metadata": {
                "format": "LLM_INTERPRETABLE_MORTGAGE_PACKAGES",
                "version": "1.0",
                "purpose": "Intermediate format for LLM transformation to Airtable",
                "generated_at": packages[0].crawled_at.isoformat() if packages else None,
                "package_count": len(llm_packages),
                "transformation_accuracy_target": "100%",
                "usage_instructions": {
                    "step_1": "LLM reads this JSON file",
                    "step_2": "LLM follows transformation_guide in each package",
                    "step_3": "LLM verifies using verification section checksums",
                    "step_4": "LLM outputs to expected_airtable_output structure",
                    "step_5": "System validates transformed output matches expectations"
                }
            },
            "packages": llm_packages
        }

        # Write to file
        output_file = Path(output_path)
        output_file.parent.mkdir(parents=True, exist_ok=True)

        with open(output_file, 'w', encoding='utf-8') as f:
            json.dump(output, f, indent=2, ensure_ascii=False)

        print(f"\nOK Exported to: {output_file}")
        print(f"  Packages: {len(llm_packages)}")
        print(f"  File size: {output_file.stat().st_size / 1024:.1f} KB")

        # Print sample for verification
        if llm_packages:
            sample = llm_packages[0]
            print(f"\n=== SAMPLE OUTPUT ===")
            print(f"Bank: {sample['source_data']['bank_info']['bank_code']}")
            print(f"Package: {sample['source_data']['package_info']['package_name']}")
            print(f"Checksum: {sample['metadata']['data_checksum']}")
            print(f"Transformation Status: {sample['metadata']['verification_status']}")

            # Show expected output fields
            expected = sample['expected_airtable_output']['fields']
            print(f"\nExpected Airtable Fields ({sample['expected_airtable_output']['__FIELD_COUNT__']}):")
            for field, value in expected.items():
                if value is not None:
                    value_str = str(value)[:50] + "..." if len(str(value)) > 50 else str(value)
                    print(f"  {field}: {value_str}")

    finally:
        db.close()


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="Export packages to LLM-interpretable format")
    parser.add_argument("--bank", type=str, help="Bank name to filter (e.g., OCBC)")
    parser.add_argument("--output", type=str, default="data/llm_format_packages.json",
                        help="Output JSON file path")

    args = parser.parse_args()

    export_llm_format(bank=args.bank, output_path=args.output)
