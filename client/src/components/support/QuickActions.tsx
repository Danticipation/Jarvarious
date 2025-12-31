// ============================================================================
// Quick Actions - Predefined action chips for common queries
// ============================================================================

import React from 'react';
import { HelpCircle, Wrench, CreditCard, Database, Bug, Zap } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import type { QuickAction } from '@/types/support';

// ============================================================================
// Types
// ============================================================================

interface QuickActionsProps {
  onActionClick: (prompt: string) => void;
  className?: string;
}

// ============================================================================
// Predefined Quick Actions
// ============================================================================

const QUICK_ACTIONS: QuickAction[] = [
  {
    id: 'how-to',
    label: 'How do I...',
    prompt: 'How do I get started with the platform? Can you guide me through the basics?',
    category: 'help',
  },
  {
    id: 'fix-problem',
    label: 'Fix a problem',
    prompt: 'I\'m experiencing an issue. Can you help me troubleshoot?',
    category: 'troubleshoot',
  },
  {
    id: 'billing',
    label: 'Billing questions',
    prompt: 'I have a question about billing, invoices, or my subscription.',
    category: 'billing',
  },
  {
    id: 'data-import',
    label: 'Data import',
    prompt: 'How can I import my existing data into the system?',
    category: 'data',
  },
  {
    id: 'report-bug',
    label: 'Report a bug',
    prompt: 'I found a bug or unexpected behavior that needs to be reported.',
    category: 'bug',
  },
  {
    id: 'keyboard-shortcuts',
    label: 'Keyboard shortcuts',
    prompt: 'What keyboard shortcuts are available in the application?',
    category: 'help',
  },
];

// ============================================================================
// Icon Mapping
// ============================================================================

const getCategoryIcon = (category: QuickAction['category']) => {
  switch (category) {
    case 'help':
      return HelpCircle;
    case 'troubleshoot':
      return Wrench;
    case 'billing':
      return CreditCard;
    case 'data':
      return Database;
    case 'bug':
      return Bug;
    default:
      return Zap;
  }
};

// ============================================================================
// Component
// ============================================================================

export const QuickActions: React.FC<QuickActionsProps> = ({ onActionClick, className }) => {
  return (
    <div className={cn('w-full', className)}>
      <p className="text-xs font-medium text-[var(--legal-text-secondary)] mb-3">
        Quick actions
      </p>

      <div className="grid grid-cols-2 gap-2">
        {QUICK_ACTIONS.map((action) => {
          const Icon = getCategoryIcon(action.category);

          return (
            <Button
              key={action.id}
              variant="outline"
              onClick={() => onActionClick(action.prompt)}
              className={cn(
                'h-auto py-3 px-3 flex flex-col items-start gap-2',
                'bg-[var(--legal-bg-secondary)] border-[var(--legal-border)]',
                'hover:bg-[var(--legal-hover)] hover:border-[var(--legal-primary)]',
                'text-left transition-all'
              )}
            >
              <Icon className="h-4 w-4 text-[var(--legal-primary)]" />
              <span className="text-xs font-medium text-[var(--legal-text-primary)]">
                {action.label}
              </span>
            </Button>
          );
        })}
      </div>
    </div>
  );
};

// ============================================================================
// Export Default
// ============================================================================

export default QuickActions;
