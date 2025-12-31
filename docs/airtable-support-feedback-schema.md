# Airtable Schema: Support & Feedback

This document defines the Airtable schema for the AI Support and Feature Requests modules.

## Base Configuration

- **Base ID**: Use existing `AIRTABLE_BASE_ID` or `LEGAL_BASE_ID`
- **API Key**: `AIRTABLE_API_KEY` environment variable

---

## Table 1: SupportArticles

Knowledge base articles for AI chat to reference.

### Fields

| Field Name | Type | Description | Required | Example |
|------------|------|-------------|----------|---------|
| Title | Single line text | Article title | Yes | "How to Create a New Matter" |
| Slug | Single line text | URL-friendly identifier | Yes | "how-to-create-matter" |
| Body | Long text | Full article content (markdown) | Yes | "To create a new matter..." |
| Excerpt | Long text | Short summary (200 chars) | No | "Learn how to create..." |
| Tags | Multiple select | Topic tags | No | "matters", "getting-started" |
| Product Area | Single select | Platform area | Yes | "matters" |
| Status | Single select | Publication status | Yes | "published" |
| Created At | Date/time | Creation timestamp | Yes | Auto-generated |
| Updated At | Date/time | Last update timestamp | Yes | Auto-generated |

### Product Area Options
- dashboard
- matters
- clients
- documents
- calendar
- billing
- trust-accounting
- reporting
- settings
- other

### Status Options
- draft
- published
- archived

### Sample Record

```json
{
  "Title": "How to Create a New Matter",
  "Slug": "how-to-create-matter",
  "Body": "# Creating a New Matter\n\n1. Navigate to Matters...",
  "Excerpt": "Learn how to create and configure a new matter in the system",
  "Tags": ["matters", "getting-started"],
  "Product Area": "matters",
  "Status": "published",
  "Created At": "2025-01-15T10:00:00.000Z",
  "Updated At": "2025-01-15T10:00:00.000Z"
}
```

---

## Table 2: SupportTickets

Escalated support tickets from AI chat.

### Fields

| Field Name | Type | Description | Required | Example |
|------------|------|-------------|----------|---------|
| Status | Single select | Ticket status | Yes | "open" |
| Priority | Single select | Urgency level | Yes | "medium" |
| User ID | Single line text | User identifier | No | "user_123" |
| Org ID | Single line text | Organization ID | No | "org_456" |
| Title | Single line text | Issue title | Yes | "Cannot export invoice" |
| Summary | Long text | Issue description | Yes | "When I try to..." |
| Reproduction Steps | Long text | How to reproduce | No | "1. Go to billing..." |
| Expected Behavior | Long text | What should happen | No | "Invoice should download" |
| Actual Behavior | Long text | What actually happens | No | "Error message appears" |
| Route | Single line text | Page where issue occurred | No | "/legal/billing" |
| Error Code | Single line text | Error code if applicable | No | "INVOICE_EXPORT_ERR" |
| Transcript | Long text | JSON of chat messages | No | "[{...}]" |
| Context | Long text | JSON of page context | No | "{...}" |
| Created At | Date/time | Creation timestamp | Yes | Auto-generated |
| Updated At | Date/time | Last update timestamp | No | Auto-generated |
| Resolved At | Date/time | Resolution timestamp | No | Auto-generated |

### Status Options
- open
- in_progress
- resolved
- closed

### Priority Options
- low
- medium
- high
- critical

---

## Table 3: FeatureRequests

User-submitted feature ideas.

### Fields

| Field Name | Type | Description | Required | Example |
|------------|------|-------------|----------|---------|
| Title | Single line text | Feature title | Yes | "Bulk invoice export to PDF" |
| Description | Long text | Feature description | Yes | "Add ability to..." |
| Area | Single select | Product area | Yes | "billing" |
| Importance | Single select | User importance rating | Yes | "important" |
| Status | Single select | Development status | Yes | "under-review" |
| Votes | Number | Total vote count | Yes | 47 |
| User ID | Single line text | Submitter user ID | No | "user_123" |
| User Name | Single line text | Submitter name | No | "John Doe" |
| Tags | Multiple select | Feature tags | No | "export", "pdf" |
| Internal Notes | Long text | Admin-only notes | No | "Scheduled for Q2" |
| Created At | Date/time | Submission timestamp | Yes | Auto-generated |
| Updated At | Date/time | Last update timestamp | No | Auto-generated |
| Shipped At | Date/time | Shipped timestamp | No | Auto-generated |

### Area Options
- dashboard
- matters
- billing
- documents
- ai
- mobile
- integrations
- reporting
- calendar
- trust-accounting
- other

### Importance Options
- nice-to-have
- important
- critical

### Status Options
- under-review
- planned
- in-progress
- shipped
- declined

---

## Table 4: FeatureVotes

Individual user votes on feature requests.

### Fields

| Field Name | Type | Description | Required | Example |
|------------|------|-------------|----------|---------|
| Request ID | Single line text | Feature request ID (Airtable record ID) | Yes | "recABC123" |
| User ID | Single line text | Voting user ID | Yes | "user_123" |
| Created At | Date/time | Vote timestamp | Yes | Auto-generated |

### Notes
- Each user can vote once per feature request
- Votes are counted and aggregated in FeatureRequests.Votes field
- Deleting a vote decrements the count

---

## Setup Instructions

### 1. Create Tables

In your Airtable base, create four tables with the exact names:
- `SupportArticles`
- `SupportTickets`
- `FeatureRequests`
- `FeatureVotes`

### 2. Configure Fields

For each table, create fields matching the schema above with exact names (case-sensitive).

### 3. Set Field Types

Ensure field types match exactly:
- **Single select**: Use dropdown values from "Options" section
- **Multiple select**: Allow multiple tags
- **Long text**: Enable rich text/markdown if desired
- **Number**: Integer format for Votes
- **Date/time**: Include time with ISO 8601 format

### 4. Permissions

- **API access**: Ensure API key has read/write permissions
- **Base sharing**: Configure base sharing for team collaboration

### 5. Validation

Test API access:

```bash
curl "https://api.airtable.com/v0/YOUR_BASE_ID/SupportArticles" \
  -H "Authorization: Bearer YOUR_API_KEY"
```

---

## Data Migration

If migrating from existing support system:

1. Export tickets/articles to CSV
2. Map fields to new schema
3. Import via Airtable CSV import
4. Verify data integrity
5. Update any hardcoded references

---

## Maintenance

### Regular Tasks

- **Weekly**: Review "under-review" feature requests, update statuses
- **Monthly**: Archive old support tickets (>90 days closed)
- **Quarterly**: Audit KB articles, update stale content

### Monitoring

- Track ticket volume trends
- Monitor AI resolution rate
- Review feature request voting patterns
- Identify knowledge gaps from common questions

---

## Security & Privacy

### PII Protection

- Never store full names, emails, or phone numbers in ticket transcripts
- Context sanitization removes PII before storage
- Use user IDs instead of personal identifiers

### Access Control

- Limit admin access to Internal Notes field
- Restrict status updates to authorized users
- Audit log all ticket/request modifications

---

## Troubleshooting

### Common Issues

**Issue**: API returns 404 for table
- **Solution**: Verify table name matches exactly (case-sensitive)

**Issue**: Field validation errors
- **Solution**: Check field types and option values match schema

**Issue**: Votes not updating
- **Solution**: Ensure FeatureRequests.Votes is Number type, not Formula

**Issue**: Articles not searchable
- **Solution**: Verify Status = "published" and tags are set

---

## Version History

- **v1.0** (2025-01-30): Initial schema for AI Support & Feature Requests
