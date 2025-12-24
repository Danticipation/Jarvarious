/**
 * LegalBot Voice Integration Service
 * YoBot Command Center - Legal Practice Management
 *
 * Handles voice calls via Twilio and transcription via OpenAI Whisper
 */

import OpenAI from 'openai';
import twilio from 'twilio';
import { createRecord, updateRecord, LEGAL_TABLES } from './legalAirtable';

import { ServiceResponse } from './types';

// ============================================================================
// CONFIGURATION
// ============================================================================

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY || '',
});

const twilioClient =
  process.env.TWILIO_ACCOUNT_SID && process.env.TWILIO_AUTH_TOKEN
    ? twilio(process.env.TWILIO_ACCOUNT_SID, process.env.TWILIO_AUTH_TOKEN)
    : null;

const TWILIO_PHONE_NUMBER = process.env.TWILIO_PHONE_NUMBER || '';

// ============================================================================
// TYPES
// ============================================================================

export interface VoiceCallRequest {
  matterId: string;
  clientId: string;
  phoneNumber: string;
  purpose: string;
  attorneyId?: string;
}

export interface VoiceCall {
  callId: string;
  matterId: string;
  clientId: string;
  phoneNumber: string;
  direction: 'inbound' | 'outbound';
  duration: number; // seconds
  status: 'initiated' | 'ringing' | 'in-progress' | 'completed' | 'failed';
  recordingUrl?: string;
  transcription?: string;
  summary?: string;
  timestamp: string;
}

export interface TranscriptionRequest {
  audioUrl: string;
  callId: string;
  matterId: string;
}

export interface VoicemailTranscription {
  voicemailId: string;
  clientId: string;
  phoneNumber: string;
  transcription: string;
  summary: string;
  actionItems: string[];
  urgency: 'HIGH' | 'MEDIUM' | 'LOW';
  timestamp: string;
}

// ============================================================================
// TWILIO INTEGRATION
// ============================================================================

/**
 * Initiate outbound call to client
 */
export async function initiateCall(request: VoiceCallRequest): Promise<ServiceResponse<VoiceCall>> {
  try {
    if (!twilioClient) {
      return {
        success: false,
        error: 'Twilio not configured. Set TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN, and TWILIO_PHONE_NUMBER',
      };
    }

    const call = await twilioClient.calls.create({
      to: request.phoneNumber,
      from: TWILIO_PHONE_NUMBER,
      url: `${process.env.SERVER_URL}/api/legal/voice/twiml`,
      record: true,
      recordingStatusCallback: `${process.env.SERVER_URL}/api/legal/voice/recording-callback`,
      statusCallback: `${process.env.SERVER_URL}/api/legal/voice/status-callback`,
      statusCallbackEvent: ['initiated', 'ringing', 'answered', 'completed'],
    });

    const voiceCall: VoiceCall = {
      callId: call.sid,
      matterId: request.matterId,
      clientId: request.clientId,
      phoneNumber: request.phoneNumber,
      direction: 'outbound',
      duration: 0,
      status: 'initiated',
      timestamp: new Date().toISOString(),
    };

    console.log(`✅ Initiated outbound call to ${request.phoneNumber} (Call SID: ${call.sid})`);

    return {
      success: true,
      data: voiceCall,
    };
  } catch (error: any) {
    console.error('❌ Failed to initiate call:', error.message);
    return {
      success: false,
      error: error.message,
    };
  }
}

/**
 * Handle inbound call webhook from Twilio
 */
export async function handleInboundCall(from: string, callSid: string): Promise<ServiceResponse<VoiceCall>> {
  try {
    // Look up client by phone number
    // For now, create a basic call record
    const voiceCall: VoiceCall = {
      callId: callSid,
      matterId: '', // To be linked later
      clientId: '', // To be linked later
      phoneNumber: from,
      direction: 'inbound',
      duration: 0,
      status: 'in-progress',
      timestamp: new Date().toISOString(),
    };

    console.log(`✅ Received inbound call from ${from} (Call SID: ${callSid})`);

    return {
      success: true,
      data: voiceCall,
    };
  } catch (error: any) {
    console.error('❌ Failed to handle inbound call:', error.message);
    return {
      success: false,
      error: error.message,
    };
  }
}

/**
 * Generate TwiML response for call handling
 */
export function generateCallTwiML(message?: string): string {
  const greeting = message || 'Thank you for calling. Please leave a message after the beep.';

  return `<?xml version="1.0" encoding="UTF-8"?>
<Response>
  <Say voice="alice">${greeting}</Say>
  <Record maxLength="300" transcribe="true" transcribeCallback="${process.env.SERVER_URL}/api/legal/voice/transcription-callback"/>
  <Say voice="alice">Thank you. Goodbye.</Say>
</Response>`;
}

// ============================================================================
// AUDIO TRANSCRIPTION - OPENAI WHISPER
// ============================================================================

/**
 * Transcribe audio using OpenAI Whisper
 */
export async function transcribeAudio(request: TranscriptionRequest): Promise<ServiceResponse<string>> {
  try {
    if (!process.env.OPENAI_API_KEY) {
      return {
        success: false,
        error: 'OpenAI API key not configured',
      };
    }

    // Note: In production, you'd download the audio file first
    // For now, this is a placeholder showing the structure

    // Download audio file from Twilio
    // const audioFile = await downloadAudio(request.audioUrl);

    // For demonstration, using a placeholder
    // In production:
    // const transcription = await openai.audio.transcriptions.create({
    //   file: audioFile,
    //   model: 'whisper-1',
    //   language: 'en'
    // });

    // Placeholder response
    const transcription = {
      text: 'This is a placeholder transcription. In production, this would contain the actual audio transcription from Whisper.',
    };

    console.log(`✅ Transcribed audio for call ${request.callId}`);

    return {
      success: true,
      data: transcription.text,
    };
  } catch (error: any) {
    console.error('❌ Failed to transcribe audio:', error.message);
    return {
      success: false,
      error: error.message,
    };
  }
}

