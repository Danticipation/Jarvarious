import { Router } from 'express';
import voiceControlRouter from './voiceControl';
import voiceBotCallbackRouter from './voiceBotCallback';
import speakRouter from './speak';
import {
  generateVoiceResponse,
  triggerEscalationByCommand,
  testVoiceSynthesis
} from './voiceAutomation';
import {
  triggerVoiceCallback,
  trackResponse,
  closeOutFollowupByPhone,
  logFollowupEventByPhone,
  retryFollowup,
  statusMonitor,
  dailySummaryPush
} from './voiceCallbackSystem';
import {
  handleVoiceBotEscalation,
  processVoiceBotWebhook
} from './voiceBotEscalation';
import {
  generateVoiceReply,
  testElevenLabsConnection,
  getAvailableVoices
} from './voiceGeneration';

const router = Router();

/**
 * Voice Module Routes
 *
 * This module handles all voice-related functionality including:
 * - Twilio integration for telephony
 * - ElevenLabs TTS for voice synthesis
 * - VoiceBot callbacks and escalations
 * - SMS follow-ups
 * - Call queue management
 */

// =====================================================
// Voice Control Routes (Make.com webhook integration)
// =====================================================
router.use('/control', voiceControlRouter);
// POST /api/voice/control/trigger - Send voice command to Make webhook
// GET /api/voice/control/test - Test voice command
// GET /api/voice/control/status - Get voice system status

// =====================================================
// VoiceBot Callback Routes (Missed call follow-up)
// =====================================================
router.use('/callback', voiceBotCallbackRouter);
// POST /api/voice/callback/trigger-callback - Trigger VoiceBot callback
// POST /api/voice/callback/send-sms-link - Send SMS with booking link
// GET /api/voice/callback/stats - Get callback statistics

// =====================================================
// ElevenLabs TTS Routes (Voice synthesis)
// =====================================================
router.use('/speak', speakRouter);
// POST /api/voice/speak - Generate voice using ElevenLabs TTS
// GET /api/voice/speak/test - Test voice synthesis

// =====================================================
// Voice Automation Routes
// =====================================================

// Generate voice response using ElevenLabs
router.post('/generate', generateVoiceResponse);

// Trigger escalation by voice command
router.post('/escalate', triggerEscalationByCommand);

// Test voice synthesis
router.get('/test-synthesis', testVoiceSynthesis);

// =====================================================
// Voice Callback System Routes
// =====================================================

// Trigger voice callback using VoiceBot
router.post('/trigger-callback', async (req, res) => {
  try {
    const { phoneNumber, callId } = req.body;

    if (!phoneNumber || !callId) {
      return res.status(400).json({
        success: false,
        error: 'phoneNumber and callId are required'
      });
    }

    const result = await triggerVoiceCallback(phoneNumber, callId);
    res.json(result);
  } catch (error: any) {
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

// Track SMS response and auto-close follow-up loop
router.post('/track-response', async (req, res) => {
  try {
    const { message, phone } = req.body;

    if (!message || !phone) {
      return res.status(400).json({
        success: false,
        error: 'message and phone are required'
      });
    }

    const result = await trackResponse(message, phone);
    res.json(result);
  } catch (error: any) {
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

// Close follow-up by phone number
router.post('/close-followup', async (req, res) => {
  try {
    const { phone } = req.body;

    if (!phone) {
      return res.status(400).json({
        success: false,
        error: 'phone is required'
      });
    }

    const result = await closeOutFollowupByPhone(phone);
    res.json(result);
  } catch (error: any) {
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

// Log follow-up event by phone number
router.post('/log-followup', async (req, res) => {
  try {
    const { phone, method, outcome } = req.body;

    if (!phone || !method || !outcome) {
      return res.status(400).json({
        success: false,
        error: 'phone, method, and outcome are required'
      });
    }

    const result = await logFollowupEventByPhone(phone, method, outcome);
    res.json(result);
  } catch (error: any) {
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

// Retry follow-up logic with multiple attempts
router.post('/retry-followup', async (req, res) => {
  try {
    const { callId, phone, attempts = 2, intervalHrs = 24 } = req.body;

    if (!callId || !phone) {
      return res.status(400).json({
        success: false,
        error: 'callId and phone are required'
      });
    }

    const result = await retryFollowup(callId, phone, attempts, intervalHrs);
    res.json(result);
  } catch (error: any) {
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

// Monitor follow-up status and flag overdue ones
router.get('/status-monitor', async (req, res) => {
  try {
    const result = await statusMonitor();
    res.json(result);
  } catch (error: any) {
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

// Daily summary push to Slack
router.get('/daily-summary', async (req, res) => {
  try {
    const result = await dailySummaryPush();
    res.json(result);
  } catch (error: any) {
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

// =====================================================
// VoiceBot Escalation Routes
// =====================================================

// Handle VoiceBot escalation
router.post('/handle-escalation', async (req, res) => {
  try {
    const escalationData = req.body;

    if (!escalationData.callId || !escalationData.customerName) {
      return res.status(400).json({
        success: false,
        error: 'callId and customerName are required'
      });
    }

    const result = await handleVoiceBotEscalation(escalationData);
    res.json(result);
  } catch (error: any) {
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

// Process VoiceBot webhook for escalations
router.post('/webhook/escalation', async (req, res) => {
  try {
    const webhookData = req.body;
    const result = await processVoiceBotWebhook(webhookData);
    res.json(result);
  } catch (error: any) {
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

// =====================================================
// Voice Generation Routes (ElevenLabs utilities)
// =====================================================

// Generate voice reply and save to file
router.post('/generate-reply', async (req, res) => {
  try {
    const { text, filename } = req.body;

    if (!text) {
      return res.status(400).json({
        success: false,
        error: 'text is required'
      });
    }

    const result = await generateVoiceReply(text, filename);
    res.json(result);
  } catch (error: any) {
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

// Test ElevenLabs connection
router.get('/test-connection', async (req, res) => {
  try {
    const result = await testElevenLabsConnection();
    res.json(result);
  } catch (error: any) {
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

// Get available voices from ElevenLabs
router.get('/voices', async (req, res) => {
  try {
    const voices = await getAvailableVoices();
    res.json({
      success: true,
      voices,
      count: voices.length
    });
  } catch (error: any) {
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

// =====================================================
// Health Check
// =====================================================

router.get('/health', (req, res) => {
  res.json({
    status: 'operational',
    module: 'voice',
    timestamp: new Date().toISOString(),
    capabilities: {
      voiceControl: !!process.env.MAKE_WEBHOOK_URL,
      voicebotCallback: !!(process.env.VOICEBOT_TRIGGER_URL && process.env.VOICEBOT_API_KEY),
      elevenLabsTTS: !!process.env.ELEVENLABS_API_KEY,
      twilioSMS: !!process.env.TWILIO_AUTH_TOKEN,
      slackNotifications: !!process.env.SLACK_WEBHOOK_URL
    },
    endpoints: {
      control: '/api/voice/control',
      callback: '/api/voice/callback',
      speak: '/api/voice/speak',
      generate: '/api/voice/generate',
      escalate: '/api/voice/escalate',
      triggerCallback: '/api/voice/trigger-callback',
      statusMonitor: '/api/voice/status-monitor',
      voices: '/api/voice/voices'
    }
  });
});

export default router;
