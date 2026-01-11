# Singapore Mortgage Rate Crawler

Automated mortgage rate scraping from 7 major Singapore banks using Firecrawl API, with structured data export for MCP server consumption.

## Features

- **7 Singapore Banks**: UOB, DBS, OCBC, HSBC, Maybank, SCB, CIMB
- **Intelligent Scraping**: Firecrawl REST API with per-bank strategies
- **Change Detection**: SHA256 hash-based with detailed field-level diffs
- **Structured Storage**: SQLite for historical data, JSON for MCP consumption
- **Robust Error Handling**: Retry logic with exponential backoff and cache fallback
- **Scheduled Execution**: Cron/APScheduler support for automated daily crawls
- **MCP Integration**: Optimized JSON output with indexes for fast queries

## Architecture

```
┌─────────────────────┐
│  Cron Scheduler     │  Daily at 6 AM SGT
└──────────┬──────────┘
           │
           ▼
┌─────────────────────────────────────┐
│  Python Crawler Service             │
│  ├─ Firecrawl REST Client          │
│  ├─ Per-Bank Scrapers (7 banks)    │
│  ├─ Change Detector (hash-based)   │
│  ├─ SQLite Storage                  │
│  └─ JSON Exporter (for MCP)        │
└──────────┬──────────────────────────┘
           │
           ▼
┌─────────────────────────────────────┐
│  Output Layer                       │
│  ├─ rates_latest.json (MCP)        │
│  ├─ rates.db (SQLite)              │
│  ├─ changes.jsonl (audit log)      │
│  └─ alerts.json (notifications)    │
└─────────────────────────────────────┘
```

## Quick Start

### 1. Install Dependencies

```bash
cd mortgage-rate-crawler
pip install -r requirements.txt
```

### 2. Configure Environment

```bash
cp .env.example .env
# Edit .env with your Firecrawl API key
```

### 3. Initialize Database

```bash
python scripts/setup_db.py
```

### 4. Run Manual Crawl

```bash
# Crawl all banks
python crawl.py

# Crawl specific banks
python crawl.py --banks OCBC HSBC

# Verify scrapers (dry run)
python crawl.py --verify
```

### 5. Schedule Automated Crawls

**Linux (cron)**:
```bash
crontab -e
# Add: 0 6 * * 1 cd /path/to/mortgage-crawler && /usr/bin/python3 crawl.py >> logs/cron.log 2>&1
# (Runs every Monday at 6 AM - weekly is sufficient as banks rarely change rates)
```

**Windows (Task Scheduler)**:
```powershell
python scripts/setup_task_scheduler.ps1
```

**Docker**:
```bash
docker build -t mortgage-crawler .
docker run -d --name mortgage-crawler mortgage-crawler
```

## Project Structure

```
mortgage-rate-crawler/
├── src/
│   ├── main.py                  # Entry point
│   ├── config.py                # Configuration loader
│   ├── models.py                # Pydantic data models
│   ├── scrapers/                # Bank-specific scrapers
│   │   ├── base.py              # BaseScraper abstract class
│   │   ├── ocbc.py, dbs.py, etc.
│   ├── firecrawl/
│   │   └── client.py            # Firecrawl REST API client
│   ├── storage/
│   │   ├── database.py          # SQLite operations
│   │   ├── json_exporter.py     # JSON snapshot generator
│   │   └── changelog.py         # JSONL change log
│   ├── detector/
│   │   └── change_detector.py   # Change detection system
│   └── utils/
│       ├── retry.py             # Retry decorators
│       ├── logging.py           # Structured logging
│       └── canonical.py         # Canonical key generation
├── tests/                       # Unit and integration tests
├── config/                      # Configuration files
├── data/                        # Data directory (gitignored)
├── logs/                        # Log files (gitignored)
└── scripts/                     # Setup and utility scripts
```

## Configuration

### Bank URLs (`config/bank_urls.json`)

Configure per-bank scraping strategies:

```json
{
  "banks": {
    "OCBC": {
      "url": "https://www.ocbc.com/...",
      "firecrawl_tool": "scrape",
      "difficulty": "low"
    }
  }
}
```

### Application Settings (`config/settings.yaml`)

Tune crawling behavior, cache, alerts, etc.

## Data Output

### MCP Consumption (`data/rates_latest.json`)

Optimized JSON snapshot with metadata and indexes:

```json
{
  "metadata": {
    "generated_at": "2025-10-10T06:15:00+08:00",
    "banks_successful": 7,
    "total_packages": 347
  },
  "banks": {
    "DBS": {
      "packages": [...]
    }
  },
  "indexes": {
    "by_property_type": {...},
    "by_purpose": {...}
  }
}
```

### Historical Data (`data/rates.db`)

SQLite database with tables:
- `rate_snapshots`: All scraped packages with timestamps
- `rate_changes`: Detected changes with diffs
- `crawl_sessions`: Crawl execution metadata

### Change Log (`data/changes.jsonl`)

Append-only audit trail in JSONL format.

## Testing

```bash
# Run all tests
pytest

# Run with coverage
pytest --cov=src --cov-report=html

# Run specific test file
pytest tests/test_scrapers.py
```

## Monitoring

### Logs

Structured JSON logs in `logs/crawler.log`:

```json
{
  "timestamp": "2025-10-10T06:15:23+08:00",
  "level": "INFO",
  "event": "scrape_completed",
  "bank": "DBS",
  "rates_count": 52,
  "duration_ms": 3450
}
```

### Alerts

Generated alerts in `data/alerts.json` for:
- Significant rate changes (>20 bps)
- New packages detected
- Scraping failures
- Data quality issues

## Development

### Code Formatting

```bash
black src/ tests/
```

### Linting

```bash
flake8 src/ tests/
```

### Type Checking

```bash
mypy src/
```

## Deployment

See `docs/DEPLOYMENT.md` for detailed deployment guides for:
- Linux (systemd service)
- Windows (Task Scheduler)
- Docker (containerized)
- Cloud (AWS Lambda, Google Cloud Functions)

## Cost Estimation

- **Firecrawl API**: $15-25/month for daily crawls (450 credits)
- **Storage**: <100 MB SQLite database (90-day retention)
- **Compute**: Minimal (5 min/day on single core)

## Troubleshooting

### Firecrawl Rate Limits

If hitting rate limits:
1. Reduce `MAX_WORKERS` in `.env` (default: 2)
2. Increase `RATE_LIMIT_DELAY_SECONDS` (default: 5)
3. Use cache fallback (automatic, 14-day TTL)

### Bank Website Changes

If scraping fails for a specific bank:
1. Check logs for parsing errors
2. Validate bank URL in `config/bank_urls.json`
3. Update CSS selectors in bank scraper
4. Test with manual Firecrawl API call

### Database Corruption

If SQLite database is corrupted:
```bash
python scripts/setup_db.py --reset
```

## License

MIT License - See LICENSE file

## Support

For issues and questions:
- GitHub Issues: (repository URL)
- Documentation: `docs/`

## Credits

Built with:
- [Firecrawl](https://firecrawl.dev/) - Web scraping API
- [Pydantic](https://docs.pydantic.dev/) - Data validation
- [SQLite](https://www.sqlite.org/) - Database
- [Beautiful Soup](https://www.crummy.com/software/BeautifulSoup/) - HTML parsing
