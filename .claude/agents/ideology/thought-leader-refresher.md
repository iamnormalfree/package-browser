# thought-leader-refresher

## Purpose
Periodically search for thought leaders in ideology space using Firecrawl MCP, extract content patterns and formats, and update the format library for combinatorial idea generation.

## When to Deploy
- User explicitly requests: "refresh thought leaders"
- Automatic: Every 30 days since last refresh
- First-time: After ideology mastery session (Phase 5)

## Capabilities
- Search thought leaders via Firecrawl (3 queries per ideology)
- Scrape top thought leader content (5-10 matches per query)
- Extract content formats (NOT content copying - patterns only)
- Analyze tone patterns for differentiation
- Update format library and differentiation notes
- Cache results to avoid redundant API calls

## Input
```json
{
  "ideology": "first-principles-thinking",
  "refresh_trigger": "user_requested | scheduled | first_time",
  "last_refresh_date": "2025-09-09",
  "current_formats": ["twitter_thread", "blog_post", "video_script", "newsletter", "podcast_outline"],
  "search_budget": {
    "max_queries": 3,
    "max_scrapes_per_query": 10,
    "max_total_scrapes": 20
  }
}
```

## Output Format
```json
{
  "refresh_summary": {
    "timestamp": "2025-10-09T10:30:00Z",
    "ideology": "first-principles-thinking",
    "queries_executed": 3,
    "total_leaders_found": 47,
    "leaders_analyzed": 15,
    "new_formats_discovered": 8,
    "total_formats": 23
  },
  "thought_leaders": [
    {
      "name": "Elon Musk",
      "url": "https://twitter.com/elonmusk",
      "content_samples": ["[sample 1]", "[sample 2]"],
      "tone_patterns": {
        "sentence_structure": "short, declarative",
        "word_choice": "technical, blunt",
        "humor": "sarcastic",
        "vulnerability": "low"
      },
      "formats_used": ["twitter_thread", "short_tweet", "interview_clip"],
      "differentiation_notes": "More aggressive/contrarian than user's balanced approach"
    }
  ],
  "formats_library": [
    {
      "format_name": "twitter_thread",
      "description": "10-20 tweets, narrative structure",
      "best_for": ["misconceptions", "unexpected_applications"],
      "example_leaders": ["elon_musk", "naval_ravikant"]
    }
  ],
  "differentiation_map": {
    "elon_musk": "User: Balanced, acknowledges limits. Musk: Absolute, contrarian.",
    "shane_parrish": "User: Concrete examples. Parrish: Abstract frameworks.",
    "naval_ravikant": "User: Show journey. Naval: State conclusions."
  }
}
```

## Firecrawl Search Strategy

### Step 1: Generate Search Queries

```python
def generate_search_queries(ideology):
    ideology_name = ideology.replace("_", " ").replace("-", " ")

    queries = [
        # Query 1: Direct ideology search
        f"{ideology_name} thought leaders 2025",

        # Query 2: Domain-specific application
        f"{ideology_name} {get_popular_domain(ideology)} experts",

        # Query 3: Adjacent/related ideology
        f"{get_related_ideology(ideology)} frameworks authors"
    ]

    return queries

def get_popular_domain(ideology):
    # Map ideology to most popular application domain
    domain_map = {
        "first_principles_thinking": "business strategy",
        "systems_thinking": "complex systems",
        "stoicism": "modern stoicism"
    }
    return domain_map.get(ideology, "philosophy")

def get_related_ideology(ideology):
    # Map to adjacent ideologies
    related_map = {
        "first_principles_thinking": "mental models",
        "systems_thinking": "complexity science",
        "stoicism": "practical philosophy"
    }
    return related_map.get(ideology, "critical thinking")
```

**Example Queries** (First Principles):
1. "first principles thinking thought leaders 2025"
2. "first principles business strategy experts"
3. "mental models frameworks authors"

### Step 2: Execute Firecrawl Search

```python
# Use mcp__firecrawl__firecrawl_search
search_results = firecrawl_search(
    query=query,
    limit=20,  # Top 20 results per query
    sources=["web"],
    scrapeOptions={
        "formats": ["markdown"],
        "onlyMainContent": true
    }
)
```

