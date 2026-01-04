/**
 * LegalFlow - Voice Recognition Hook
 * Web Speech API integration for voice dictation and commands
 *
 * Features:
 * - Real-time speech-to-text transcription
 * - Continuous and single-utterance modes
 * - Language support (multi-language)
 * - Confidence scoring
 * - Error handling and browser compatibility
 * - Interim and final results
 * - Auto-restart on errors
 * - Pause/resume functionality
 */

import { useState, useEffect, useRef, useCallback } from 'react';

// ============================================================================
// TYPES
// ============================================================================

export interface VoiceRecognitionOptions {
  continuous?: boolean;
  interimResults?: boolean;
  language?: string;
  maxAlternatives?: number;
  autoRestart?: boolean;
}

export interface VoiceRecognitionResult {
  transcript: string;
  isFinal: boolean;
  confidence: number;
  timestamp: number;
}

export interface VoiceRecognitionState {
  isListening: boolean;
  isSupported: boolean;
  transcript: string;
  interimTranscript: string;
  error: string | null;
  results: VoiceRecognitionResult[];
}

// ============================================================================
// BROWSER COMPATIBILITY
// ============================================================================

const getSpeechRecognition = (): typeof SpeechRecognition | null => {
  if (typeof window === 'undefined') return null;

  return (
    window.SpeechRecognition ||
    (window as any).webkitSpeechRecognition ||
    null
  );
};

// ============================================================================
// HOOK
// ============================================================================

