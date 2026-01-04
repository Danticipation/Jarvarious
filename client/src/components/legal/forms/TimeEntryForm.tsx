/**
 * LegalFlow - Time Entry Form
 * Form with complete validation using React Hook Form + Zod
 */

import React, { useState, useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { AlertCircle, Loader2, Clock, Mic } from 'lucide-react';
import { timeEntrySchema, type TimeEntryFormData } from '@/lib/legalValidation';
import { LegalInput } from '@/components/legal/ui/LegalInput';
import { LegalSelect } from '@/components/legal/ui/LegalSelect';
import { LegalButton } from '@/components/legal/ui/LegalButton';
import { LegalModal } from '@/components/legal/ui/LegalModal';
import { VoiceDictation } from '@/components/legal/widgets/VoiceDictation';
import { useLegalSettings } from '@/contexts/LegalSettingsContext';
import { useToastActions } from '@/components/legal/ui/LegalToast';
import { legalApi } from '@/services/legalApi';
import { formatCurrency } from '@/lib/legalTheme';

// ============================================================================
// TYPES
// ============================================================================

interface TimeEntryFormProps {
  onSuccess?: (entryId: string) => void;
  onCancel?: () => void;
  preSelectedMatterId?: string;
}

// ============================================================================
// COMPONENT
// ============================================================================

export const TimeEntryForm: React.FC<TimeEntryFormProps> = ({
  onSuccess,
  onCancel,
  preSelectedMatterId,
}) => {
  const { dataMode } = useLegalSettings();
  const { success: showSuccess, error: showError } = useToastActions();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [matters, setMatters] = useState<Array<{ value: string; label: string }>>([]);
  const [loadingMatters, setLoadingMatters] = useState(true);
  const [showVoiceModal, setShowVoiceModal] = useState(false);

  const today = new Date().toISOString().split('T')[0];

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    formState: { errors },
    reset,
  } = useForm<TimeEntryFormData>({
    resolver: zodResolver(timeEntrySchema),
    defaultValues: {
      matterId: preSelectedMatterId || '',
      date: today,
      isBillable: true,
      hours: 0,
      billableRate: 350,
    },
  });

  const hours = watch('hours');
  const billableRate = watch('billableRate');
  const isBillable = watch('isBillable');

  // Calculate total
  const total = isBillable && billableRate ? hours * billableRate : 0;

  // Load matters for dropdown
  useEffect(() => {
    const loadMatters = async () => {
      setLoadingMatters(true);

      const response = await legalApi.getMatters(dataMode, {
        status: 'active',
      });

      if (response.success && response.data) {
        const matterOptions = response.data.map((matter) => ({
          value: matter.matterId,
          label: `${matter.matterNumber} - ${matter.title}`,
        }));
        setMatters(matterOptions);
      }

      setLoadingMatters(false);
    };

    loadMatters();
  }, [dataMode]);

  const onSubmit = async (data: TimeEntryFormData) => {
    setIsSubmitting(true);

    try {
      const response = await legalApi.createTimeEntry(dataMode, data);

      if (response.success && response.data) {
        showSuccess(
          'Time Entry Logged',
          `${data.hours} hours logged successfully`
        );
        reset({ ...data, description: '', hours: 0 });
        onSuccess?.(response.data.timeEntryId);
      } else {
        showError('Error', response.error || 'Failed to log time entry');
      }
    } catch (error: any) {
      showError('Error', error.message || 'Failed to log time entry');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
      {/* Matter Selection */}
      <div>
        <label className="block text-sm font-medium text-legal-text-primary mb-2">
          Matter <span className="text-red-500">*</span>
        </label>
        {loadingMatters ? (
          <div className="flex items-center gap-2 text-legal-text-muted">
            <Loader2 className="w-4 h-4 animate-spin" />
            Loading matters...
          </div>
        ) : (
          <LegalSelect
            {...register('matterId')}
            options={[
              { value: '', label: 'Select a matter...' },
              ...matters,
            ]}
            error={errors.matterId?.message}
          />
        )}
      </div>

      {/* Date and Attorney */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <label className="block text-sm font-medium text-legal-text-primary mb-2">
            Date <span className="text-red-500">*</span>
          </label>
          <LegalInput
            {...register('date')}
            type="date"
            max={today}
            error={errors.date?.message}
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-legal-text-primary mb-2">
            Attorney <span className="text-red-500">*</span>
          </label>
          <LegalInput
            {...register('attorney')}
            placeholder="Attorney name"
            error={errors.attorney?.message}
          />
        </div>
      </div>

      {/* Hours and Rate */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <label className="block text-sm font-medium text-legal-text-primary mb-2">
            Hours <span className="text-red-500">*</span>
          </label>
          <LegalInput
            {...register('hours', { valueAsNumber: true })}
            type="number"
            step="0.1"
            min="0.1"
            max="24"
            placeholder="1.5"
            rightIcon={<Clock className="w-4 h-4 text-legal-text-muted" />}
            error={errors.hours?.message}
          />
          <p className="text-xs text-legal-text-muted mt-1">
            Minimum 0.1 hours (6 minutes)
          </p>
        </div>

        <div>
          <label className="block text-sm font-medium text-legal-text-primary mb-2">
            Billable Rate
          </label>
          <LegalInput
            {...register('billableRate', { valueAsNumber: true })}
            type="number"
            step="0.01"
            min="0"
            placeholder="350.00"
            leftIcon={<span className="text-legal-text-muted">$</span>}
            error={errors.billableRate?.message}
            disabled={!isBillable}
          />
        </div>
      </div>

      {/* Billable Toggle */}
      <div className="flex items-center gap-3">
        <input
          {...register('isBillable')}
          type="checkbox"
          id="isBillable"
          className="w-4 h-4 rounded border-legal-border text-legal-primary focus:ring-2 focus:ring-legal-primary/20"
        />
        <label htmlFor="isBillable" className="text-sm font-medium text-legal-text-primary cursor-pointer">
          Billable Time
        </label>
      </div>

      {/* Total Display */}
      {isBillable && total > 0 && (
        <div className="p-4 bg-legal-gold/10 border border-legal-gold/30 rounded-lg">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-legal-text-primary">
              Total Billable Amount:
            </span>
            <span className="text-2xl font-bold text-legal-gold">
              {formatCurrency(total)}
            </span>
          </div>
          <p className="text-xs text-legal-text-muted mt-1">
            {hours} hours × {formatCurrency(billableRate || 0)}/hr
          </p>
        </div>
      )}

      {/* Activity Type */}
      <div>
        <label className="block text-sm font-medium text-legal-text-primary mb-2">
          Activity Type
        </label>
        <LegalSelect
          {...register('activityType')}
          options={[
            { value: '', label: 'Select activity type...' },
            { value: 'research', label: 'Legal Research' },
            { value: 'drafting', label: 'Document Drafting' },
            { value: 'client-communication', label: 'Client Communication' },
            { value: 'court-appearance', label: 'Court Appearance' },
            { value: 'discovery', label: 'Discovery' },
            { value: 'negotiation', label: 'Negotiation' },
            { value: 'administrative', label: 'Administrative' },
            { value: 'other', label: 'Other' },
          ]}
        />
      </div>

      {/* Description */}
      <div>
        <div className="flex items-center justify-between mb-2">
          <label className="block text-sm font-medium text-legal-text-primary">
            Description <span className="text-red-500">*</span>
          </label>
          <LegalButton
            type="button"
            variant="ghost"
            size="sm"
            leftIcon={<Mic className="w-4 h-4" />}
            onClick={() => setShowVoiceModal(true)}
          >
            Voice Dictation
          </LegalButton>
        </div>
        <textarea
          {...register('description')}
          rows={4}
          className={`w-full px-4 py-2 rounded-lg border ${
            errors.description
              ? 'border-red-500 focus:border-red-500'
              : 'border-legal-border focus:border-legal-primary'
          } bg-legal-surface text-legal-text-primary placeholder-legal-text-muted focus:outline-none focus:ring-2 focus:ring-legal-primary/20 transition-colors`}
          placeholder="Describe the work performed in detail... (or use voice dictation)"
        />
        {errors.description && (
          <div className="flex items-center gap-1 mt-1 text-sm text-red-500">
            <AlertCircle className="w-4 h-4" />
            {errors.description.message}
          </div>
        )}
        <p className="text-xs text-legal-text-muted mt-1">
          Detailed description of work (10-500 characters) • Use voice dictation for hands-free entry
        </p>
      </div>

      {/* Form Actions */}
      <div className="flex justify-end gap-3 pt-4 border-t border-legal-border">
        {onCancel && (
          <LegalButton
            type="button"
            variant="ghost"
            onClick={onCancel}
            disabled={isSubmitting}
          >
            Cancel
          </LegalButton>
        )}

        <LegalButton
          type="submit"
          variant="primary"
          disabled={isSubmitting}
          leftIcon={isSubmitting ? <Loader2 className="w-4 h-4 animate-spin" /> : undefined}
        >
          {isSubmitting ? 'Logging Time...' : 'Log Time Entry'}
        </LegalButton>
      </div>

      {/* Voice Dictation Modal */}
      <LegalModal
        isOpen={showVoiceModal}
        onClose={() => setShowVoiceModal(false)}
        title="Voice Dictation - Time Entry Description"
        size="lg"
      >
        <VoiceDictation
          placeholder="Describe the work performed... Speak clearly and naturally."
          continuous={true}
          onInsert={(text) => {
            const currentDescription = watch('description') || '';
            const newDescription = currentDescription
              ? `${currentDescription} ${text}`.trim()
              : text;
            setValue('description', newDescription, { shouldValidate: true });
            setShowVoiceModal(false);
          }}
          showConfidence={true}
          showSettings={true}
        />
      </LegalModal>
    </form>
  );
};
