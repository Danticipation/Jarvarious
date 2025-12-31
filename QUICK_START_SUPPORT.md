# Quick Start Guide: AI Support & Feature Requests

Get the AI Chat Support and Feature Requests module up and running in 15 minutes.

---

## Prerequisites

- [ ] Node.js 18+ installed
- [ ] OpenAI API account with billing enabled
- [ ] Airtable account with API access
- [ ] YoBot Command Center repo cloned

---

## Step 1: Configure Environment Variables (2 minutes)

1. **Copy the example environment file**:
   ```bash
   cp .env.example .env
   ```

2. **Add your API keys**:
   ```bash
   # Required for AI Chat
   OPENAI_API_KEY=sk-...your-openai-key

   # Required for Data Storage
   AIRTABLE_API_KEY=key...your-airtable-key
   AIRTABLE_BASE_ID=app...your-base-id
   ```

3. **Optional: Customize AI behavior**:
   ```bash
   OPENAI_MODEL=gpt-4-turbo-preview  # Or gpt-4, gpt-3.5-turbo
   OPENAI_TEMPERATURE=0.7            # 0 = factual, 1 = creative
   OPENAI_MAX_TOKENS=1000            # Max response length
   ```

---

## Step 2: Create Airtable Tables (5 minutes)

### Option A: Manual Setup

1. **Open your Airtable base**
2. **Create 4 new tables**:
   - `SupportArticles`
   - `SupportTickets`
   - `FeatureRequests`
   - `FeatureVotes`

3. **Configure fields** per schema in `docs/airtable-support-feedback-schema.md`

### Option B: Import from Template (Faster)

1. **Download** `docs/airtable-support-feedback-schema.md`
2. **Follow the field specifications** to match exactly
3. **Verify** field types match (Single select, Long text, Number, etc.)

---

## Step 3: Seed Knowledge Base Articles (3 minutes)

### Import Seed Articles

1. **Open** `docs/seed-kb-articles.json`
2. **For each article**, create a record in `SupportArticles` table:
   - Copy Title → Title field
   - Copy Slug → Slug field
   - Copy Body → Body field
   - Copy Excerpt → Excerpt field
   - Copy Tags → Tags field (comma-separated)
   - Set Product Area → Select from dropdown
   - Set Status → "published"
   - Set Created At → Current timestamp
   - Set Updated At → Current timestamp

### Quick Import Script (Optional)

If you prefer automation, use this Node.js script:

```javascript
// scripts/seed-kb-articles.js
const Airtable = require('airtable');
const articles = require('../docs/seed-kb-articles.json');

const base = new Airtable({
  apiKey: process.env.AIRTABLE_API_KEY
}).base(process.env.AIRTABLE_BASE_ID);

async function seedArticles() {
  for (const article of articles) {
    await base('SupportArticles').create({
      Title: article.Title,
      Slug: article.Slug,
      Body: article.Body,
      Excerpt: article.Excerpt,
      Tags: article.Tags,
      'Product Area': article['Product Area'],
      Status: article.Status,
      'Created At': new Date().toISOString(),
      'Updated At': new Date().toISOString(),
    });
    console.log(`✓ Created: ${article.Title}`);
  }
}

seedArticles().then(() => console.log('Done!'));
```

Run it:
```bash
node scripts/seed-kb-articles.js
```

---

## Step 4: Install Dependencies (2 minutes)

```bash
# Install server dependencies
npm install

# Install client dependencies
cd client && npm install && cd ..
```

---

## Step 5: Start the Development Server (1 minute)

```bash
# Start both server and client
npm run dev
```

Or separately:
```bash
# Terminal 1: Server
npm run server

# Terminal 2: Client
cd client && npm run dev
```

---

## Step 6: Test the Integration (2 minutes)

### Test AI Chat Support

1. **Open** http://localhost:3000/legal/dashboard
2. **Click** the chat icon in the topbar (💬 MessageSquare icon)
3. **Type**: "How do I create a matter?"
4. **Verify**:
   - AI responds with relevant information
   - KB article citation appears below response
   - Response time < 5 seconds

### Test Feature Requests

1. **Navigate** to http://localhost:3000/legal/feedback
2. **Click** "Submit Idea" button
3. **Fill out form**:
   - Title: "Test feature request"
   - Description: "This is a test to verify the system works"
   - Area: "Dashboard"
   - Importance: "Nice to have"
4. **Click** "Submit Feature Request"
5. **Verify**:
   - Request appears in list
   - Vote button is clickable
   - Status badge shows "Under Review"

---

## Troubleshooting

### Issue: "OpenAI API error: 401"
**Solution**: Check your `OPENAI_API_KEY` is correct and has billing enabled

### Issue: "Airtable API error: 404"
**Solution**: Verify table names match exactly: `SupportArticles`, `SupportTickets`, etc.

### Issue: "No KB citations appearing"
**Solution**:
1. Check articles have `Status` = "published"
2. Verify articles have relevant tags
3. Check console for search errors

### Issue: "Support drawer not opening"
**Solution**:
1. Check browser console for React errors
2. Verify `SupportContextProvider` wraps the app
3. Check imports in `LegalLayout.tsx`

---

## Production Deployment Checklist

Before deploying to production:

- [ ] **Environment variables** set in production environment
- [ ] **OpenAI API key** has sufficient credits/billing
- [ ] **Airtable tables** created and populated
- [ ] **KB articles** seeded (minimum 5-10 articles)
- [ ] **Rate limiting** configured for API endpoints
- [ ] **Error monitoring** (Sentry, etc.) enabled
- [ ] **Analytics** tracking implemented
- [ ] **Load testing** performed (expected traffic)
- [ ] **Backup plan** for Airtable data
- [ ] **User documentation** published

---

## Next Steps

Once you have the system running:

1. **Expand Knowledge Base**: Add 10-20 more articles covering all features
2. **Customize System Prompt**: Edit `server/modules/support/aiProvider.ts` for brand voice
3. **Monitor Metrics**: Track deflection rate, response time, user satisfaction
4. **Train Team**: Show support team how to manage tickets in Airtable
5. **Collect Feedback**: Ask users for input on AI responses
6. **Iterate**: Review common questions, add KB articles to improve deflection

---

## Additional Resources

- **Full Documentation**: `docs/support-ai.md`
- **API Reference**: `docs/support-ai.md#api-reference`
- **Airtable Schema**: `docs/airtable-support-feedback-schema.md`
- **Implementation Summary**: `IMPLEMENTATION_SUMMARY.md`
- **Unit Tests**: `client/src/utils/sanitizeSupportContext.test.ts`

---

## Need Help?

- **Documentation Questions**: Review `docs/support-ai.md`
- **Code Questions**: Check inline comments in source files
- **Configuration Questions**: See `IMPLEMENTATION_SUMMARY.md` Setup section
- **Bug Reports**: Create GitHub issue with label `support-ai`

---

## Success Criteria

Your system is working correctly when:

✅ **Chat opens** from topbar button
✅ **AI responds** within 5 seconds
✅ **KB citations** appear for relevant questions
✅ **Tickets create** when escalated
✅ **Feature requests** submit and appear in list
✅ **Voting** increments/decrements correctly
✅ **Dark/light mode** works in both /support and /feedback
✅ **No console errors** in browser dev tools

---

**Estimated Setup Time**: 15 minutes
**Ready for Production**: After testing and KB expansion

*Last updated: 2025-01-30*