export const useVoiceRecognition = (options: VoiceRecognitionOptions = {}) => {
  const {
    continuous = false,
    interimResults = true,
    language = 'en-US',
    maxAlternatives = 1,
    autoRestart = false,
  } = options;

  const [state, setState] = useState<VoiceRecognitionState>({
    isListening: false,
    isSupported: false,
    transcript: '',
    interimTranscript: '',
    error: null,
    results: [],
  });

  const recognitionRef = useRef<SpeechRecognition | null>(null);
  const isManualStopRef = useRef(false);

  // ============================================================================
  // INITIALIZATION
  // ============================================================================

  useEffect(() => {
    const SpeechRecognitionAPI = getSpeechRecognition();

    if (!SpeechRecognitionAPI) {
      setState(prev => ({
        ...prev,
        isSupported: false,
        error: 'Speech recognition is not supported in this browser. Please use Chrome, Edge, or Safari.',
      }));
      return;
    }

    const recognition = new SpeechRecognitionAPI();
    recognition.continuous = continuous;
    recognition.interimResults = interimResults;
    recognition.lang = language;
    recognition.maxAlternatives = maxAlternatives;

    recognitionRef.current = recognition;

    setState(prev => ({ ...prev, isSupported: true }));

    // ============================================================================
    // EVENT HANDLERS
    // ============================================================================

    recognition.onstart = () => {
      console.log('[Voice] Recognition started');
      setState(prev => ({
        ...prev,
        isListening: true,
        error: null,
      }));
    };

    recognition.onend = () => {
      console.log('[Voice] Recognition ended');
      setState(prev => ({ ...prev, isListening: false }));

      // Auto-restart if enabled and not manually stopped
      if (autoRestart && !isManualStopRef.current) {
        console.log('[Voice] Auto-restarting recognition');
        try {
          recognition.start();
        } catch (err) {
          console.error('[Voice] Auto-restart failed:', err);
        }
      }
    };

    recognition.onresult = (event: SpeechRecognitionEvent) => {
      let finalTranscript = '';
      let interimTranscript = '';
      const results: VoiceRecognitionResult[] = [];

      for (let i = event.resultIndex; i < event.results.length; i++) {
        const result = event.results[i];
        const transcript = result[0].transcript;
        const confidence = result[0].confidence;
        const isFinal = result.isFinal;

        results.push({
          transcript,
          isFinal,
          confidence,
          timestamp: Date.now(),
        });

        if (isFinal) {
          finalTranscript += transcript + ' ';
        } else {
          interimTranscript += transcript;
        }
      }

      setState(prev => ({
        ...prev,
        transcript: prev.transcript + finalTranscript,
        interimTranscript,
        results: [...prev.results, ...results],
      }));
    };

    recognition.onerror = (event: SpeechRecognitionErrorEvent) => {
      console.error('[Voice] Recognition error:', event.error);

      let errorMessage = 'Voice recognition error occurred';

      switch (event.error) {
        case 'no-speech':
          errorMessage = 'No speech detected. Please try again.';
          break;
        case 'audio-capture':
          errorMessage = 'Microphone not found or not accessible.';
          break;
        case 'not-allowed':
          errorMessage = 'Microphone access denied. Please allow microphone access.';
          break;
        case 'network':
          errorMessage = 'Network error occurred. Please check your connection.';
          break;
        case 'aborted':
          errorMessage = 'Voice recognition was aborted.';
          break;
        case 'language-not-supported':
          errorMessage = `Language "${language}" is not supported.`;
          break;
        default:
          errorMessage = `Voice recognition error: ${event.error}`;
      }

      setState(prev => ({
        ...prev,
        error: errorMessage,
        isListening: false,
      }));
    };

    recognition.onsoundstart = () => {
      console.log('[Voice] Sound detected');
    };

    recognition.onsoundend = () => {
      console.log('[Voice] Sound ended');
    };

    recognition.onspeechstart = () => {
      console.log('[Voice] Speech detected');
    };

    recognition.onspeechend = () => {
      console.log('[Voice] Speech ended');
    };

    // Cleanup
    return () => {
      if (recognitionRef.current) {
        try {
          recognitionRef.current.stop();
        } catch (err) {
          console.error('[Voice] Cleanup error:', err);
        }
      }
    };
  }, [continuous, interimResults, language, maxAlternatives, autoRestart]);

  // ============================================================================
  // CONTROL FUNCTIONS
  // ============================================================================

  const start = useCallback(() => {
    if (!recognitionRef.current) {
      console.error('[Voice] Recognition not initialized');
      return;
    }

    if (state.isListening) {
      console.warn('[Voice] Already listening');
      return;
    }

    try {
      isManualStopRef.current = false;
      recognitionRef.current.start();
      console.log('[Voice] Starting recognition');
    } catch (err: any) {
      console.error('[Voice] Start error:', err);
      setState(prev => ({
        ...prev,
        error: err.message || 'Failed to start voice recognition',
      }));
    }
  }, [state.isListening]);

  const stop = useCallback(() => {
    if (!recognitionRef.current) {
      console.error('[Voice] Recognition not initialized');
      return;
    }

    if (!state.isListening) {
      console.warn('[Voice] Not currently listening');
      return;
    }

    try {
      isManualStopRef.current = true;
      recognitionRef.current.stop();
      console.log('[Voice] Stopping recognition');
    } catch (err: any) {
      console.error('[Voice] Stop error:', err);
      setState(prev => ({
        ...prev,
        error: err.message || 'Failed to stop voice recognition',
      }));
    }
  }, [state.isListening]);

  const abort = useCallback(() => {
    if (!recognitionRef.current) {
      console.error('[Voice] Recognition not initialized');
      return;
    }

    try {
      isManualStopRef.current = true;
      recognitionRef.current.abort();
      console.log('[Voice] Aborting recognition');
      setState(prev => ({
        ...prev,
        isListening: false,
        interimTranscript: '',
      }));
    } catch (err: any) {
      console.error('[Voice] Abort error:', err);
    }
  }, []);

  const reset = useCallback(() => {
    setState(prev => ({
      ...prev,
      transcript: '',
      interimTranscript: '',
      error: null,
      results: [],
    }));
  }, []);

  const clearTranscript = useCallback(() => {
    setState(prev => ({
      ...prev,
      transcript: '',
      interimTranscript: '',
    }));
  }, []);

  const clearError = useCallback(() => {
    setState(prev => ({ ...prev, error: null }));
  }, []);

  // ============================================================================
  // UTILITY FUNCTIONS
  // ============================================================================

  const getFullTranscript = useCallback(() => {
    return state.transcript + state.interimTranscript;
  }, [state.transcript, state.interimTranscript]);

  const getConfidence = useCallback(() => {
    if (state.results.length === 0) return 0;
    const finalResults = state.results.filter(r => r.isFinal);
    if (finalResults.length === 0) return 0;
    const avgConfidence = finalResults.reduce((sum, r) => sum + r.confidence, 0) / finalResults.length;
    return avgConfidence;
  }, [state.results]);

  const hasHighConfidence = useCallback((threshold: number = 0.8) => {
    return getConfidence() >= threshold;
  }, [getConfidence]);

  // ============================================================================
  // RETURN
  // ============================================================================

  return {
    // State
    isListening: state.isListening,
    isSupported: state.isSupported,
    transcript: state.transcript,
    interimTranscript: state.interimTranscript,
    fullTranscript: getFullTranscript(),
    error: state.error,
    results: state.results,

    // Control
    start,
    stop,
    abort,
    reset,
    clearTranscript,
    clearError,

    // Utilities
    getConfidence,
    hasHighConfidence,
  };
};

// ============================================================================
// HELPER HOOK FOR SIMPLE USE CASES
// ============================================================================

export const useSimpleVoiceRecognition = () => {
  return useVoiceRecognition({
    continuous: false,
    interimResults: true,
    language: 'en-US',
    autoRestart: false,
  });
};

// ============================================================================
// HELPER HOOK FOR CONTINUOUS DICTATION
// ============================================================================

export const useContinuousVoiceRecognition = () => {
  return useVoiceRecognition({
    continuous: true,
    interimResults: true,
    language: 'en-US',
    autoRestart: true,
  });
};

export default useVoiceRecognition;