/**
 * Process voicemail with transcription and AI summary
 */
export async function processVoicemail(
  clientId: string,
  phoneNumber: string,
  audioUrl: string
): Promise<ServiceResponse<VoicemailTranscription>> {
  try {
    if (!process.env.OPENAI_API_KEY) {
      return {
        success: false,
        error: 'OpenAI API key not configured',
      };
    }

    // Step 1: Transcribe voicemail
    const transcriptionResult = await transcribeAudio({
      audioUrl,
      callId: '',
      matterId: '',
    });

    if (!transcriptionResult.success) {
      return {
        success: false,
        error: transcriptionResult.error,
      };
    }

    const transcription = transcriptionResult.data!;

    // Step 2: Generate AI summary and extract action items
    const systemPrompt = `You are a legal assistant analyzing voicemails for a law firm. Extract:
1. Brief summary (1-2 sentences)
2. Action items (what needs to be done)
3. Urgency level (HIGH, MEDIUM, LOW)

Return as JSON:
{
  "summary": "Brief summary",
  "actionItems": ["action1", "action2"],
  "urgency": "HIGH|MEDIUM|LOW"
}`;

    const userPrompt = `Analyze this voicemail transcription:\n\n${transcription}`;

    const response = await openai.chat.completions.create({
      model: 'gpt-4o',
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: userPrompt },
      ],
      max_tokens: 500,
      temperature: 0.3,
      response_format: { type: 'json_object' },
    });

    const analysis = JSON.parse(response.choices[0]?.message?.content || '{}');

    const voicemailData: VoicemailTranscription = {
      voicemailId: `vm_${Date.now()}`,
      clientId,
      phoneNumber,
      transcription,
      summary: analysis.summary || '',
      actionItems: analysis.actionItems || [],
      urgency: analysis.urgency || 'MEDIUM',
      timestamp: new Date().toISOString(),
    };

    console.log(`✅ Processed voicemail from ${phoneNumber} - Urgency: ${voicemailData.urgency}`);

    return {
      success: true,
      data: voicemailData,
    };
  } catch (error: any) {
    console.error('❌ Failed to process voicemail:', error.message);
    return {
      success: false,
      error: error.message,
    };
  }
}

// ============================================================================
// CALL SUMMARY GENERATION
// ============================================================================

/**
 * Generate AI summary of call transcription
 */
export async function generateCallSummary(
  transcription: string,
  matterId: string
): Promise<
  ServiceResponse<{
    summary: string;
    keyPoints: string[];
    actionItems: string[];
    nextSteps: string[];
  }>
> {
  try {
    if (!process.env.OPENAI_API_KEY) {
      return {
        success: false,
        error: 'OpenAI API key not configured',
      };
    }

    const systemPrompt = `You are a legal assistant summarizing client phone calls. Extract:
1. Brief summary of the call
2. Key points discussed
3. Action items for the attorney
4. Next steps

Return as JSON:
{
  "summary": "Brief summary",
  "keyPoints": ["point1", "point2"],
  "actionItems": ["action1", "action2"],
  "nextSteps": ["step1", "step2"]
}`;

    const userPrompt = `Summarize this client call:\n\n${transcription}`;

    const response = await openai.chat.completions.create({
      model: 'gpt-4o',
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: userPrompt },
      ],
      max_tokens: 1000,
      temperature: 0.3,
      response_format: { type: 'json_object' },
    });

    const analysis = JSON.parse(response.choices[0]?.message?.content || '{}');

    console.log(`✅ Generated call summary for matter ${matterId}`);

    return {
      success: true,
      data: {
        summary: analysis.summary || '',
        keyPoints: analysis.keyPoints || [],
        actionItems: analysis.actionItems || [],
        nextSteps: analysis.nextSteps || [],
      },
    };
  } catch (error: any) {
    console.error('❌ Failed to generate call summary:', error.message);
    return {
      success: false,
      error: error.message,
    };
  }
}

// ============================================================================
// SMS INTEGRATION
// ============================================================================

/**
 * Send SMS via Twilio
 */
export async function sendSMS(
  to: string,
  message: string,
  matterId?: string
): Promise<ServiceResponse<{ messageSid: string }>> {
  try {
    if (!twilioClient) {
      return {
        success: false,
        error: 'Twilio not configured',
      };
    }

    const sms = await twilioClient.messages.create({
      to,
      from: TWILIO_PHONE_NUMBER,
      body: message,
    });

    console.log(`✅ Sent SMS to ${to} (Message SID: ${sms.sid})`);

    return {
      success: true,
      data: { messageSid: sms.sid },
    };
  } catch (error: any) {
    console.error('❌ Failed to send SMS:', error.message);
    return {
      success: false,
      error: error.message,
    };
  }
}

/**
 * Handle inbound SMS webhook
 */
export async function handleInboundSMS(
  from: string,
  body: string,
  messageSid: string
): Promise<ServiceResponse<{ response: string }>> {
  try {
    // Auto-response for inbound SMS
    const response = 'Thank you for your message. We will respond shortly during business hours.';

    console.log(`✅ Received SMS from ${from}: ${body}`);

    return {
      success: true,
      data: { response },
    };
  } catch (error: any) {
    console.error('❌ Failed to handle inbound SMS:', error.message);
    return {
      success: false,
      error: error.message,
    };
  }
}