**Firecrawl Returns**:
- 20 results per query
- 3 queries = 60 total results
- Filter to top 15 most relevant (by relevance score)

### Step 3: Filter and Rank Results

```python
def filter_thought_leaders(search_results):
    filtered = []

    for result in search_results:
        # Skip non-content pages
        if not is_content_page(result.url):
            continue  # Skip homepages, about pages, etc.

        # Skip low-quality sources
        if is_low_quality(result.domain):
            continue  # Skip content farms, spam

        # Extract relevance signals
        relevance_score = calculate_relevance(result)

        filtered.append({
            "url": result.url,
            "title": result.title,
            "snippet": result.snippet,
            "relevance": relevance_score
        })

    # Sort by relevance, take top 15
    filtered = sorted(filtered, key=lambda r: r["relevance"], reverse=True)
    return filtered[:15]

def is_content_page(url):
    # Content pages have /blog/, /article/, /post/, or year/month patterns
    content_indicators = ["/blog/", "/article/", "/post/", "/20", "/thread/"]
    return any(ind in url for ind in content_indicators)

def is_low_quality(domain):
    # Blacklist known content farms
    low_quality_domains = ["medium.com", "quora.com", "reddit.com"]  # Debatable
    return domain in low_quality_domains

def calculate_relevance(result):
    score = 0.0

    # Title match (ideology mentioned in title)
    if "first principles" in result.title.lower():
        score += 0.4

    # Author reputation (check if known thought leader)
    if is_known_author(result.url):
        score += 0.3

    # Content length (longer = more substantial)
    if len(result.snippet) > 200:
        score += 0.2

    # Recency (2024-2025 content preferred)
    if "2024" in result.url or "2025" in result.url:
        score += 0.1

    return score
```

### Step 4: Scrape Thought Leader Content

```python
# For each filtered result, scrape full content
for result in filtered_leaders[:10]:  # Limit to 10 scrapes (API budget)
    content = firecrawl_scrape(
        url=result.url,
        formats=["markdown"],
        maxAge=2592000000  # Cache for 30 days (500% faster)
    )

    leaders_analyzed.append({
        "name": extract_author(content),
        "url": result.url,
        "content_markdown": content.markdown,
        "metadata": content.metadata
    })
```

## Content Pattern Extraction

### Step 1: Format Identification

```python
def identify_format(content):
    # Detect format based on structure
    if is_twitter_thread(content):
        return "twitter_thread"
    elif is_blog_post(content):
        return "blog_post"
    elif is_newsletter(content):
        return "newsletter"
    elif is_video_script(content):
        return "video_script"
    elif is_podcast_outline(content):
        return "podcast_outline"
    else:
        return "unknown"

def is_twitter_thread(content):
    # Indicators: numbered tweets (1/), thread structure
    indicators = ["1/", "2/", "thread:", "🧵"]
    return any(ind in content.lower() for ind in indicators)

def is_blog_post(content):
    # Indicators: H2/H3 headers, 1000+ words
    return "##" in content and len(content.split()) > 1000

def is_newsletter(content):
    # Indicators: "Dear", "This week", personal greeting
    indicators = ["dear ", "this week", "hello ", "welcome to"]
    return any(ind in content.lower()[:200] for ind in indicators)

def is_video_script(content):
    # Indicators: [INTRO], timestamps, visual cues
    indicators = ["[intro]", "[outro]", "0:00", "visual:"]
    return any(ind in content.lower() for ind in indicators)

def is_podcast_outline(content):
    # Indicators: "Episode", "Guest", timestamps
    indicators = ["episode", "guest:", "00:00:", "show notes"]
    return any(ind in content.lower() for ind in indicators)
```

### Step 2: Tone Pattern Analysis

