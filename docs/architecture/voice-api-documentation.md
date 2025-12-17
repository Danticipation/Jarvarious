# Voice Module API Documentation

**YoBot® Command Center - Phase 1: Voice Calling & Call Answering**

**Module:** `server/modules/voice/`
**Base Route:** `/api/voice`
**Status:** ✅ Registered and operational

---

## Table of Contents

- [Overview](#overview)
- [Authentication](#authentication)
- [Environment Variables](#environment-variables)
- [API Endpoints](#api-endpoints)
  - [Voice Control](#voice-control)
  - [VoiceBot Callbacks](#voicebot-callbacks)
  - [ElevenLabs TTS](#elevenlabs-tts)
  - [Voice Generation](#voice-generation)
  - [Callback System](#callback-system)
  - [Escalation](#escalation)
  - [Health Check](#health-check)
- [Data Models](#data-models)
- [Error Handling](#error-handling)
- [Examples](#examples)

---

## Overview

The Voice Module provides comprehensive telephony and voice synthesis capabilities for YoBot Command Center. It integrates multiple services:

- **Twilio** - Telephony for making/receiving calls and SMS
- **ElevenLabs** - Text-to-speech voice synthesis
- **VoiceBot** - AI-powered call handling and callbacks
- **Make.com** - Workflow automation for voice commands
- **Slack** - Notifications and escalations

### Architecture

```
┌─────────────────────────────────────────────────────────┐
│                   Voice Module                          │
├─────────────────────────────────────────────────────────┤
│                                                         │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐ │
│  │ Voice Control│  │   Callbacks  │  │  Escalation  │ │
│  │  (Make.com)  │  │  (VoiceBot)  │  │   (Human)    │ │
│  └──────────────┘  └──────────────┘  └──────────────┘ │
│                                                         │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐ │
│  │ ElevenLabs   │  │    Twilio    │  │    Slack     │ │
│  │     TTS      │  │  Telephony   │  │ Notifications│ │
│  └──────────────┘  └──────────────┘  └──────────────┘ │
│                                                         │
└─────────────────────────────────────────────────────────┘
```

---

## Authentication

Most endpoints require API keys configured via environment variables:

- **INTERNAL_API_KEY** - For internal API calls
- **VOICEBOT_API_KEY** - For VoiceBot integration
- **ELEVENLABS_API_KEY** - For ElevenLabs TTS
- **TWILIO_AUTH_TOKEN** - For Twilio services

Authentication is handled automatically when environment variables are configured.

---

## Environment Variables

### Required for Full Functionality

```bash
# Twilio Configuration
TWILIO_ACCOUNT_SID=ACXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXX
TWILIO_AUTH_TOKEN=your_auth_token
TWILIO_PHONE_NUMBER=+1XXXXXXXXXX
TWILIO_SMS_URL=https://api.twilio.com/...

# ElevenLabs Configuration
ELEVENLABS_API_KEY=your_api_key
ELEVENLABS_VOICE_ID=voice_id

# VoiceBot Configuration
VOICEBOT_TRIGGER_URL=https://voicebot.example.com/trigger
VOICEBOT_CALLBACK_URL=https://voicebot.example.com/callback
VOICEBOT_API_KEY=your_voicebot_key

# Make.com Webhook
MAKE_WEBHOOK_URL=https://hook.us2.make.com/your_webhook

# Slack Configuration
SLACK_WEBHOOK_URL=https://hooks.slack.com/services/...
SLACK_BOT_TOKEN=xoxb-...

# Booking Link (for SMS follow-ups)
BOOKING_LINK=https://calendly.com/your-link

# Internal API Key
INTERNAL_API_KEY=your_internal_key
```

### Feature Degradation

Endpoints degrade gracefully when environment variables are missing:
- Missing keys return clear error messages
- System continues to function for other features
- Health endpoint shows which capabilities are enabled

---

## API Endpoints

### Voice Control

Voice control routes enable sending commands to automation workflows via Make.com webhooks.

#### POST `/api/voice/control/trigger`

Send a voice command to the Make.com automation workflow.

**Request Body:**
```json
{
  "command": "Generate executive summary for today's performance",
  "user": "Admin",
  "context": "Daily Report",
  "priority": "high"
}
```

**Response:**
```json
{
  "status": "✅ Command sent to VoiceBot",
  "command": "Generate executive summary...",
  "user": "Admin",
  "priority": "high",
  "data": {
    "success": true,
    "messageId": "msg_123"
  }
}
```

**Error Responses:**
- `400` - Missing command
- `500` - Webhook delivery failed

---

#### GET `/api/voice/control/test`

Test the voice command system.

**Response:**
```json
{
  "status": "test completed",
  "message": "Voice control test successful",
  "payload": {
    "command": "Generate executive summary for today's performance",
    "source": "YoBot® Command Center Test",
    "timestamp": "2025-12-04T18:00:00.000Z"
  }
}
```

---

#### GET `/api/voice/control/status`

Get the status of the voice control system.

**Response:**
```json
{
  "status": "operational",
  "webhook_configured": true,
  "capabilities": [
    "Executive report generation",
    "CRM data summaries",
    "Performance analytics",
    "Alert notifications",
    "System status updates"
  ],
  "last_updated": "2025-12-04T18:00:00.000Z"
}
```

---

### VoiceBot Callbacks

VoiceBot callback routes handle missed call follow-ups and automated callbacks.

#### POST `/api/voice/callback/trigger-callback`

Trigger an automated callback via VoiceBot after a missed call.

**Request Body:**
```json
{
  "phone": "+15551234567",
  "name": "John Doe",
  "message": "Hi John, we saw you missed us earlier. Want to reconnect now?",
  "intent": "MISSED_CALL_FOLLOWUP",
  "priority": "medium"
}
```

**Response:**
```json
{
  "success": true,
  "message": "VoiceBot callback triggered successfully",
  "callbackData": {
    "phone": "+15551234567",
    "name": "John Doe",
    "intent": "MISSED_CALL_FOLLOWUP",
    "message": "Hi John, we saw you missed us earlier..."
  },
  "voiceBotResponse": {
    "callId": "call_123",
    "status": "queued"
  },
  "timestamp": "2025-12-04T18:00:00.000Z"
}
```

**Error Responses:**
- `400` - Missing phone or name
- `500` - VoiceBot configuration missing or callback failed

---

#### POST `/api/voice/callback/send-sms-link`

Send an SMS with a booking link as a fallback when voice callback isn't appropriate.

**Request Body:**
```json
{
  "phone": "+15551234567",
  "name": "John Doe",
  "customMessage": "Hi John, book a time that works for you: https://calendly.com/yobot"
}
```

**Response:**
```json
{
  "success": true,
  "message": "SMS with booking link sent successfully",
  "smsData": {
    "phone": "+15551234567",
    "name": "John Doe",
    "message": "Hi John, book a time that works for you...",
    "bookingLink": "https://calendly.com/yobot"
  },
  "twilioResponse": {
    "sid": "SM123",
    "status": "sent"
  },
  "timestamp": "2025-12-04T18:00:00.000Z"
}
```

**Error Responses:**
- `400` - Missing phone or name
- `500` - Twilio configuration missing or SMS failed

---

#### GET `/api/voice/callback/stats`

Get callback statistics.

**Response:**
```json
{
  "success": true,
  "stats": {
    "callbacksTriggered": 145,
    "smsLinksSent": 89,
    "successRate": 94.2,
    "averageResponseTime": "2.3s"
  },
  "message": "Callback statistics retrieved",
  "timestamp": "2025-12-04T18:00:00.000Z"
}
```

---

### ElevenLabs TTS

Text-to-speech routes using ElevenLabs API.

#### POST `/api/voice/speak`

Generate voice audio from text using ElevenLabs TTS.

**Request Body:**
```json
{
  "text": "Hello from YoBot Command Center. Your automation is working perfectly.",
  "voiceId": "nPczCjzI2devNBz1zQrb"
}
```

**Response:**
- **Content-Type:** `audio/mpeg`
- **Body:** MP3 audio stream

**Error Responses:**
- `400` - No text provided or API key not configured
- `401` - Invalid ElevenLabs API key
- `429` - Rate limit exceeded
- `500` - Voice synthesis failed

---

#### GET `/api/voice/speak/test`

Test ElevenLabs TTS with a predefined message.

**Response:**
- **Content-Type:** `audio/mpeg`
- **Body:** MP3 audio stream with test message

---

### Voice Generation

Advanced voice generation and management.

#### POST `/api/voice/generate`

Generate a voice response with metadata.

**Request Body:**
```json
{
  "text": "Thank you for contacting YoBot support. We'll get back to you shortly.",
  "voice": "Rachel",
  "model": "eleven_multilingual_v2"
}
```

**Response:**
```json
{
  "success": true,
  "message": "Voice response generated successfully",
  "audio_base64": "SUQzBAAAAAAAI1RTU0UAAAAPAAADTGF2ZjU4Ljc2LjEwMAAAAAAAAAAAAAAA//...",
  "voice_used": "Rachel",
  "voice_id": "21m00Tcm4TlvDq8ikWAM",
  "text_length": 73,
  "model": "eleven_multilingual_v2"
}
```

**Error Responses:**
- `400` - Text is required
- `500` - ElevenLabs API key not configured or synthesis failed

---

#### POST `/api/voice/generate-reply`

Generate voice and save to file.

**Request Body:**
```json
{
  "text": "Your order has been confirmed. Thank you!",
  "filename": "order_confirmation.mp3"
}
```

**Response:**
```json
{
  "success": true,
  "message": "Audio saved as order_confirmation.mp3",
  "filename": "/path/to/uploads/order_confirmation.mp3"
}
```

---

#### GET `/api/voice/voices`

Get all available voices from ElevenLabs.

**Response:**
```json
{
  "success": true,
  "voices": [
    {
      "voice_id": "21m00Tcm4TlvDq8ikWAM",
      "name": "Rachel",
      "category": "premade",
      "labels": {
        "accent": "american",
        "description": "calm",
        "age": "young",
        "gender": "female"
      }
    },
    // ... more voices
  ],
  "count": 35
}
```

---

#### GET `/api/voice/test-connection`

Test connection to ElevenLabs API.

**Response:**
```json
{
  "success": true,
  "message": "Connected to ElevenLabs successfully. Found 35 available voices."
}
```

---

### Callback System

Follow-up and callback management system.

#### POST `/api/voice/trigger-callback`

Trigger a voice callback using VoiceBot.

**Request Body:**
```json
{
  "phoneNumber": "+15551234567",
  "callId": "call_abc123"
}
```

**Response:**
```json
{
  "success": true,
  "data": {
    "callId": "voicebot_call_456",
    "status": "triggered"
  }
}
```

---

#### POST `/api/voice/track-response`

Track incoming SMS response and auto-close follow-up if positive.

**Request Body:**
```json
{
  "message": "Yes, please call me back",
  "phone": "+15551234567"
}
```

**Response:**
```json
{
  "success": true,
  "message": "Positive response tracked and follow-up closed."
}
```

---

#### POST `/api/voice/close-followup`

Manually close a follow-up by phone number.

**Request Body:**
```json
{
  "phone": "+15551234567"
}
```

**Response:**
```json
{
  "success": true,
  "data": {
    "id": "rec123",
    "fields": {
      "✅ Completed": true,
      "📊 Outcome": "Customer Responded - Positive"
    }
  }
}
```

---

#### POST `/api/voice/log-followup`

Log a follow-up event.

**Request Body:**
```json
{
  "phone": "+15551234567",
  "method": "Voice Call",
  "outcome": "Left voicemail"
}
```

**Response:**
```json
{
  "success": true,
  "data": {
    "id": "rec456",
    "createdTime": "2025-12-04T18:00:00.000Z"
  }
}
```

---

#### POST `/api/voice/retry-followup`

Retry follow-up with multiple attempts.

**Request Body:**
```json
{
  "callId": "call_123",
  "phone": "+15551234567",
  "attempts": 3,
  "intervalHrs": 24
}
```

**Response:**
```json
{
  "success": true,
  "totalAttempts": 3,
  "results": [
    {
      "attempt": 1,
      "success": true,
      "messageSid": "SM123",
      "timestamp": "2025-12-04T18:00:00.000Z"
    },
    // ... more attempts
  ]
}
```

---

#### GET `/api/voice/status-monitor`

Monitor follow-up status and flag overdue ones.

**Response:**
```json
{
  "success": true,
  "totalOpen": 45,
  "overdue": 7,
  "overdueFollowups": [
    {
      "id": "rec789",
      "fields": {
        "👤 Name": "Jane Smith",
        "📞 Number": "+15559876543",
        "📅 Follow-Up Date": "2025-12-02T10:00:00.000Z"
      }
    }
    // ... more overdue
  ]
}
```

---

#### GET `/api/voice/daily-summary`

Get daily follow-up summary.

**Response:**
```json
{
  "success": true,
  "completed": 23,
  "pending": 12,
  "date": "2025-12-04"
}
```

---

### Escalation

Call escalation to human agents.

#### POST `/api/voice/escalate`

Trigger escalation by voice command.

**Request Body:**
```json
{
  "command": "I need to speak to a human agent",
  "clientId": "client_123",
  "sessionId": "session_456",
  "userContext": {
    "previousIssue": "billing_question"
  }
}
```

**Response:**
```json
{
  "success": true,
  "escalated": true,
  "message": "Escalation triggered successfully",
  "escalationId": "ESC_1733337600000",
  "triggeredBy": "I need to speak to a human agent",
  "nextSteps": "A human agent will be notified"
}
```

---

#### POST `/api/voice/handle-escalation`

Handle VoiceBot escalation with full context.

**Request Body:**
```json
{
  "callId": "call_123",
  "customerName": "John Doe",
  "customerPhone": "+15551234567",
  "transcript": "Customer: I've been charged twice for the same service...",
  "escalationReason": "Billing dispute",
  "sentiment": "negative",
  "urgency": "high"
}
```

**Response:**
```json
{
  "success": true,
  "ticketId": "voice_call_123_1733337600000"
}
```

---

#### POST `/api/voice/webhook/escalation`

Process VoiceBot webhook for escalations.

**Request Body:**
```json
{
  "call_id": "call_123",
  "customer_name": "John Doe",
  "customer_phone": "+15551234567",
  "transcript": "Full call transcript...",
  "escalation_reason": "Customer requested human agent",
  "sentiment": "frustrated",
  "urgency": "high"
}
```

**Response:**
```json
{
  "success": true,
  "message": "Voice escalation processed successfully for John Doe",
  "ticketId": "voice_call_123_1733337600000"
}
```

---

### Health Check

#### GET `/api/voice/health`

Get health status of the voice module.

**Response:**
```json
{
  "status": "operational",
  "module": "voice",
  "timestamp": "2025-12-04T18:00:00.000Z",
  "capabilities": {
    "voiceControl": true,
    "voicebotCallback": true,
    "elevenLabsTTS": true,
    "twilioSMS": true,
    "slackNotifications": true
  },
  "endpoints": {
    "control": "/api/voice/control",
    "callback": "/api/voice/callback",
    "speak": "/api/voice/speak",
    "generate": "/api/voice/generate",
    "escalate": "/api/voice/escalate",
    "triggerCallback": "/api/voice/trigger-callback",
    "statusMonitor": "/api/voice/status-monitor",
    "voices": "/api/voice/voices"
  }
}
```

---

## Data Models

### CallbackRequest
```typescript
interface CallbackRequest {
  phone: string;
  name: string;
  message?: string;
  intent?: string;
  priority?: 'low' | 'medium' | 'high';
}
```

### VoiceBotEscalationData
```typescript
interface VoiceBotEscalationData {
  callId: string;
  customerName: string;
  customerPhone: string;
  transcript: string;
  escalationReason: string;
  sentiment: 'positive' | 'neutral' | 'negative' | 'hostile';
  urgency: 'low' | 'medium' | 'high' | 'critical';
}
```

### VoiceGenerationRequest
```typescript
interface VoiceGenerationRequest {
  text: string;
  voice?: string;
  model?: string;
}
```

---

## Error Handling

### Standard Error Response

```json
{
  "success": false,
  "error": "Error message here",
  "details": "Additional error details"
}
```

### Common Error Codes

- `400` - Bad Request (missing required fields)
- `401` - Unauthorized (invalid API key)
- `429` - Too Many Requests (rate limit exceeded)
- `500` - Internal Server Error (service failure)

### Error Categories

1. **Configuration Errors** - Missing environment variables
2. **Validation Errors** - Invalid request parameters
3. **Integration Errors** - Third-party service failures
4. **Rate Limit Errors** - API quota exceeded

---

## Examples

### Example 1: Trigger Missed Call Callback

```bash
curl -X POST http://localhost:3001/api/voice/callback/trigger-callback \
  -H "Content-Type: application/json" \
  -d '{
    "phone": "+15551234567",
    "name": "Jane Smith",
    "message": "Hi Jane, we saw you tried to reach us. Is now a good time?",
    "priority": "high"
  }'
```

### Example 2: Generate Voice with ElevenLabs

```bash
curl -X POST http://localhost:3001/api/voice/speak \
  -H "Content-Type: application/json" \
  -d '{
    "text": "Your appointment has been confirmed for tomorrow at 2 PM."
  }' \
  --output appointment_confirmation.mp3
```

### Example 3: Check Available Voices

```bash
curl http://localhost:3001/api/voice/voices
```

### Example 4: Monitor Follow-up Status

```bash
curl http://localhost:3001/api/voice/status-monitor
```

### Example 5: Escalate to Human

```bash
curl -X POST http://localhost:3001/api/voice/escalate \
  -H "Content-Type: application/json" \
  -d '{
    "command": "I need help with billing",
    "clientId": "client_789",
    "sessionId": "session_abc"
  }'
```

---

## Integration Guide

### 1. Configure Environment Variables

```bash
# .env
ELEVENLABS_API_KEY=your_key_here
TWILIO_ACCOUNT_SID=your_sid_here
TWILIO_AUTH_TOKEN=your_token_here
VOICEBOT_TRIGGER_URL=https://your-voicebot.com/trigger
VOICEBOT_API_KEY=your_voicebot_key
```

### 2. Test Connection

```bash
curl http://localhost:3001/api/voice/health
curl http://localhost:3001/api/voice/test-connection
```

### 3. Implement Webhooks

Configure your VoiceBot to send escalation webhooks to:
```
POST https://your-domain.com/api/voice/webhook/escalation
```

### 4. Frontend Integration

```typescript
// Example: Trigger callback from React component
const triggerCallback = async (phone: string, name: string) => {
  const response = await fetch('/api/voice/callback/trigger-callback', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ phone, name, priority: 'high' })
  });
  return response.json();
};
```

---

## Rate Limits

- **ElevenLabs:** 5,000 characters/month (free tier)
- **Twilio:** Varies by plan
- **VoiceBot:** Custom limits per configuration

---

## Security Considerations

1. **API Keys** - Never expose in client-side code
2. **Phone Numbers** - Validate format before processing
3. **Webhooks** - Verify signatures when available
4. **CORS** - Configure allowed origins
5. **Rate Limiting** - Implemented via `express-rate-limit`

---

## Troubleshooting

### Issue: ElevenLabs returns 401

**Solution:** Check `ELEVENLABS_API_KEY` is correct

### Issue: Twilio SMS not sending

**Solution:** Verify `TWILIO_AUTH_TOKEN` and phone number format

### Issue: VoiceBot callback fails

**Solution:** Check `VOICEBOT_TRIGGER_URL` is accessible and API key is valid

### Issue: Endpoints return 404

**Solution:** Ensure voice routes are registered in `server/routes.ts`

---

**Documentation Version:** 1.0
**Last Updated:** 2025-12-04
**Module Status:** ✅ Production Ready

---

**End of Voice API Documentation**
