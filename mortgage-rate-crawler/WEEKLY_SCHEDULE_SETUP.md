# Weekly Schedule Setup - Mortgage Rate Crawler

**Schedule**: Every Monday at 6 AM Singapore time
**Rationale**: Banks rarely change mortgage rates, weekly checks are sufficient

---

## Quick Setup

### Option 1: Windows Task Scheduler (Recommended for Windows)

```powershell
# Create scheduled task for weekly Monday runs
$action = New-ScheduledTaskAction -Execute "python" -Argument "C:\Users\HomePC\Desktop\Code\PackagesBrowser\mortgage-rate-crawler\crawl.py" -WorkingDirectory "C:\Users\HomePC\Desktop\Code\PackagesBrowser\mortgage-rate-crawler"

$trigger = New-ScheduledTaskTrigger -Weekly -DaysOfWeek Monday -At 6am

$settings = New-ScheduledTaskSettingsSet -StartWhenAvailable -RunOnlyIfNetworkAvailable

Register-ScheduledTask -TaskName "MortgageRateCrawler" -Action $action -Trigger $trigger -Settings $settings -Description "Weekly mortgage rate monitoring for Singapore banks"
```

### Option 2: Cron (Linux/macOS)

```bash
# Edit crontab
crontab -e

# Add this line (runs every Monday at 6 AM)
0 6 * * 1 cd /path/to/mortgage-rate-crawler && /usr/bin/python3 crawl.py >> logs/cron.log 2>&1
```

### Option 3: Manual Weekly Runs

Just run manually every Monday:
```bash
python crawl.py
```

---

## Cost Analysis (Weekly Schedule)

### With 3 Banks Working (OCBC, HSBC, DBS)
- **Runs per month**: 4 weeks × 3 banks = 12 Firecrawl requests
- **Monthly cost**: ~$3-5 (vs $15-25 daily)
- **Savings**: 80% reduction in API costs

### With All 7 Banks
- **Runs per month**: 4 weeks × 7 banks = 28 Firecrawl requests
- **Monthly cost**: ~$7-10 (vs $40-50 daily)
- **Savings**: 80% reduction in API costs

---

## What Happens Weekly

**Every Monday at 6 AM:**
1. Crawler wakes up
2. Fetches latest rates from banks (Firecrawl API)
3. Compares against last week's data
4. Saves any changes to database
5. Exports updated JSON for MCP
6. Logs results

**If rates changed:**
- Changes detected with severity (MAJOR/MINOR/TRIVIAL)
- Logged in `data/changes.jsonl`
- Updated in database
- New export generated

**If rates unchanged:**
- No changes logged
- Cache refreshed for next week
- Minimal processing

---

## Benefits of Weekly Schedule

### ✅ **Cost Effective**
- 80% reduction in API costs
- 12-28 requests/month vs 90-210 daily
- Still catches all rate changes

### ✅ **Banks Rarely Change Rates**
- Typical change frequency: Monthly or quarterly
- Rate changes announced in advance
- No risk of missing changes with weekly checks

### ✅ **Lower Load**
- Respectful to bank websites
- Reduced server costs
- Smaller log files

### ✅ **Cache Still Useful**
- 14-day cache covers 2 weekly runs
- Fallback if Firecrawl fails
- Faster manual runs between schedules

---

## Manual Runs (When Needed)

You can still run manually anytime:

```bash
# Run all banks
python crawl.py

# Run specific bank
python crawl.py --banks OCBC

# Verify without saving
python crawl.py --verify

# Just export existing data
python crawl.py --export-only
```

**Use cases for manual runs:**
- Bank announces rate change
- Urgent rate comparison needed
- Testing after code changes
- On-demand client requests

---

## Monitoring Weekly Runs

### Check Last Run
```bash
# View latest log entries
tail -50 logs/crawler.log

# Check database for last crawl
sqlite3 data/rates.db "SELECT bank, MAX(crawled_at) as last_crawl FROM packages GROUP BY bank;"
```

### View Changes
```bash
# Recent changes in last 30 days
python -c "from src.storage.database import MortgageRateDatabase; db = MortgageRateDatabase(); changes = db.get_recent_changes(days=30); print(f'Changes: {len(changes)}'); [print(f\"  {c['bank']}: {c['change_type']} ({c['severity']})\") for c in changes[:10]]"
```

### Check Exports
```bash
# View latest export metadata
python -c "import json; data = json.load(open('data/rates_latest.json')); print(f\"Last export: {data['metadata']['exported_at']}\"); print(f\"Banks: {data['metadata']['banks_count']}\"); print(f\"Packages: {data['metadata']['packages_count']}\")"
```

---

## Adjusting Schedule

### If You Want More Frequent Checks

**Twice Weekly** (Monday & Thursday):
```bash
CRAWL_SCHEDULE_CRON=0 6 * * 1,4  # Mon & Thu at 6 AM
```

**Bi-Weekly** (Every 2 weeks):
```bash
# Use cron
0 6 * * 1 [ $(($(date +\%U) \% 2)) -eq 0 ] && cd /path && python crawl.py
```

### If You Want Less Frequent

**Monthly** (First Monday):
```bash
CRAWL_SCHEDULE_CRON=0 6 1-7 * 1  # First Mon of month at 6 AM
```

---

## Expected Timeline

| Event | Frequency | When |
|-------|-----------|------|
| **Scheduled Crawl** | Weekly | Every Monday 6 AM |
| **Rate Changes** | Monthly/Quarterly | Variable |
| **Database Cleanup** | Quarterly | Keeps 90 days history |
| **Manual Runs** | As needed | On demand |

---

## Configuration Reference

Current settings in `.env`:
```bash
CRAWL_SCHEDULE_CRON=0 6 * * 1  # Weekly on Mondays at 6 AM
TIMEZONE=Asia/Singapore
CACHE_TTL_DAYS=14              # Cache covers 2 weeks
```

---

## Next Steps

1. ✅ **Configuration updated** - Weekly schedule set
2. ⏳ **Choose scheduling method** - Task Scheduler, Cron, or Manual
3. ⏳ **Test first run** - `python crawl.py`
4. ⏳ **Set up monitoring** - Check logs weekly
5. ⏳ **Review monthly** - Ensure system running smoothly

---

**Recommendation**: Start with **manual weekly runs** for the first month to monitor behavior, then automate once you're confident the system is stable.

---

*Last Updated: 2025-10-11*
