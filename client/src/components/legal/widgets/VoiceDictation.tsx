/**
 * LegalFlow - Voice Dictation Component
 * Real-time voice-to-text transcription widget
 *
 * Features:
 * - Real-time transcription with interim results
 * - Visual feedback (waveform animation, pulsing mic icon)
 * - Confidence indicator
 * - Language selection
 * - Auto-punctuation
 * - Copy/clear/insert functionality
 * - Error handling with helpful messages
 * - Keyboard shortcuts
 * - Accessibility support
 */

import React, { useState, useEffect, useCallback, useRef } from 'react';
import {
  Mic,
  MicOff,
  Square,
  Copy,
  Trash2,
  Check,
  AlertCircle,
  Volume2,
  Settings,
  X,
  ChevronDown,
} from 'lucide-react';
import { LegalButton } from '../ui/LegalButton';
import { LegalCard } from '../ui/LegalCard';
import { LegalBadge } from '../ui/LegalBadge';
import { LegalSelect } from '../ui/LegalSelect';
import { useVoiceRecognition } from '@/hooks/legal/useVoiceRecognition';
import { toast } from '../ui/LegalToast';
import { cn } from '@/lib/utils';

// ============================================================================
// TYPES
// ============================================================================

export interface VoiceDictationProps {
  onTranscript?: (transcript: string) => void;
  onInsert?: (text: string) => void;
  placeholder?: string;
  continuous?: boolean;
  autoInsert?: boolean;
  showConfidence?: boolean;
  showSettings?: boolean;
  className?: string;
}

// ============================================================================
// LANGUAGES
// ============================================================================

const LANGUAGES = [
  { code: 'en-US', name: 'English (US)' },
  { code: 'en-GB', name: 'English (UK)' },
  { code: 'es-ES', name: 'Spanish (Spain)' },
  { code: 'es-MX', name: 'Spanish (Mexico)' },
  { code: 'fr-FR', name: 'French' },
  { code: 'de-DE', name: 'German' },
  { code: 'it-IT', name: 'Italian' },
  { code: 'pt-BR', name: 'Portuguese (Brazil)' },
  { code: 'zh-CN', name: 'Chinese (Simplified)' },
  { code: 'ja-JP', name: 'Japanese' },
  { code: 'ko-KR', name: 'Korean' },
  { code: 'ru-RU', name: 'Russian' },
  { code: 'ar-SA', name: 'Arabic' },
  { code: 'hi-IN', name: 'Hindi' },
];

// ============================================================================
// COMPONENT
// ============================================================================

