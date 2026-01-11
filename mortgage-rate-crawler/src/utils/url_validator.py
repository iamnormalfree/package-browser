"""URL Validation Utility - Check if links are live before scraping"""
import requests
from typing import Dict, Optional, List
from datetime import datetime
import structlog

logger = structlog.get_logger(__name__)


class URLValidator:
    """
    Validates URLs before scraping to avoid wasting API credits.

    Checks:
    - HTTP status code (200 OK)
    - Content-Type (PDF vs HTML)
    - Redirects (detect moved/broken links)
    """

    def __init__(self, timeout: int = 10):
        """
        Initialize URL validator.

        Args:
            timeout: Request timeout in seconds
        """
        self.timeout = timeout
        self.session = requests.Session()
        self.session.headers.update({
            'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'
        })

    def validate_url(self, url: str) -> Dict[str, any]:
        """
        Validate a single URL.

        Args:
            url: URL to validate

        Returns:
            Dict with validation results:
            {
                'valid': bool,
                'status_code': int,
                'content_type': str,
                'final_url': str (after redirects),
                'redirected': bool,
                'error': str (if validation failed)
            }
        """
        result = {
            'url': url,
            'valid': False,
            'status_code': None,
            'content_type': None,
            'final_url': url,
            'redirected': False,
            'error': None,
            'checked_at': datetime.now().isoformat(),
        }

        try:
            # Use HEAD request (faster, no content download)
            response = self.session.head(
                url,
                timeout=self.timeout,
                allow_redirects=True
            )

            result['status_code'] = response.status_code
            result['final_url'] = response.url
            result['redirected'] = (response.url != url)
            result['content_type'] = response.headers.get('Content-Type', '')

            # Check if valid
            if response.status_code == 200:
                result['valid'] = True
                logger.info(
                    "url_valid",
                    url=url,
                    content_type=result['content_type'],
                    redirected=result['redirected']
                )
            else:
                result['error'] = f"HTTP {response.status_code}"
                logger.warning(
                    "url_invalid_status",
                    url=url,
                    status_code=response.status_code
                )

            # Detect homepage redirects (broken link indicator)
            if result['redirected']:
                final_path = response.url.split('/')[-1]
                if final_path in ['', 'default.page', 'index.html', 'index.php']:
                    result['valid'] = False
                    result['error'] = "Redirects to homepage (likely broken link)"
                    logger.warning(
                        "url_homepage_redirect",
                        original_url=url,
                        final_url=response.url
                    )

        except requests.exceptions.Timeout:
            result['error'] = "Timeout"
            logger.warning("url_timeout", url=url)

        except requests.exceptions.RequestException as e:
            result['error'] = str(e)
            logger.warning("url_validation_failed", url=url, error=str(e))

        return result

    def validate_multiple(self, urls: List[str]) -> Dict[str, Dict]:
        """
        Validate multiple URLs.

        Args:
            urls: List of URLs to validate

        Returns:
            Dict mapping URL to validation result
        """
        results = {}

        for url in urls:
            results[url] = self.validate_url(url)

        # Summary
        valid_count = sum(1 for r in results.values() if r['valid'])
        logger.info(
            "url_validation_complete",
            total=len(urls),
            valid=valid_count,
            invalid=len(urls) - valid_count
        )

        return results

    def is_pdf(self, url: str) -> bool:
        """
        Check if URL points to a PDF file.

        Args:
            url: URL to check

        Returns:
            True if content-type is application/pdf
        """
        result = self.validate_url(url)

        if not result['valid']:
            return False

        content_type = result['content_type'].lower()
        return 'application/pdf' in content_type or url.lower().endswith('.pdf')

    def get_content_type(self, url: str) -> Optional[str]:
        """
        Get content type of URL.

        Args:
            url: URL to check

        Returns:
            Content-Type header value or None
        """
        result = self.validate_url(url)
        return result.get('content_type') if result['valid'] else None


def validate_bank_urls(bank_config: Dict[str, any]) -> Dict[str, any]:
    """
    Validate all URLs in bank config.

    Args:
        bank_config: Bank configuration dict with URLs

    Returns:
        Updated config with only valid URLs
    """
    validator = URLValidator()

    # Validate main URL
    main_url = bank_config.get('url')
    if main_url:
        result = validator.validate_url(main_url)
        if not result['valid']:
            logger.error(
                "main_url_invalid",
                bank=bank_config.get('bank_full_name'),
                url=main_url,
                error=result['error']
            )

    # Validate additional URLs
    additional_urls = bank_config.get('additional_urls', {})
    valid_additional = {}

    for key, url in additional_urls.items():
        result = validator.validate_url(url)
        if result['valid']:
            valid_additional[key] = url
        else:
            logger.warning(
                "additional_url_invalid",
                bank=bank_config.get('bank_full_name'),
                url_key=key,
                url=url,
                error=result['error']
            )

    # Update config with only valid URLs
    bank_config['additional_urls'] = valid_additional

    return bank_config


# CLI for quick testing
if __name__ == "__main__":
    import sys
    import json

    if len(sys.argv) < 2:
        print("Usage: python -m src.utils.url_validator <url1> [url2] ...")
        sys.exit(1)

    urls = sys.argv[1:]
    validator = URLValidator()
    results = validator.validate_multiple(urls)

    print("\nValidation Results:")
    print("=" * 80)
    for url, result in results.items():
        status = "OK" if result['valid'] else "FAIL"
        print(f"\n{status} {url}")
        print(f"  Status: {result['status_code']}")
        print(f"  Content-Type: {result['content_type']}")
        if result['redirected']:
            print(f"  Redirected to: {result['final_url']}")
        if result['error']:
            print(f"  Error: {result['error']}")
    print("=" * 80)
