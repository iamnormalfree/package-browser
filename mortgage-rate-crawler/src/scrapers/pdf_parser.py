"""PDF Parser for extracting auxiliary bank information (fees, terms)"""
import re
from typing import Optional
from datetime import datetime
import structlog

from ..models import BankAuxiliaryInfo, Bank

logger = structlog.get_logger(__name__)


class PDFAuxiliaryParser:
    """
    Parser for extracting fees and terms from bank PDFs.

    Focuses on auxiliary information that complements rate data:
    - Processing fees
    - Lock-in penalties
    - Clawback terms
    - Other charges
    """

    def __init__(self, bank: Bank):
        """
        Initialize PDF parser.

        Args:
            bank: Bank this PDF is for
        """
        self.bank = bank

    def parse_ocbc_pricing_pdf(self, content: str, source_url: str) -> BankAuxiliaryInfo:
        """
        Parse OCBC pricing PDF for fees and terms.

        Args:
            content: PDF content as markdown/text
            source_url: Source PDF URL

        Returns:
            BankAuxiliaryInfo with extracted fees
        """
        logger.info("parsing_ocbc_pdf", url=source_url)

        aux_info = BankAuxiliaryInfo(
            bank=self.bank,
            extracted_at=datetime.now(),
            source_url=source_url,
            source_type="pdf",
            raw_content=content[:5000]  # Store first 5000 chars for audit
        )

        # Extract fees using regex patterns
        aux_info.tenure_change_fee = self._extract_fee(
            content,
            r"change.*?tenure.*?\$?([\d,]+)",
            default=500.0
        )

        aux_info.cashier_order_fee = self._extract_fee(
            content,
            r"cashier.*?order.*?\$?([\d,]+)",
            default=100.0
        )

        aux_info.redemption_statement_fee = self._extract_fee(
            content,
            r"redemption.*?statement.*?\$?([\d,]+)",
            default=500.0
        )

        aux_info.cpf_processing_fee = self._extract_fee(
            content,
            r"cpf.*?(?:processing|fund).*?\$?([\d,]+)",
            default=500.0
        )

        aux_info.late_payment_fee = self._extract_fee(
            content,
            r"late.*?(?:fee|payment).*?\$?([\d,]+)",
            default=80.0
        )

        # Extract penalty terms (text-based)
        aux_info.early_redemption_penalty = self._extract_text_section(
            content,
            r"(?:early|partial).*?(?:redemption|prepayment).*?penalty[:\s]+(.*?)(?:\n\n|$)",
            max_length=500
        )

        aux_info.lock_in_penalty_structure = self._extract_text_section(
            content,
            r"lock[\s-]?in.*?period.*?penalty[:\s]+(.*?)(?:\n\n|$)",
            max_length=500
        )

        # Extract clawback terms
        aux_info.legal_subsidy_clawback = self._extract_text_section(
            content,
            r"legal.*?(?:subsidy|fee).*?clawback[:\s]+(.*?)(?:\n\n|$)",
            max_length=500
        )

        logger.info(
            "ocbc_pdf_parsed",
            fees_extracted=sum([
                aux_info.tenure_change_fee is not None,
                aux_info.cashier_order_fee is not None,
                aux_info.redemption_statement_fee is not None,
                aux_info.cpf_processing_fee is not None,
                aux_info.late_payment_fee is not None,
            ])
        )

        return aux_info

    def _extract_fee(
        self,
        content: str,
        pattern: str,
        default: Optional[float] = None
    ) -> Optional[float]:
        """
        Extract a fee amount from content using regex.

        Args:
            content: Text content
            pattern: Regex pattern with capture group for amount
            default: Default value if not found

        Returns:
            Fee amount or None
        """
        match = re.search(pattern, content, re.IGNORECASE | re.DOTALL)
        if match:
            try:
                # Remove commas and convert to float
                amount_str = match.group(1).replace(',', '')
                return float(amount_str)
            except (ValueError, IndexError):
                pass

        return default

    def _extract_text_section(
        self,
        content: str,
        pattern: str,
        max_length: int = 500
    ) -> Optional[str]:
        """
        Extract a text section from content.

        Args:
            content: Text content
            pattern: Regex pattern with capture group
            max_length: Maximum length to extract

        Returns:
            Extracted text or None
        """
        match = re.search(pattern, content, re.IGNORECASE | re.DOTALL)
        if match:
            text = match.group(1).strip()
            # Clean up excessive whitespace
            text = re.sub(r'\s+', ' ', text)
            return text[:max_length] if len(text) > max_length else text

        return None
