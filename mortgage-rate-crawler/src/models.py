"""Pydantic data models for mortgage rate crawler"""
from datetime import datetime
from typing import List, Optional, Dict, Any, Literal
from pydantic import BaseModel, Field, field_validator
from enum import Enum


class PropertyType(str, Enum):
    """Property types"""
    HDB = "HDB"
    PRIVATE = "Private"
    EC = "EC"
    BUC_HDB = "BUC HDB"
    BUC_PRIVATE = "BUC Private"


class LoanPurpose(str, Enum):
    """Loan purposes"""
    PURCHASE = "Purchase"
    REFINANCE = "Refinance"
    BUC = "BUC"
    CASHOUT = "Cash Out"


class RateType(str, Enum):
    """Interest rate types"""
    FIXED = "Fixed"
    FHR = "FHR"
    SORA_1M = "SORA_1M"
    SORA_3M = "SORA_3M"
    SORA_6M = "SORA_6M"
    BOARD_RATE = "Board Rate"
    FLOATING = "Floating"
    HYBRID = "Hybrid"


class Bank(str, Enum):
    """Singapore banks"""
    DBS = "DBS"
    UOB = "UOB"
    OCBC = "OCBC"
    HSBC = "HSBC"
    MAYBANK = "Maybank"
    SCB = "SCB"
    CIMB = "CIMB"


class RateBreakdown(BaseModel):
    """Rate breakdown per year"""
    year_start: int = Field(..., ge=1, description="Starting year")
    year_end: Optional[int] = Field(None, description="Ending year (None for ongoing)")
    rate_percent: float = Field(..., description="Effective interest rate in %")
    rate_type: RateType = Field(..., description="Rate type")
    base_rate: Optional[float] = Field(None, description="Base rate (for SORA)")
    spread: Optional[float] = Field(None, description="Spread in %")

    @field_validator('rate_percent')
    @classmethod
    def validate_rate(cls, v):
        if not (0.1 <= v <= 15.0):
            raise ValueError(f"Rate {v}% is outside reasonable range (0.1% - 15%)")
        return v


class PackageFeatures(BaseModel):
    """Package features and benefits"""
    legal_subsidy: Optional[str] = None
    valuation_subsidy: Optional[bool] = None
    cash_incentive: Optional[float] = None
    free_conversion: Optional[bool] = None
    partial_prepayment_allowed: Optional[bool] = None
    partial_prepayment_percent: Optional[float] = None
    waiver_on_sale: Optional[str] = None


class BankAuxiliaryInfo(BaseModel):
    """Auxiliary bank information (fees, terms, conditions)"""
    bank: Bank

    # Processing fees
    tenure_change_fee: Optional[float] = Field(None, description="Fee to change loan tenure")
    cashier_order_fee: Optional[float] = Field(None, description="Cashier's order fee")
    redemption_statement_fee: Optional[float] = Field(None, description="Redemption statement fee")
    cpf_processing_fee: Optional[float] = Field(None, description="CPF processing fee")
    late_payment_fee: Optional[float] = Field(None, description="Late payment penalty")

    # Lock-in and penalties
    early_redemption_penalty: Optional[str] = Field(None, description="Early redemption penalty terms")
    lock_in_penalty_structure: Optional[str] = Field(None, description="Lock-in penalty calculation")

    # Subsidies and clawback
    legal_subsidy_clawback: Optional[str] = Field(None, description="Legal subsidy clawback terms")
    valuation_subsidy_clawback: Optional[str] = Field(None, description="Valuation subsidy clawback terms")
    cashback_clawback: Optional[str] = Field(None, description="Cashback clawback terms")

    # Other terms
    partial_prepayment_terms: Optional[str] = Field(None, description="Partial prepayment conditions")
    conversion_fee: Optional[float] = Field(None, description="Package conversion fee")

    # Metadata
    extracted_at: datetime
    source_url: str
    source_type: Literal["pdf", "html", "api"] = "pdf"

    # Raw extracted text (for reference)
    raw_content: Optional[str] = Field(None, description="Raw extracted content for audit")


