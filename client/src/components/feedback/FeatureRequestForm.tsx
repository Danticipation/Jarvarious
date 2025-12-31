// ============================================================================
// Feature Request Form - Submit new feature ideas
// ============================================================================

import React, { useState } from 'react';
import { Send, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { cn } from '@/lib/utils';
import type { ProductArea, FeatureRequestFormData } from '@/types/feedback';

// ============================================================================
// Types
// ============================================================================

interface FeatureRequestFormProps {
  onSubmit: (data: FeatureRequestFormData) => Promise<void>;
  onCancel?: () => void;
  className?: string;
}

// ============================================================================
// Product Areas
// ============================================================================

const PRODUCT_AREAS: { value: ProductArea; label: string }[] = [
  { value: 'dashboard', label: 'Dashboard' },
  { value: 'matters', label: 'Matters' },
  { value: 'billing', label: 'Billing' },
  { value: 'documents', label: 'Documents' },
  { value: 'ai', label: 'AI Features' },
  { value: 'mobile', label: 'Mobile' },
  { value: 'integrations', label: 'Integrations' },
  { value: 'reporting', label: 'Reporting' },
  { value: 'calendar', label: 'Calendar' },
  { value: 'trust-accounting', label: 'Trust Accounting' },
  { value: 'other', label: 'Other' },
];

const IMPORTANCE_LEVELS: {
  value: 'nice-to-have' | 'important' | 'critical';
  label: string;
  description: string;
}[] = [
  {
    value: 'nice-to-have',
    label: 'Nice to Have',
    description: 'Would be helpful but not essential',
  },
  {
    value: 'important',
    label: 'Important',
    description: 'Would significantly improve my workflow',
  },
  {
    value: 'critical',
    label: 'Critical',
    description: 'Blocking my ability to use the platform effectively',
  },
];

// ============================================================================
// Component
// ============================================================================

export const FeatureRequestForm: React.FC<FeatureRequestFormProps> = ({
  onSubmit,
  onCancel,
  className,
}) => {
  const [formData, setFormData] = useState<FeatureRequestFormData>({
    title: '',
    description: '',
    area: 'other',
    importance: 'nice-to-have',
  });

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errors, setErrors] = useState<Partial<Record<keyof FeatureRequestFormData, string>>>({});

  // Validate form
  const validate = (): boolean => {
    const newErrors: Partial<Record<keyof FeatureRequestFormData, string>> = {};

    if (!formData.title.trim()) {
      newErrors.title = 'Title is required';
    } else if (formData.title.length < 10) {
      newErrors.title = 'Title must be at least 10 characters';
    }

    if (!formData.description.trim()) {
      newErrors.description = 'Description is required';
    } else if (formData.description.length < 20) {
      newErrors.description = 'Description must be at least 20 characters';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  // Handle submit
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!validate()) return;

    setIsSubmitting(true);

    try {
      await onSubmit(formData);

      // Reset form on success
      setFormData({
        title: '',
        description: '',
        area: 'other',
        importance: 'nice-to-have',
      });
      setErrors({});
    } catch (error) {
      console.error('Submit error:', error);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className={cn('space-y-6', className)}>
      {/* Title */}
      <div>
        <Label
          htmlFor="title"
          className="text-sm font-medium text-[var(--legal-text-primary)]"
        >
          Feature Title *
        </Label>
        <Input
          id="title"
          value={formData.title}
          onChange={(e) => setFormData({ ...formData, title: e.target.value })}
          placeholder="e.g., Add bulk invoice export to PDF"
          className={cn(
            'mt-2',
            'bg-[var(--legal-bg-secondary)] border-[var(--legal-border)]',
            'text-[var(--legal-text-primary)] placeholder:text-[var(--legal-text-secondary)]',
            errors.title && 'border-red-500'
          )}
          disabled={isSubmitting}
        />
        {errors.title && (
          <p className="text-xs text-red-600 dark:text-red-400 mt-1">{errors.title}</p>
        )}
      </div>

      {/* Description */}
      <div>
        <Label
          htmlFor="description"
          className="text-sm font-medium text-[var(--legal-text-primary)]"
        >
          Description *
        </Label>
        <Textarea
          id="description"
          value={formData.description}
          onChange={(e) => setFormData({ ...formData, description: e.target.value })}
          placeholder="Describe the feature and how it would help you..."
          rows={5}
          className={cn(
            'mt-2 resize-none',
            'bg-[var(--legal-bg-secondary)] border-[var(--legal-border)]',
            'text-[var(--legal-text-primary)] placeholder:text-[var(--legal-text-secondary)]',
            errors.description && 'border-red-500'
          )}
          disabled={isSubmitting}
        />
        {errors.description && (
          <p className="text-xs text-red-600 dark:text-red-400 mt-1">{errors.description}</p>
        )}
      </div>

      {/* Product Area */}
      <div>
        <Label htmlFor="area" className="text-sm font-medium text-[var(--legal-text-primary)]">
          Product Area
        </Label>
        <Select
          value={formData.area}
          onValueChange={(value) => setFormData({ ...formData, area: value as ProductArea })}
          disabled={isSubmitting}
        >
          <SelectTrigger
            id="area"
            className={cn(
              'mt-2',
              'bg-[var(--legal-bg-secondary)] border-[var(--legal-border)]',
              'text-[var(--legal-text-primary)]'
            )}
          >
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {PRODUCT_AREAS.map((area) => (
              <SelectItem key={area.value} value={area.value}>
                {area.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {/* Importance */}
      <div>
        <Label
          htmlFor="importance"
          className="text-sm font-medium text-[var(--legal-text-primary)]"
        >
          Importance
        </Label>
        <Select
          value={formData.importance}
          onValueChange={(value) =>
            setFormData({ ...formData, importance: value as FeatureRequestFormData['importance'] })
          }
          disabled={isSubmitting}
        >
          <SelectTrigger
            id="importance"
            className={cn(
              'mt-2',
              'bg-[var(--legal-bg-secondary)] border-[var(--legal-border)]',
              'text-[var(--legal-text-primary)]'
            )}
          >
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {IMPORTANCE_LEVELS.map((level) => (
              <SelectItem key={level.value} value={level.value}>
                <div className="flex flex-col items-start">
                  <span className="font-medium">{level.label}</span>
                  <span className="text-xs text-[var(--legal-text-secondary)]">
                    {level.description}
                  </span>
                </div>
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {/* Actions */}
      <div className="flex gap-3 pt-2">
        <Button
          type="submit"
          disabled={isSubmitting}
          className={cn(
            'flex-1',
            'bg-[var(--legal-primary)] hover:bg-[var(--legal-primary-hover)]',
            'text-white'
          )}
        >
          {isSubmitting ? (
            <>
              <Loader2 className="h-4 w-4 mr-2 animate-spin" />
              Submitting...
            </>
          ) : (
            <>
              <Send className="h-4 w-4 mr-2" />
              Submit Feature Request
            </>
          )}
        </Button>

        {onCancel && (
          <Button
            type="button"
            variant="outline"
            onClick={onCancel}
            disabled={isSubmitting}
            className="px-6"
          >
            Cancel
          </Button>
        )}
      </div>
    </form>
  );
};

// ============================================================================
// Export Default
// ============================================================================

export default FeatureRequestForm;
