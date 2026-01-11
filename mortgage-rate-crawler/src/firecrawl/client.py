"""Firecrawl REST API client with retry logic and fallback strategies"""
import os
import requests
from typing import Dict, Any, Optional, List
from datetime import datetime
from tenacity import (
    retry,
    stop_after_attempt,
    wait_exponential,
    retry_if_exception_type,
)
import structlog

from ..models import FirecrawlResponse, Bank

logger = structlog.get_logger(__name__)


class FirecrawlAPIError(Exception):
    """Firecrawl API error"""
    pass


class FirecrawlRateLimitError(Exception):
    """Firecrawl rate limit exceeded"""
    pass


class FirecrawlClient:
    """
    Firecrawl REST API client for web scraping.

    Supports:
    - scrape endpoint (single page extraction)
    - extract endpoint (LLM-based structured extraction)
    - Automatic retry with exponential backoff
    - Rate limiting
    - Error handling

    Pattern inherited from: src/services/SoraRatesFetchService.ts
    """

    def __init__(
        self,
        api_key: Optional[str] = None,
        base_url: str = "https://api.firecrawl.dev/v1",
        timeout: int = 60,
        max_retries: int = 3,
    ):
        """
        Initialize Firecrawl client.

        Args:
            api_key: Firecrawl API key (defaults to FIRECRAWL_API_KEY env var)
            base_url: Firecrawl API base URL
            timeout: Request timeout in seconds
            max_retries: Maximum retry attempts
        """
        self.api_key = api_key or os.getenv("FIRECRAWL_API_KEY")
        if not self.api_key:
            raise ValueError("FIRECRAWL_API_KEY environment variable not set")

        self.base_url = base_url.rstrip("/")
        self.timeout = timeout
        self.max_retries = max_retries

        self.session = requests.Session()
        self.session.headers.update({
            "Authorization": f"Bearer {self.api_key}",
            "Content-Type": "application/json",
        })

        logger.info(
            "firecrawl_client_initialized",
            base_url=self.base_url,
            timeout=timeout,
            max_retries=max_retries,
        )

    @retry(
        stop=stop_after_attempt(3),
        wait=wait_exponential(multiplier=2, min=2, max=30),
        retry=retry_if_exception_type((requests.RequestException, FirecrawlAPIError)),
        reraise=True,
    )
    def scrape(
        self,
        url: str,
        formats: Optional[List[str]] = None,
        only_main_content: bool = True,
        wait_for: Optional[int] = None,
        **kwargs,
    ) -> FirecrawlResponse:
        """
        Scrape a single URL using Firecrawl API.

        Args:
            url: URL to scrape
            formats: Output formats (default: ["markdown", "html"])
            only_main_content: Extract only main content (default: True)
            wait_for: Wait time in ms for JavaScript rendering
            **kwargs: Additional Firecrawl parameters

        Returns:
            FirecrawlResponse with scraped content

        Raises:
            FirecrawlAPIError: API request failed
            FirecrawlRateLimitError: Rate limit exceeded
        """
        start_time = datetime.now()

        payload = {
            "url": url,
            "formats": formats or ["markdown", "html"],
            "onlyMainContent": only_main_content,
            **kwargs,
        }

        if wait_for:
            payload["waitFor"] = wait_for

        logger.info(
            "firecrawl_scrape_started",
            url=url,
            formats=formats,
            wait_for=wait_for,
        )

        try:
            response = self.session.post(
                f"{self.base_url}/scrape",
                json=payload,
                timeout=self.timeout,
            )

            # Handle rate limiting
            if response.status_code == 429:
                logger.warning("firecrawl_rate_limit_exceeded", url=url)
                raise FirecrawlRateLimitError("Rate limit exceeded")

            response.raise_for_status()
            data = response.json()

            duration_ms = (datetime.now() - start_time).total_seconds() * 1000

            logger.info(
                "firecrawl_scrape_completed",
                url=url,
                success=data.get("success", False),
                duration_ms=duration_ms,
                credits_used=data.get("credits", 1),
            )

            return FirecrawlResponse(
                success=data.get("success", False),
                data=data.get("data"),
                error=data.get("error"),
                credits_used=data.get("credits", 1),
            )

        except requests.exceptions.Timeout:
            logger.error("firecrawl_timeout", url=url, timeout=self.timeout)
            raise FirecrawlAPIError(f"Request timeout after {self.timeout}s")

        except requests.exceptions.RequestException as e:
            logger.error("firecrawl_request_failed", url=url, error=str(e))
            raise FirecrawlAPIError(f"Request failed: {e}")

        except Exception as e:
            logger.error("firecrawl_unexpected_error", url=url, error=str(e))
            raise

    @retry(
        stop=stop_after_attempt(3),
        wait=wait_exponential(multiplier=2, min=2, max=30),
        retry=retry_if_exception_type((requests.RequestException, FirecrawlAPIError)),
        reraise=True,
    )
    def extract(
        self,
        url: str,
        prompt: str,
        schema: Optional[Dict[str, Any]] = None,
        **kwargs,
    ) -> FirecrawlResponse:
        """
        Extract structured data from URL using LLM.

        Used for complex pages (UOB, OCBC) that require intelligent extraction.

        Args:
            url: URL to extract from
            prompt: Extraction prompt for LLM
            schema: JSON schema for structured output
            **kwargs: Additional Firecrawl parameters

        Returns:
            FirecrawlResponse with extracted structured data

        Raises:
            FirecrawlAPIError: API request failed
        """
        start_time = datetime.now()

        payload = {
            "url": url,
            "prompt": prompt,
            **kwargs,
        }

        if schema:
            payload["schema"] = schema

        logger.info(
            "firecrawl_extract_started",
            url=url,
            has_schema=schema is not None,
        )

        try:
            response = self.session.post(
                f"{self.base_url}/extract",
                json=payload,
                timeout=self.timeout,
            )

            if response.status_code == 429:
                logger.warning("firecrawl_rate_limit_exceeded", url=url)
                raise FirecrawlRateLimitError("Rate limit exceeded")

            response.raise_for_status()
            data = response.json()

            duration_ms = (datetime.now() - start_time).total_seconds() * 1000

            logger.info(
                "firecrawl_extract_completed",
                url=url,
                success=data.get("success", False),
                duration_ms=duration_ms,
                credits_used=data.get("credits", 5),  # Extract uses more credits
            )

            return FirecrawlResponse(
                success=data.get("success", False),
                data=data.get("data"),
                error=data.get("error"),
                credits_used=data.get("credits", 5),
            )

        except requests.exceptions.RequestException as e:
            logger.error("firecrawl_extract_failed", url=url, error=str(e))
            raise FirecrawlAPIError(f"Extract failed: {e}")

        except Exception as e:
            logger.error("firecrawl_unexpected_error", url=url, error=str(e))
            raise

    @retry(
        stop=stop_after_attempt(3),
        wait=wait_exponential(multiplier=2, min=2, max=30),
        retry=retry_if_exception_type((requests.RequestException, FirecrawlAPIError)),
        reraise=True,
    )
    def map_url(
        self,
        url: str,
        search: Optional[str] = None,
        limit: int = 50,
        **kwargs,
    ) -> FirecrawlResponse:
        """
        Map a website to discover all available pages/URLs.

        Args:
            url: Base URL to map
            search: Optional search query to filter pages
            limit: Maximum number of URLs to return
            **kwargs: Additional Firecrawl parameters

        Returns:
            FirecrawlResponse with list of discovered URLs in response.links

        Raises:
            FirecrawlAPIError: API request failed
        """
        start_time = datetime.now()

        payload = {
            "url": url,
            "limit": limit,
            **kwargs,
        }

        if search:
            payload["search"] = search

        logger.info(
            "firecrawl_map_started",
            url=url,
            search=search,
            limit=limit,
        )

        try:
            response = self.session.post(
                f"{self.base_url}/map",
                json=payload,
                timeout=self.timeout,
            )

            if response.status_code == 429:
                logger.warning("firecrawl_rate_limit_exceeded", url=url)
                raise FirecrawlRateLimitError("Rate limit exceeded")

            response.raise_for_status()
            data = response.json()

            duration_ms = (datetime.now() - start_time).total_seconds() * 1000

            # Extract links from response
            links = data.get("links", [])

            logger.info(
                "firecrawl_map_completed",
                url=url,
                success=data.get("success", False),
                duration_ms=duration_ms,
                links_found=len(links),
                credits_used=data.get("credits", 1),
            )

            # Return response with links attribute
            response_obj = FirecrawlResponse(
                success=data.get("success", False),
                data=data.get("data"),
                error=data.get("error"),
                credits_used=data.get("credits", 1),
            )
            response_obj.links = links  # Add links to response object

            return response_obj

        except requests.exceptions.RequestException as e:
            logger.error("firecrawl_map_failed", url=url, error=str(e))
            raise FirecrawlAPIError(f"Map failed: {e}")

        except Exception as e:
            logger.error("firecrawl_unexpected_error", url=url, error=str(e))
            raise

    def close(self):
        """Close the session"""
        self.session.close()
        logger.info("firecrawl_client_closed")

    def __enter__(self):
        return self

    def __exit__(self, exc_type, exc_val, exc_tb):
        self.close()