class MortgageRatePackage(BaseModel):
    """Complete mortgage rate package"""
    # Primary identification
    id: str = Field(..., description="UUID v7 (time-sortable)")
    canonical_key: str = Field(..., description="Unique key for deduplication")

    # Bank identification
    bank: Bank
    bank_full_name: str

    # Package identification
    package_name: str = Field(..., min_length=1, max_length=200)
    package_type: RateType

    # Property targeting
    property_type: List[PropertyType]
    purpose: List[LoanPurpose]

    # Rate structure
    rate_breakdown: List[RateBreakdown] = Field(..., min_length=1)

    # Package terms
    lock_in_months: int = Field(..., ge=0, le=120, description="Lock-in period in months")
    clawback_details: Optional[str] = None
    subsidy_cashback_details: Optional[str] = None

    # Loan limits
    minimum_loan_amount: Optional[float] = None
    maximum_loan_amount: Optional[float] = None
    minimum_property_value: Optional[float] = None
    maximum_ltv_percent: Optional[float] = None

    # Features
    features: Optional[PackageFeatures] = Field(default_factory=PackageFeatures)

    # Eligibility
    eligibility: Optional[Dict[str, Any]] = None

    # Metadata
    crawled_at: datetime
    published_date: Optional[datetime] = None
    expiry_date: Optional[datetime] = None
    source_url: str
    crawl_strategy: Literal["firecrawl_scrape", "firecrawl_extract", "cached"] = "firecrawl_scrape"

    # Versioning
    version: int = Field(default=1, ge=1)
    is_active: bool = Field(default=True)
    superseded_by: Optional[str] = None

    @field_validator('lock_in_months')
    @classmethod
    def validate_lock_in(cls, v):
        if v > 60:
            raise ValueError(f"Lock-in period {v} months seems unusually long (max 60 typical)")
        return v


class ChangeType(str, Enum):
    """Types of rate changes"""
    NEW = "NEW"
    MODIFIED = "MODIFIED"
    REMOVED = "REMOVED"
    EXPIRED = "EXPIRED"


class ChangeScope(str, Enum):
    """Scope of change"""
    RATE = "RATE"
    TERMS = "TERMS"
    ELIGIBILITY = "ELIGIBILITY"
    METADATA = "METADATA"


class ChangeSeverity(str, Enum):
    """Change significance"""
    MAJOR = "MAJOR"        # >20 bps rate change
    MINOR = "MINOR"        # 10-20 bps rate change
    TRIVIAL = "TRIVIAL"    # <10 bps rate change


class FieldDiff(BaseModel):
    """Individual field difference"""
    field: str
    old_value: Any
    new_value: Any
    description: str
    change_bps: Optional[int] = None  # For rate changes in basis points


class RateChange(BaseModel):
    """Detected rate change"""
    canonical_key: str
    change_type: ChangeType
    severity: ChangeSeverity
    old_package: Optional["MortgageRatePackage"] = None
    new_package: Optional["MortgageRatePackage"] = None
    diff: List[FieldDiff]


class CrawlStatus(str, Enum):
    """Crawl session status"""
    SUCCESS = "SUCCESS"
    PARTIAL = "PARTIAL"
    FAILED = "FAILED"


class CrawlTrigger(str, Enum):
    """How crawl was triggered"""
    SCHEDULED = "SCHEDULED"
    MANUAL = "MANUAL"
    ON_DEMAND = "ON_DEMAND"


class BankError(BaseModel):
    """Error for a specific bank"""
    bank: Bank
    error: str
    stack: Optional[str] = None


class CrawlSession(BaseModel):
    """Crawl session metadata"""
    crawl_id: str = Field(..., description="UUID v7")
    start_time: datetime
    end_time: datetime
    duration_seconds: float

    # Execution context
    trigger: CrawlTrigger
    cron_expression: Optional[str] = None

    # Results summary
    banks_targeted: List[Bank]
    banks_successful: List[Bank]
    banks_failed: List[Bank]

    total_packages: int = Field(default=0, ge=0)
    new_packages: int = Field(default=0, ge=0)
    modified_packages: int = Field(default=0, ge=0)
    removed_packages: int = Field(default=0, ge=0)
    unchanged_packages: int = Field(default=0, ge=0)

    # Quality metrics
    errors: List[BankError] = Field(default_factory=list)
    warnings: List[str] = Field(default_factory=list)

    # Performance
    average_latency_ms: float = Field(default=0.0)
    total_requests: int = Field(default=0, ge=0)
    cache_hits: int = Field(default=0, ge=0)

    status: CrawlStatus


class FirecrawlResponse(BaseModel):
    """Firecrawl API response"""
    success: bool
    data: Optional[Dict[str, Any]] = None
    error: Optional[str] = None
    credits_used: int = Field(default=1, ge=0)
    links: Optional[List[str]] = Field(default=None, description="Discovered URLs from map endpoint")


class CacheEntry(BaseModel):
    """Cache entry for bank response"""
    bank: Bank
    url: str
    content: str
    cached_at: datetime
    ttl_seconds: int
    is_stale: bool = Field(default=False)