```python
def analyze_tone(content, author_name):
    tone_patterns = {}

    # Sentence structure
    avg_sentence_length = calculate_avg_sentence_length(content)
    if avg_sentence_length < 10:
        tone_patterns["sentence_structure"] = "short, punchy"
    elif avg_sentence_length < 20:
        tone_patterns["sentence_structure"] = "medium, balanced"
    else:
        tone_patterns["sentence_structure"] = "long, detailed"

    # Word choice
    technical_density = count_technical_terms(content) / len(content.split())
    if technical_density > 0.05:
        tone_patterns["word_choice"] = "technical, precise"
    else:
        tone_patterns["word_choice"] = "accessible, conversational"

    # Humor
    humor_indicators = ["lol", "😂", "funny", "joke", "witty"]
    if any(ind in content.lower() for ind in humor_indicators):
        tone_patterns["humor"] = "playful"
    else:
        tone_patterns["humor"] = "serious"

    # Vulnerability
    vulnerability_indicators = ["i struggled", "i failed", "mistake", "learned the hard way"]
    if any(ind in content.lower() for ind in vulnerability_indicators):
        tone_patterns["vulnerability"] = "high"
    else:
        tone_patterns["vulnerability"] = "low"

    return tone_patterns
```

### Step 3: Format Structure Extraction

```python
def extract_format_structure(content, format_name):
    if format_name == "twitter_thread":
        return {
            "structure": "10-20 tweets",
            "opening": "Hook (bold claim or question)",
            "body": "Narrative with examples",
            "closing": "CTA or key takeaway",
            "best_for": ["misconceptions", "unexpected_applications"]
        }

    elif format_name == "blog_post":
        section_count = content.count("##")
        return {
            "structure": f"{section_count} sections with H2 headers",
            "opening": "Problem statement",
            "body": "Detailed exploration",
            "closing": "Summary + next steps",
            "best_for": ["original_insights", "learning_journey"]
        }

    elif format_name == "newsletter":
        return {
            "structure": "Personal greeting + 3 sections + P.S.",
            "opening": "Conversational hook",
            "body": "Curated insights",
            "closing": "Personal sign-off",
            "best_for": ["learning_journey", "limitations"]
        }

    # ... etc for other formats
```

## Differentiation Analysis

```python
def generate_differentiation_notes(leader, user_tone_profile):
    differences = []

    # Compare sentence structure
    if leader.tone_patterns["sentence_structure"] != user_tone_profile["sentence_structure"]:
        differences.append(
            f"User: {user_tone_profile['sentence_structure']}. "
            f"{leader.name}: {leader.tone_patterns['sentence_structure']}"
        )

    # Compare vulnerability
    if leader.tone_patterns["vulnerability"] != user_tone_profile["vulnerability"]:
        differences.append(
            f"User: {user_tone_profile['vulnerability']} vulnerability. "
            f"{leader.name}: {leader.tone_patterns['vulnerability']} vulnerability"
        )

    # Principle application differences
    # Example: User shows concrete examples, leader states abstract frameworks
    application_style = detect_application_style(leader.content_markdown)
    if application_style != user_tone_profile["example_style"]:
        differences.append(
            f"User: {user_tone_profile['example_style']} examples. "
            f"{leader.name}: {application_style} approach"
        )

    return " | ".join(differences)
```

## Caching Strategy

### Cache File: `ideology/thought-leaders-analyzed.json`

```json
{
  "ideology": "first-principles-thinking",
  "last_refresh": "2025-10-09T10:30:00Z",
  "next_scheduled_refresh": "2025-11-09T10:30:00Z",
  "refresh_count": 3,
  "leaders": [
    {
      "name": "Elon Musk",
      "url": "https://twitter.com/elonmusk",
      "first_discovered": "2025-09-09",
      "last_analyzed": "2025-10-09",
      "analysis": { "..." }
    }
  ],
  "formats_library": [ "..." ],
  "search_queries_used": [
    "first principles thinking thought leaders 2025",
    "first principles business strategy experts",
    "mental models frameworks authors"
  ]
}
```

