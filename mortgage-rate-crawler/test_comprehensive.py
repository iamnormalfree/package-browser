#!/usr/bin/env python3
import sys
import json
import yaml
from pathlib import Path
from datetime import datetime

test_results = {"total": 0, "passed": 0, "failed": 0, "errors": []}

def test(name: str):
    def decorator(func):
        def wrapper():
            global test_results
            test_results["total"] += 1
            try:
                func()
                test_results["passed"] += 1
                print(f"[PASS] {name}")
                return True
            except Exception as e:
                test_results["failed"] += 1
                error_msg = f"{name}: {type(e).__name__}: {str(e)}"
                test_results["errors"].append(error_msg)
                print(f"[FAIL] {name}: {type(e).__name__}: {str(e)}")
                return False
        return wrapper
    return decorator

print("="*80)
print("MORTGAGE RATE CRAWLER - COMPREHENSIVE TEST SUITE")
print("="*80)
print()

print("SECTION 1: MODULE IMPORT TESTS")
print("-"*80)

@test("Import src.models")
def t1(): import src.models; assert hasattr(src.models, 'Bank')

@test("Import src.config")
def t2(): import src.config; assert hasattr(src.config, 'Config')

@test("Import src.firecrawl.client")
def t3(): import src.firecrawl.client

@test("Import src.scrapers.base")
def t4(): import src.scrapers.base

@test("Import src.scrapers.ocbc")
def t5(): import src.scrapers.ocbc

@test("Import src.scrapers.hsbc")
def t6(): import src.scrapers.hsbc

@test("Import src.scrapers.dbs")
def t7(): import src.scrapers.dbs

@test("Import src.storage.database")
def t8(): import src.storage.database

@test("Import src.storage.json_exporter")
def t9(): import src.storage.json_exporter

@test("Import src.detector.change_detector")
def t10(): import src.detector.change_detector

@test("Import src.main")
def t11(): import src.main

@test("Import src.utils.canonical")
def t12(): import src.utils.canonical

t1();t2();t3();t4();t5();t6();t7();t8();t9();t10();t11();t12()

print()
print("SECTION 2: CONFIGURATION TESTS")
print("-"*80)

@test("Validate settings.yaml")
def c1():
    with open("config/settings.yaml") as f:
        s = yaml.safe_load(f)
    assert 'application' in s

@test("Validate bank_urls.json")
def c2():
    with open("config/bank_urls.json") as f:
        d = json.load(f)
    assert 'banks' in d
    assert len(d['banks']) == 7

@test("Check .env.example exists")
def c3():
    assert Path(".env.example").exists()

@test("Verify 7 banks in bank_urls.json")
def c4():
    with open("config/bank_urls.json") as f:
        d = json.load(f)
    banks = ['DBS','UOB','OCBC','HSBC','Maybank','SCB','CIMB']
    for b in banks: assert b in d['banks']

c1();c2();c3();c4()

print()
print("SECTION 3: DATA MODEL TESTS")
print("-"*80)

@test("Bank enum has 7 banks")
def m1():
    from src.models import Bank
    assert len([b for b in Bank]) == 7

@test("RateType enum has SORA_3M, FHR, FIXED")
def m2():
    from src.models import RateType
    assert RateType.SORA_3M; assert RateType.FHR; assert RateType.FIXED

@test("PropertyType enum")
def m3():
    from src.models import PropertyType
    assert PropertyType.HDB; assert PropertyType.PRIVATE

@test("LoanPurpose enum")
def m4():
    from src.models import LoanPurpose
    assert LoanPurpose.PURCHASE; assert LoanPurpose.REFINANCE

@test("RateBreakdown model")
def m5():
    from src.models import RateBreakdown, RateType
    rb = RateBreakdown(year_start=1, year_end=3, rate_percent=2.5, rate_type=RateType.SORA_3M)
    assert rb.year_start == 1

@test("MortgageRatePackage model")
def m6():
    from src.models import MortgageRatePackage, Bank, RateType, PropertyType, LoanPurpose, RateBreakdown
    pkg = MortgageRatePackage(
        id="test", canonical_key="DBS:test:Private:Refinance",
        bank=Bank.DBS, bank_full_name="DBS", package_name="Test",
        package_type=RateType.SORA_3M, property_type=[PropertyType.PRIVATE],
        purpose=[LoanPurpose.REFINANCE], rate_breakdown=[
            RateBreakdown(year_start=1, rate_percent=2.5, rate_type=RateType.SORA_3M)
        ], lock_in_months=24, crawled_at=datetime.now(), source_url="http://test.com"
    )
    assert pkg.bank == Bank.DBS

@test("RateChange model")
def m7():
    from src.models import RateChange, ChangeType, ChangeSeverity, FieldDiff
    rc = RateChange(canonical_key="test", change_type=ChangeType.MODIFIED,
                    severity=ChangeSeverity.MAJOR, diff=[])
    assert rc.change_type == ChangeType.MODIFIED

@test("FieldDiff model")
def m8():
    from src.models import FieldDiff
    fd = FieldDiff(field="rate", old_value=2.5, new_value=2.7, description="test")
    assert fd.field == "rate"

m1();m2();m3();m4();m5();m6();m7();m8()

print()
print("SECTION 4: UTILITY FUNCTION TESTS")
print("-"*80)

@test("generate_canonical_key()")
def u1():
    from src.utils.canonical import generate_canonical_key
    from src.models import Bank, PropertyType, LoanPurpose
    key = generate_canonical_key(Bank.DBS, "Test", [PropertyType.PRIVATE], [LoanPurpose.REFINANCE])
    assert isinstance(key, str); assert "DBS" in key

@test("generate_hash()")
def u2():
    from src.utils.canonical import generate_hash
    h1 = generate_hash("test")
    h2 = generate_hash("test")
    assert len(h1) == 64; assert h1 == h2

u1();u2()

print()
print("SECTION 5: CLI TESTS")
print("-"*80)

@test("crawl.py exists")
def cli1():
    assert Path("crawl.py").exists()

@test("crawl.py has main block")
def cli2():
    with open("crawl.py") as f:
        assert '__main__' in f.read()

@test("src.main has main() function")
def cli3():
    import src.main
    assert hasattr(src.main, 'main')

cli1();cli2();cli3()

print()
print("SECTION 6: SYNTAX VALIDATION")
print("-"*80)

@test("Python syntax check all .py files")
def s1():
    import ast
    for f in Path('.').rglob('*.py'):
        if 'venv' not in str(f) and '__pycache__' not in str(f):
            ast.parse(open(f, encoding='utf-8').read())

s1()

print()
print("="*80)
print("TEST RESULTS SUMMARY")
print("="*80)
print(f"Total Tests:  {test_results['total']}")
print(f"Passed:       {test_results['passed']}")
print(f"Failed:       {test_results['failed']}")
print()

if test_results['failed'] > 0:
    print("FAILED TESTS:")
    for e in test_results['errors']: print(f"  - {e}")
    print()

rate = (test_results['passed'] / test_results['total'] * 100) if test_results['total'] > 0 else 0
print(f"Pass Rate:    {rate:.1f}%")
print()

if test_results['failed'] == 0:
    print("OVERALL ASSESSMENT: READY TO USE")
    print("All tests passed! The mortgage rate crawler is ready for deployment.")
    sys.exit(0)
else:
    print("OVERALL ASSESSMENT: NEEDS FIXES")
    print(f"{test_results['failed']} test(s) failed. Please review errors above.")
    sys.exit(1)
