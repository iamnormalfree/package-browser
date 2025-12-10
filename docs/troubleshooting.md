# Troubleshooting Guide

## Common Issues and Solutions

### 1. CORS Error with n8n Webhook

**Error Message:**
```
Access to fetch at 'https://your-n8n-webhook-url' from origin 'chrome-extension://...' has been blocked by CORS policy
```

**Cause:** The n8n webhook is not configured to allow requests from Chrome extensions.

**Solution:**

#### Option A: Configure n8n Webhook CORS Headers
1. Open your n8n workflow
2. Find the Webhook node that receives the extension data
3. Add a **Set** node after the Webhook node with these settings:
   - **Set**: `Headers`
   - **Name**: `Access-Control-Allow-Origin`
   - **Value**: `*` (or `chrome-extension://` for security)
   - **Name**: `Access-Control-Allow-Methods`
   - **Value**: `POST, OPTIONS`
   - **Name**: `Access-Control-Allow-Headers`
   - **Value**: `Content-Type`

#### Option B: Use n8n Cloud/Self-hosted with CORS Middleware
If you're using n8n Cloud or self-hosted, you can configure CORS at the server level:

1. Add environment variable: `N8N_CORS_ORIGIN=*`
2. Or for security: `N8N_CORS_ORIGIN=chrome-extension://`

#### Option C: Use a Proxy Service
Create a simple proxy service that forwards requests to your n8n webhook:

```javascript
// Simple Express.js proxy
app.use(cors({
  origin: true,
  credentials: true
}));

app.post('/webhook-proxy', (req, res) => {
  fetch('your-n8n-webhook-url', {
    method: 'POST',
    headers: req.headers,
    body: JSON.stringify(req.body)
  }).then(response => response.json())
    .then(data => res.json(data));
});
```

### 2. JSON Parsing Errors

**Error Message:**
```
Failed to parse LLM response: SyntaxError: Expected ',' or ']' after array element
```

**Cause:** The LLM is returning malformed JSON that cannot be parsed.

**Solutions:**

#### Check LLM Configuration
1. Go to Settings → LLM Configuration
2. Verify your API key is correct
3. Try a different model (recommend `gpt-3.5-turbo` for OpenAI)
4. Reduce the temperature setting (try 0.1 or lower)

#### Improve Prompt Engineering
The extension now includes better JSON formatting instructions, but you can also:
- Use shorter, clearer WhatsApp messages
- Ensure the text includes clear rate information
- Try parsing one package at a time for complex messages

#### Use Mock Mode for Testing
If LLM issues persist:
1. Remove your LLM API key from settings
2. The extension will use mock data for testing
3. This helps isolate whether the issue is with LLM or extension logic

### 3. Low Confidence Scores

**Issue:** AI consistently returns low confidence scores (< 0.5)

**Solutions:**

#### Improve Input Quality
- Include clear bank names in messages
- Use standard rate format (e.g., "2.5% Fixed", "3M SORA + 1.2%")
- Include complete package information
- Avoid overly casual language

#### Check Bank Detection
- Ensure banker alias matches actual bank names
- Use standard bank names (DBS, UOB, OCBC, etc.)
- Include bank-specific terminology in messages

### 4. Network Issues

**Error Message:**
```
Network connectivity issue detected. The extension will work in offline mode.
```

**Cause:** Internet connection issues or API endpoint problems.

**Solutions:**

#### Check Internet Connection
1. Verify you can access the internet
2. Test the API endpoint directly in browser
3. Check if your network blocks certain domains

#### Verify API Settings
1. Go to Settings → LLM Configuration
2. Test the API endpoint URL
3. Ensure API key has proper permissions
4. Check API quota/rate limits

#### Use Local Storage Mode
The extension stores learning data locally even when webhooks fail:
1. Data is saved in Chrome's local storage
2. You can export/import patterns manually
3. The extension will continue learning from local data

### 5. Extension Performance Issues

**Issue:** Slow parsing or UI freezing

**Solutions:**

#### Optimize Text Input
- Keep WhatsApp messages under 10KB
- Split very long messages into smaller chunks
- Remove unnecessary formatting or images

#### Clear Extension Data
1. Go to Settings → Clear Data
2. This removes stored patterns and cache
3. Restart the extension

#### Check Chrome Resources
1. Open Chrome Task Manager (Shift+Esc)
2. Look for high memory usage by extension
3. Restart Chrome if needed

### 6. Data Sync Issues

**Issue:** Settings or data not persisting between sessions

**Solutions:**

#### Check Chrome Sync
1. Ensure Chrome sync is enabled
2. Check if extension has sync permissions
3. Try signing out and back into Chrome

#### Manual Backup
1. Export your settings from Settings panel
2. Save the JSON file as backup
3. Import if data is lost

## Getting Help

If these solutions don't resolve your issue:

1. **Check Console Logs:**
   - Open Chrome DevTools (F12)
   - Go to Console tab
   - Look for error messages
   - Include these in your support request

2. **Report Issues:**
   - Include error messages
   - Describe steps to reproduce
   - Share (anonymized) WhatsApp text that causes issues
   - Mention your Chrome version and OS

3. **Debug Mode:**
   - Enable debug logging in extension settings
   - This provides more detailed error information
   - Include debug logs in support requests

## Advanced Configuration

### Custom LLM Endpoints

For advanced users, you can configure custom LLM endpoints:

1. Set up your own OpenAI-compatible API
2. Configure endpoint URL in settings
3. Ensure the API returns OpenAI-compatible responses
4. Test with simple queries first

### Pattern Learning Customization

The extension learns from your corrections:

1. Local patterns are stored in Chrome storage
2. You can export/import pattern files
3. Patterns improve bank detection over time
4. Clear patterns if detection becomes worse

---

*Last updated: [Current Date]*
*For more help, check the project documentation or create an issue on GitHub.* 