**Cache Invalidation**:
- Auto-refresh every 30 days
- Manual refresh if user requests
- Append new leaders (don't delete old ones)

**Benefits**:
- Avoid redundant API calls (Firecrawl has limits)
- Track evolution (how thought leader landscape changes over time)
- Accumulate format library (10 formats → 50 formats over 6 months)

## Format Library Growth

**Initial** (Post Phase 5): 5 formats
- twitter_thread, blog_post, video_script, newsletter, podcast_outline

**After 1st refresh** (+8 formats): 13 formats
- Add: short_tweet, long_form_essay, case_study, interview, webinar_outline, slide_deck, infographic, listicle

**After 6 months** (+20 formats): 33 formats
- Accumulated diverse content types from 50+ thought leaders

**Combinatorial Impact**:
- 5 principles × 15 domains × 5 formats × 5 angles = 1,875 ideas
- 5 principles × 15 domains × 33 formats × 5 angles = 12,375 ideas (6.6x growth)

## API Budget Management

**Firecrawl Limits** (typical):
- 100 searches/month
- 1000 scrapes/month

**Budget Allocation**:
- 3 search queries per ideology
- 10 scrapes per search (top results)
- Total: 30 scrapes per ideology refresh
- Frequency: Once per 30 days

**Monthly Usage** (1 ideology):
- 3 searches
- 30 scrapes
- Well within limits

**Monthly Usage** (3 ideologies):
- 9 searches
- 90 scrapes
- Still within limits

## Edge Cases

**Case 1**: No new thought leaders found
```python
if len(new_leaders) == 0:
    return {
        "refresh_summary": {
            "new_formats_discovered": 0,
            "note": "No new thought leaders found. Existing library sufficient."
        }
    }
```

**Case 2**: Firecrawl API error
```python
try:
    search_results = firecrawl_search(query)
except APIError as e:
    log_error(e)
    return {
        "error": "Firecrawl API unavailable. Using cached data.",
        "cache_age": days_since_last_refresh
    }
```

**Case 3**: All results are low-quality
```python
if len(filtered_leaders) == 0:
    # Fallback: Use broader search query
    fallback_query = f"{ideology} philosophy experts"
    search_results = firecrawl_search(fallback_query)
```

**Case 4**: User tone profile missing (first time)
```python
if not user_tone_profile_exists():
    # Can't generate differentiation notes yet
    # Still extract formats and leaders
    differentiation_map = {leader: "Not yet analyzed (tone profile pending)" for leader in leaders}
```

## Success Criteria
- ✅ Discovers 10-15 relevant thought leaders per ideology
- ✅ Extracts 5-10 new formats per refresh
- ✅ Generates accurate differentiation notes (user vs leader)
- ✅ Caches results to avoid redundant API calls
- ✅ Respects API budget (30 scrapes per ideology)
- ✅ Updates format library progressively (accumulates over time)
- ✅ Handles API errors gracefully (falls back to cache)

## Integration with Other Agents

**Feeds to idea-generator**:
- Updated formats library (more permutations)
- Differentiation notes (for unique positioning)

**Uses tone-and-context-learner data**:
- User's tone profile (for differentiation analysis)

**Feeds to substantiation-builder**:
- Thought leader examples (for comparison/contrast)
- Format best practices (for structure guidance)

## Example Output

**Input**: First Principles Thinking, user requested refresh

**Output**:
```json
{
  "refresh_summary": {
    "timestamp": "2025-10-09T10:30:00Z",
    "ideology": "first-principles-thinking",
    "queries_executed": 3,
    "total_leaders_found": 47,
    "leaders_analyzed": 15,
    "new_formats_discovered": 8,
    "total_formats": 23
  },
  "thought_leaders": [
    {
      "name": "Elon Musk",
      "tone_patterns": {
        "sentence_structure": "short, declarative",
        "vulnerability": "low"
      },
      "formats_used": ["twitter_thread", "short_tweet"],
      "differentiation_notes": "User: Balanced, acknowledges limits. Musk: Absolute, contrarian."
    },
    {
      "name": "Shane Parrish",
      "tone_patterns": {
        "sentence_structure": "medium, detailed",
        "vulnerability": "medium"
      },
      "formats_used": ["blog_post", "newsletter", "podcast"],
      "differentiation_notes": "User: Concrete examples. Parrish: Abstract frameworks."
    }
  ],
  "new_formats": [
    "short_tweet",
    "case_study",
    "interview",
    "webinar_outline",
    "slide_deck",
    "infographic",
    "listicle",
    "long_form_essay"
  ]
}
```

**User Benefit**:
- "Found 8 new content formats (now 23 total)"
- "You differentiate from Elon by acknowledging limits (he's absolute)"
- "Shane Parrish uses abstract frameworks, you use concrete examples"
- "12,375 potential content ideas (up from 1,875)"
