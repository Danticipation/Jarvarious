/**
 * LegalFlow - New Matter Form
 * Form with complete validation using React Hook Form + Zod
 */

import React, { useState, useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { AlertCircle, Loader2 } from 'lucide-react';
import { matterSchema, type MatterFormData } from '@/lib/legalValidation';
import { LegalInput } from '@/components/legal/ui/LegalInput';
import { LegalSelect } from '@/components/legal/ui/LegalSelect';
import { LegalButton } from '@/components/legal/ui/LegalButton';
import { useLegalSettings } from '@/contexts/LegalSettingsContext';
import { useToastActions } from '@/components/legal/ui/LegalToast';
import { legalApi } from '@/services/legalApi';

// ============================================================================
// TYPES
// ============================================================================

interface NewMatterFormProps {
  onSuccess?: (matterId: string) => void;
  onCancel?: () => void;
  preSelectedClientId?: string;
}

// ============================================================================
// COMPONENT
// ============================================================================

export const NewMatterForm: React.FC<NewMatterFormProps> = ({
  onSuccess,
  onCancel,
  preSelectedClientId,
}) => {
  const { dataMode } = useLegalSettings();
  const { success: showSuccess, error: showError } = useToastActions();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [clients, setClients] = useState<Array<{ value: string; label: string }>>([]);
  const [loadingClients, setLoadingClients] = useState(true);

  const {
    register,
    handleSubmit,
    watch,
    formState: { errors },
    reset,
  } = useForm<MatterFormData>({
    resolver: zodResolver(matterSchema),
    defaultValues: {
      clientId: preSelectedClientId || '',
      billingType: 'hourly',
      practiceArea: 'litigation',
    },
  });

  const billingType = watch('billingType');

  // Load clients for dropdown
  useEffect(() => {
    const loadClients = async () => {
      setLoadingClients(true);

      const response = await legalApi.getClients(dataMode);

      if (response.success && response.data) {
        const clientOptions = response.data.map((client) => ({
          value: client.clientId,
          label: client.fullName,
        }));
        setClients(clientOptions);
      }

      setLoadingClients(false);
    };

    loadClients();
  }, [dataMode]);

  const onSubmit = async (data: MatterFormData) => {
    setIsSubmitting(true);

    try {
      // In mock mode, simulate API call
      if (dataMode === 'mock') {
        await new Promise((resolve) => setTimeout(resolve, 1000));
        const mockMatterId = `m${Date.now()}`;
        showSuccess('Matter Created', 'New matter has been successfully created');
        reset();
        onSuccess?.(mockMatterId);
      } else {
        // TODO: Implement live API call
        console.log('Create matter:', data);
        showSuccess('Matter Created', 'New matter has been successfully created');
        reset();
        onSuccess?.('new-matter-id');
      }
    } catch (error: any) {
      showError('Error', error.message || 'Failed to create matter');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
      {/* Client Selection */}
      <div>
        <label className="block text-sm font-medium text-legal-text-primary mb-2">
          Client <span className="text-red-500">*</span>
        </label>
        {loadingClients ? (
          <div className="flex items-center gap-2 text-legal-text-muted">
            <Loader2 className="w-4 h-4 animate-spin" />
            Loading clients...
          </div>
        ) : (
          <LegalSelect
            {...register('clientId')}
            options={[
              { value: '', label: 'Select a client...' },
              ...clients,
            ]}
            error={errors.clientId?.message}
          />
        )}
      </div>

      {/* Matter Title */}
      <div>
        <label className="block text-sm font-medium text-legal-text-primary mb-2">
          Matter Title <span className="text-red-500">*</span>
        </label>
        <LegalInput
          {...register('title')}
          placeholder="e.g., Smith v. Jones - Personal Injury"
          error={errors.title?.message}
        />
        <p className="text-xs text-legal-text-muted mt-1">
          Descriptive title for the matter (3-200 characters)
        </p>
      </div>

      {/* Description */}
      <div>
        <label className="block text-sm font-medium text-legal-text-primary mb-2">
          Description <span className="text-red-500">*</span>
        </label>
        <textarea
          {...register('description')}
          rows={4}
          className={`w-full px-4 py-2 rounded-lg border ${
            errors.description
              ? 'border-red-500 focus:border-red-500'
              : 'border-legal-border focus:border-legal-primary'
          } bg-legal-surface text-legal-text-primary placeholder-legal-text-muted focus:outline-none focus:ring-2 focus:ring-legal-primary/20 transition-colors`}
          placeholder="Brief description of the matter and key details..."
        />
        {errors.description && (
          <div className="flex items-center gap-1 mt-1 text-sm text-red-500">
            <AlertCircle className="w-4 h-4" />
            {errors.description.message}
          </div>
        )}
        <p className="text-xs text-legal-text-muted mt-1">
          Detailed description (10-2000 characters)
        </p>
      </div>

      {/* Practice Area */}
      <div>
        <label className="block text-sm font-medium text-legal-text-primary mb-2">
          Practice Area <span className="text-red-500">*</span>
        </label>
        <LegalSelect
          {...register('practiceArea')}
          options={[
            { value: 'litigation', label: 'Litigation' },
            { value: 'corporate', label: 'Corporate' },
            { value: 'real-estate', label: 'Real Estate' },
            { value: 'family-law', label: 'Family Law' },
            { value: 'criminal', label: 'Criminal' },
            { value: 'estate-planning', label: 'Estate Planning' },
          ]}
          error={errors.practiceArea?.message}
        />
      </div>

      {/* Attorneys */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <label className="block text-sm font-medium text-legal-text-primary mb-2">
            Responsible Attorney <span className="text-red-500">*</span>
          </label>
          <LegalInput
            {...register('responsibleAttorney')}
            placeholder="Attorney name"
            error={errors.responsibleAttorney?.message}
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-legal-text-primary mb-2">
            Originating Attorney <span className="text-red-500">*</span>
          </label>
          <LegalInput
            {...register('originatingAttorney')}
            placeholder="Attorney name"
            error={errors.originatingAttorney?.message}
          />
        </div>
      </div>

      {/* Billing Configuration */}
      <div className="border border-legal-border rounded-lg p-4 space-y-4">
        <h3 className="text-lg font-semibold text-legal-text-primary">
          Billing Configuration
        </h3>

        <div>
          <label className="block text-sm font-medium text-legal-text-primary mb-2">
            Billing Type <span className="text-red-500">*</span>
          </label>
          <LegalSelect
            {...register('billingType')}
            options={[
              { value: 'hourly', label: 'Hourly Rate' },
              { value: 'flat-fee', label: 'Flat Fee' },
              { value: 'contingency', label: 'Contingency' },
            ]}
            error={errors.billingType?.message}
          />
        </div>

        {/* Conditional Billing Fields */}
        {billingType === 'hourly' && (
          <div>
            <label className="block text-sm font-medium text-legal-text-primary mb-2">
              Hourly Rate <span className="text-red-500">*</span>
            </label>
            <LegalInput
              {...register('billingRate', { valueAsNumber: true })}
              type="number"
              step="0.01"
              placeholder="350.00"
              leftIcon={<span className="text-legal-text-muted">$</span>}
              error={errors.billingRate?.message}
            />
          </div>
        )}

        {billingType === 'flat-fee' && (
          <div>
            <label className="block text-sm font-medium text-legal-text-primary mb-2">
              Flat Fee Amount <span className="text-red-500">*</span>
            </label>
            <LegalInput
              {...register('flatFeeAmount', { valueAsNumber: true })}
              type="number"
              step="0.01"
              placeholder="5000.00"
              leftIcon={<span className="text-legal-text-muted">$</span>}
              error={errors.flatFeeAmount?.message}
            />
          </div>
        )}

        {billingType === 'contingency' && (
          <div>
            <label className="block text-sm font-medium text-legal-text-primary mb-2">
              Contingency Percentage <span className="text-red-500">*</span>
            </label>
            <LegalInput
              {...register('contingencyPercentage', { valueAsNumber: true })}
              type="number"
              step="1"
              min="1"
              max="100"
              placeholder="33"
              rightIcon={<span className="text-legal-text-muted">%</span>}
              error={errors.contingencyPercentage?.message}
            />
          </div>
        )}
      </div>

      {/* Court Information (Optional) */}
      <div className="border border-legal-border rounded-lg p-4 space-y-4">
        <h3 className="text-lg font-semibold text-legal-text-primary">
          Court Information <span className="text-sm font-normal text-legal-text-muted">(Optional)</span>
        </h3>

        <div>
          <label className="block text-sm font-medium text-legal-text-primary mb-2">
            Court Name
          </label>
          <LegalInput
            {...register('courtInfo.courtName')}
            placeholder="e.g., Superior Court of California"
          />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-legal-text-primary mb-2">
              Case Number
            </label>
            <LegalInput
              {...register('courtInfo.caseNumber')}
              placeholder="e.g., BC-2024-123456"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-legal-text-primary mb-2">
              Judge
            </label>
            <LegalInput
              {...register('courtInfo.judge')}
              placeholder="e.g., Hon. John Doe"
            />
          </div>
        </div>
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
          {isSubmitting ? 'Creating Matter...' : 'Create Matter'}
        </LegalButton>
      </div>
    </form>
  );
};