export const VoiceDictation: React.FC<VoiceDictationProps> = ({
  onTranscript,
  onInsert,
  placeholder = 'Click the microphone to start dictating...',
  continuous = false,
  autoInsert = false,
  showConfidence = true,
  showSettings = true,
  className,
}) => {
  const [language, setLanguage] = useState('en-US');
  const [showSettingsPanel, setShowSettingsPanel] = useState(false);
  const [localTranscript, setLocalTranscript] = useState('');
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const {
    isListening,
    isSupported,
    transcript,
    interimTranscript,
    fullTranscript,
    error,
    start,
    stop,
    reset,
    clearTranscript,
    clearError,
    getConfidence,
  } = useVoiceRecognition({
    continuous,
    interimResults: true,
    language,
    autoRestart: continuous,
  });

  // ============================================================================
  // EFFECTS
  // ============================================================================

  // Update local transcript when voice transcript changes
  useEffect(() => {
    if (transcript) {
      setLocalTranscript(prev => prev + transcript);
      if (onTranscript) {
        onTranscript(transcript);
      }
      if (autoInsert && onInsert) {
        onInsert(transcript);
      }
    }
  }, [transcript, onTranscript, onInsert, autoInsert]);

  // Auto-resize textarea
  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
      textareaRef.current.style.height = `${textareaRef.current.scrollHeight}px`;
    }
  }, [localTranscript, interimTranscript]);

  // Keyboard shortcuts
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Ctrl/Cmd + Shift + M to toggle mic
      if ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key === 'M') {
        e.preventDefault();
        if (isListening) {
          handleStop();
        } else {
          handleStart();
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isListening]);

  // ============================================================================
  // HANDLERS
  // ============================================================================

  const handleStart = useCallback(() => {
    if (!isSupported) {
      toast.error('Voice recognition is not supported in your browser');
      return;
    }

    clearError();
    start();
  }, [isSupported, start, clearError]);

  const handleStop = useCallback(() => {
    stop();
  }, [stop]);

  const handleClear = useCallback(() => {
    setLocalTranscript('');
    clearTranscript();
    clearError();
  }, [clearTranscript, clearError]);

  const handleCopy = useCallback(() => {
    const textToCopy = localTranscript + interimTranscript;
    if (!textToCopy) {
      toast.error('No text to copy');
      return;
    }

    navigator.clipboard.writeText(textToCopy);
    toast.success('Copied to clipboard');
  }, [localTranscript, interimTranscript]);

  const handleInsert = useCallback(() => {
    const textToInsert = localTranscript + interimTranscript;
    if (!textToInsert) {
      toast.error('No text to insert');
      return;
    }

    if (onInsert) {
      onInsert(textToInsert);
      toast.success('Text inserted');
      handleClear();
    } else {
      toast.error('Insert callback not provided');
    }
  }, [localTranscript, interimTranscript, onInsert, handleClear]);

  const handleLanguageChange = useCallback((newLanguage: string) => {
    if (isListening) {
      stop();
    }
    setLanguage(newLanguage);
    toast.success(`Language changed to ${LANGUAGES.find(l => l.code === newLanguage)?.name}`);
  }, [isListening, stop]);

  // ============================================================================
  // RENDER HELPERS
  // ============================================================================

  const renderMicButton = () => {
    if (!isSupported) {
      return (
        <LegalButton
          variant="danger"
          size="lg"
          leftIcon={<MicOff className="w-6 h-6" />}
          disabled
        >
          Not Supported
        </LegalButton>
      );
    }

    if (isListening) {
      return (
        <LegalButton
          variant="danger"
          size="lg"
          leftIcon={<Square className="w-5 h-5" />}
          onClick={handleStop}
          className="relative"
        >
          <span className="absolute -top-1 -right-1 w-3 h-3 bg-red-500 rounded-full animate-pulse" />
          Stop
        </LegalButton>
      );
    }

    return (
      <LegalButton
        variant="primary"
        size="lg"
        leftIcon={<Mic className="w-6 h-6" />}
        onClick={handleStart}
      >
        Start Dictation
      </LegalButton>
    );
  };

  const renderConfidenceIndicator = () => {
    if (!showConfidence || !isListening) return null;

    const confidence = getConfidence();
    const confidencePercent = Math.round(confidence * 100);

    let color = 'bg-[var(--lf-danger)]';
    if (confidence >= 0.8) {
      color = 'bg-[var(--lf-success)]';
    } else if (confidence >= 0.6) {
      color = 'bg-[var(--lf-warning)]';
    }

    return (
      <div className="flex items-center gap-2">
        <span className="text-xs text-[var(--lf-text-muted)]">Confidence:</span>
        <div className="w-24 h-2 bg-[var(--lf-surface-raised)] rounded-full overflow-hidden">
          <div
            className={`h-full ${color} transition-all duration-300`}
            style={{ width: `${confidencePercent}%` }}
          />
        </div>
        <span className="text-xs font-medium text-[var(--lf-text-secondary)]">
          {confidencePercent}%
        </span>
      </div>
    );
  };

  const renderWaveform = () => {
    if (!isListening) return null;

    return (
      <div className="flex items-center justify-center gap-1 h-12">
        {[...Array(5)].map((_, i) => (
          <div
            key={i}
            className="w-1 bg-[var(--lf-primary)] rounded-full animate-pulse"
            style={{
              height: `${20 + Math.random() * 30}px`,
              animationDelay: `${i * 0.1}s`,
              animationDuration: '0.8s',
            }}
          />
        ))}
      </div>
    );
  };

  // ============================================================================
  // RENDER
  // ============================================================================

  return (
    <LegalCard padding="md" className={cn('space-y-4', className)}>
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Volume2 className="w-5 h-5 text-[var(--lf-primary)]" />
          <h3 className="font-semibold text-[var(--lf-text-primary)]">Voice Dictation</h3>
          {isListening && (
            <LegalBadge variant="danger" size="sm" className="animate-pulse">
              Recording
            </LegalBadge>
          )}
        </div>

        {showSettings && (
          <LegalButton
            variant="ghost"
            size="sm"
            leftIcon={<Settings className="w-4 h-4" />}
            onClick={() => setShowSettingsPanel(!showSettingsPanel)}
          >
            Settings
          </LegalButton>
        )}
      </div>

      {/* Settings Panel */}
      {showSettingsPanel && (
        <div className="p-4 bg-[var(--lf-surface-raised)] rounded-lg space-y-3">
          <div>
            <label className="block text-xs font-medium text-[var(--lf-text-secondary)] mb-2">
              Language
            </label>
            <LegalSelect
              value={language}
              onChange={(e) => handleLanguageChange(e.target.value)}
            >
              {LANGUAGES.map(lang => (
                <option key={lang.code} value={lang.code}>
                  {lang.name}
                </option>
              ))}
            </LegalSelect>
          </div>

          <div className="text-xs text-[var(--lf-text-muted)]">
            <p><strong>Keyboard Shortcut:</strong> Ctrl/Cmd + Shift + M to toggle recording</p>
          </div>
        </div>
      )}

      {/* Error Display */}
      {error && (
        <div className="flex items-start gap-2 p-3 bg-red-500/10 border border-red-500/30 rounded-lg">
          <AlertCircle className="w-5 h-5 text-[var(--lf-danger)] flex-shrink-0 mt-0.5" />
          <div className="flex-1">
            <p className="text-sm text-[var(--lf-danger)] font-medium">Voice Recognition Error</p>
            <p className="text-xs text-[var(--lf-danger)]/80 mt-1">{error}</p>
          </div>
          <button
            onClick={clearError}
            className="text-[var(--lf-danger)] hover:text-[var(--lf-danger)]/80"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Waveform Animation */}
      {renderWaveform()}

      {/* Transcript Display */}
      <div className="relative">
        <textarea
          ref={textareaRef}
          value={localTranscript + interimTranscript}
          onChange={(e) => setLocalTranscript(e.target.value)}
          placeholder={placeholder}
          className={cn(
            'w-full min-h-[120px] max-h-[300px] p-3 rounded-lg resize-none',
            'bg-[var(--lf-surface-raised)] border border-[var(--lf-border)]',
            'text-[var(--lf-text-primary)] placeholder:text-[var(--lf-text-muted)]',
            'focus:outline-none focus:border-[var(--lf-primary)] focus:ring-1 focus:ring-[var(--lf-primary)]',
            'transition-colors'
          )}
          style={{
            fontFamily: 'var(--lf-font-sans)',
            fontSize: '14px',
            lineHeight: '1.5',
          }}
        />

        {/* Interim Transcript Indicator */}
        {isListening && interimTranscript && (
          <div className="absolute bottom-2 right-2">
            <LegalBadge variant="primary" size="sm" className="animate-pulse">
              Listening...
            </LegalBadge>
          </div>
        )}
      </div>

      {/* Confidence Indicator */}
      {renderConfidenceIndicator()}

      {/* Controls */}
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <div className="flex gap-2">
          {renderMicButton()}
        </div>

        <div className="flex gap-2">
          <LegalButton
            variant="ghost"
            size="sm"
            leftIcon={<Copy className="w-4 h-4" />}
            onClick={handleCopy}
            disabled={!localTranscript && !interimTranscript}
          >
            Copy
          </LegalButton>

          {onInsert && (
            <LegalButton
              variant="secondary"
              size="sm"
              leftIcon={<Check className="w-4 h-4" />}
              onClick={handleInsert}
              disabled={!localTranscript && !interimTranscript}
            >
              Insert
            </LegalButton>
          )}

          <LegalButton
            variant="ghost"
            size="sm"
            leftIcon={<Trash2 className="w-4 h-4" />}
            onClick={handleClear}
            disabled={!localTranscript && !interimTranscript}
          >
            Clear
          </LegalButton>
        </div>
      </div>

      {/* Help Text */}
      {isSupported && !isListening && !error && (
        <div className="text-xs text-[var(--lf-text-muted)] space-y-1">
          <p>💡 <strong>Tips:</strong></p>
          <ul className="list-disc list-inside pl-3 space-y-0.5">
            <li>Speak clearly and at a normal pace</li>
            <li>Say "period" or "comma" for punctuation (in some languages)</li>
            <li>Use "new paragraph" to start a new paragraph</li>
            <li>You can edit the text directly in the box</li>
          </ul>
        </div>
      )}
    </LegalCard>
  );
};

export default VoiceDictation;
