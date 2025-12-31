// ============================================================================
// Action Suggestions - Structured action buttons from AI
// ============================================================================

import React from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  ExternalLink,
  CheckSquare,
  AlertCircle,
  Navigation,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import type { SupportAction } from '@/types/support';

// ============================================================================
// Types
// ============================================================================

interface ActionSuggestionsProps {
  actions: SupportAction[];
  className?: string;
}

// ============================================================================
// Component
// ============================================================================

export const ActionSuggestions: React.FC<ActionSuggestionsProps> = ({
  actions,
  className,
}) => {
  const navigate = useNavigate();

  if (!actions || actions.length === 0) return null;

  // Handle action execution
  const handleAction = (action: SupportAction) => {
    switch (action.type) {
      case 'navigate':
        if (action.payload.route) {
          navigate(action.payload.route);
        }
        break;

      case 'openModal':
        // TODO: Implement modal opening logic
        console.log('Open modal:', action.payload.modalId);
        break;

      case 'runChecklist':
        // TODO: Implement checklist running logic
        console.log('Run checklist:', action.payload.checklistItems);
        break;

      case 'createTicket':
        // TODO: Implement ticket creation logic
        console.log('Create ticket:', action.payload.ticketData);
        break;

      default:
        console.warn('Unknown action type:', action.type);
    }
  };

  // Get icon for action type
  const getActionIcon = (type: SupportAction['type']) => {
    switch (type) {
      case 'navigate':
        return Navigation;
      case 'openModal':
        return ExternalLink;
      case 'runChecklist':
        return CheckSquare;
      case 'createTicket':
        return AlertCircle;
      default:
        return ArrowRight;
    }
  };

  return (
    <div className={cn('space-y-2', className)}>
      <p className="text-xs font-medium text-[var(--legal-text-secondary)] mb-2">
        Suggested actions
      </p>

      {actions.map((action, index) => {
        const Icon = getActionIcon(action.type);

        return (
          <Button
            key={`${action.type}-${index}`}
            variant="outline"
            onClick={() => handleAction(action)}
            className={cn(
              'w-full justify-start h-auto py-3 px-4',
              'bg-[var(--legal-bg-primary)] border-[var(--legal-border)]',
              'hover:bg-[var(--legal-hover)] hover:border-[var(--legal-primary)]',
              'text-left transition-all group'
            )}
          >
            <div className="flex items-start gap-3 w-full">
              <Icon className="h-4 w-4 text-[var(--legal-primary)] mt-0.5 flex-shrink-0" />

              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-medium text-[var(--legal-text-primary)]">
                    {action.label}
                  </span>
                  <ArrowRight className="h-3 w-3 text-[var(--legal-text-secondary)] group-hover:text-[var(--legal-primary)] transition-colors flex-shrink-0" />
                </div>

                {action.description && (
                  <p className="text-xs text-[var(--legal-text-secondary)] mt-1">
                    {action.description}
                  </p>
                )}
              </div>
            </div>
          </Button>
        );
      })}
    </div>
  );
};

// ============================================================================
// Export Default
// ============================================================================

export default ActionSuggestions;
