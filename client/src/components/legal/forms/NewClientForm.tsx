/**
 * LegalFlow - New Client Form
 * Form with complete validation using React Hook Form + Zod
 */

import React, { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { AlertCircle, Loader2, Building2, User } from 'lucide-react';
import { clientSchema, type ClientFormData, formatPhoneNumber } from '@/lib/legalValidation';
import { LegalInput } from '@/components/legal/ui/LegalInput';
import { LegalButton } from '@/components/legal/ui/LegalButton';
import { useLegalSettings } from '@/contexts/LegalSettingsContext';
import { useToastActions } from '@/components/legal/ui/LegalToast';

// ============================================================================
// TYPES
// ============================================================================

interface NewClientFormProps {
  onSuccess?: (clientId: string) => void;
  onCancel?: () => void;
}

// ============================================================================
// COMPONENT
// ============================================================================

export const NewClientForm: React.FC<NewClientFormProps> = ({
  onSuccess,
  onCancel,
}) => {
  const { dataMode } = useLegalSettings();
  const { success: showSuccess, error: showError } = useToastActions();
  const [isSubmitting, setIsSubmitting] = useState(false);

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    formState: { errors },
    reset,
  } = useForm<ClientFormData>({
    resolver: zodResolver(clientSchema),
    defaultValues: {
      isCompany: false,
    },
  });

  const isCompany = watch('isCompany');
  const phoneValue = watch('phone');

  // Format phone number on change
  const handlePhoneChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const formatted = formatPhoneNumber(e.target.value);
    setValue('phone', formatted);
  };

  const onSubmit = async (data: ClientFormData) => {
    setIsSubmitting(true);

    try {
      // In mock mode, simulate API call
      if (dataMode === 'mock') {
        await new Promise((resolve) => setTimeout(resolve, 1000));
        const mockClientId = `c${Date.now()}`;
        showSuccess('Client Created', 'New client has been successfully added');
        reset();
        onSuccess?.(mockClientId);
      } else {
        // TODO: Implement live API call
        console.log('Create client:', data);
        showSuccess('Client Created', 'New client has been successfully added');
        reset();
        onSuccess?.('new-client-id');
      }
    } catch (error: any) {
      showError('Error', error.message || 'Failed to create client');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
      {/* Client Type Toggle */}
      <div>
        <label className="block text-sm font-medium text-legal-text-primary mb-3">
          Client Type <span className="text-red-500">*</span>
        </label>
        <div className="flex gap-3">
          <button
            type="button"
            onClick={() => setValue('isCompany', false)}
            className={`flex-1 flex items-center justify-center gap-2 px-4 py-3 rounded-lg border-2 transition-colors ${
              !isCompany
                ? 'border-legal-primary bg-legal-primary/10 text-legal-primary'
                : 'border-legal-border text-legal-text-secondary hover:border-legal-primary/50'
            }`}
          >
            <User className="w-5 h-5" />
            <span className="font-medium">Individual</span>
          </button>

          <button
            type="button"
            onClick={() => setValue('isCompany', true)}
            className={`flex-1 flex items-center justify-center gap-2 px-4 py-3 rounded-lg border-2 transition-colors ${
              isCompany
                ? 'border-legal-primary bg-legal-primary/10 text-legal-primary'
                : 'border-legal-border text-legal-text-secondary hover:border-legal-primary/50'
            }`}
          >
            <Building2 className="w-5 h-5" />
            <span className="font-medium">Company</span>
          </button>
        </div>
      </div>

      {/* Individual Fields */}
      {!isCompany && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-legal-text-primary mb-2">
              First Name <span className="text-red-500">*</span>
            </label>
            <LegalInput
              {...register('firstName')}
              placeholder="John"
              error={errors.firstName?.message}
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-legal-text-primary mb-2">
              Last Name <span className="text-red-500">*</span>
            </label>
            <LegalInput
              {...register('lastName')}
              placeholder="Smith"
              error={errors.lastName?.message}
            />
          </div>
        </div>
      )}

      {/* Company Fields */}
      {isCompany && (
        <div>
          <label className="block text-sm font-medium text-legal-text-primary mb-2">
            Company Name <span className="text-red-500">*</span>
          </label>
          <LegalInput
            {...register('companyName')}
            placeholder="Acme Corporation"
            error={errors.companyName?.message}
          />
        </div>
      )}

      {/* Contact Information */}
      <div className="border border-legal-border rounded-lg p-4 space-y-4">
        <h3 className="text-lg font-semibold text-legal-text-primary">
          Contact Information
        </h3>

        <div>
          <label className="block text-sm font-medium text-legal-text-primary mb-2">
            Email <span className="text-red-500">*</span>
          </label>
          <LegalInput
            {...register('email')}
            type="email"
            placeholder="client@example.com"
            error={errors.email?.message}
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-legal-text-primary mb-2">
            Phone
          </label>
          <LegalInput
            {...register('phone')}
            type="tel"
            placeholder="(555) 123-4567"
            value={phoneValue}
            onChange={handlePhoneChange}
            error={errors.phone?.message}
          />
          <p className="text-xs text-legal-text-muted mt-1">
            Format: (555) 123-4567
          </p>
        </div>
      </div>

      {/* Address (Optional) */}
      <div className="border border-legal-border rounded-lg p-4 space-y-4">
        <h3 className="text-lg font-semibold text-legal-text-primary">
          Address <span className="text-sm font-normal text-legal-text-muted">(Optional)</span>
        </h3>

        <div>
          <label className="block text-sm font-medium text-legal-text-primary mb-2">
            Street Address
          </label>
          <LegalInput
            {...register('address.street')}
            placeholder="123 Main Street"
          />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="md:col-span-1">
            <label className="block text-sm font-medium text-legal-text-primary mb-2">
              City
            </label>
            <LegalInput
              {...register('address.city')}
              placeholder="Los Angeles"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-legal-text-primary mb-2">
              State
            </label>
            <LegalInput
              {...register('address.state')}
              placeholder="CA"
              maxLength={2}
              error={errors.address?.state?.message}
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-legal-text-primary mb-2">
              ZIP Code
            </label>
            <LegalInput
              {...register('address.zip')}
              placeholder="90001"
              error={errors.address?.zip?.message}
            />
          </div>
        </div>
      </div>

      {/* Notes */}
      <div>
        <label className="block text-sm font-medium text-legal-text-primary mb-2">
          Notes
        </label>
        <textarea
          {...register('notes')}
          rows={4}
          className="w-full px-4 py-2 rounded-lg border border-legal-border focus:border-legal-primary bg-legal-surface text-legal-text-primary placeholder-legal-text-muted focus:outline-none focus:ring-2 focus:ring-legal-primary/20 transition-colors"
          placeholder="Additional notes about the client..."
        />
        <p className="text-xs text-legal-text-muted mt-1">
          Any additional information or special considerations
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
          {isSubmitting ? 'Creating Client...' : 'Create Client'}
        </LegalButton>
      </div>
    </form>
  );
};
