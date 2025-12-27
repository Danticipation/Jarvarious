/**
 * LegalFlow - AI Suggestions Hook
 * Generates contextual AI suggestions based on page/data context
 */

import { useState, useEffect } from 'react';
import { AISuggestion } from '@/components/legal/widgets/AICopilot';

// ============================================================================
// TYPES
// ============================================================================

export interface AIContext {
  page: string;
  data?: any;
  filters?: any;
  userAction?: string;
}

// ============================================================================
// SUGGESTION GENERATORS
// ============================================================================

/**
 * Generate suggestions for Dashboard page
 */
const generateDashboardSuggestions = (context: AIContext): AISuggestion[] => {
  const suggestions: AISuggestion[] = [];

  // Example: Deadline warnings
  suggestions.push({
    id: 'deadline-warning',
    type: 'warning',
    title: 'Upcoming Deadlines',
    description: 'You have 3 deadlines in the next 7 days. Review the Dashboard calendar to stay on track.',
    action: {
      label: 'View Deadlines',
      onClick: () => console.log('Navigate to deadlines'),
    },
  });

  // Example: Insight about matters
  suggestions.push({
    id: 'matter-insight',
    type: 'insight',
    title: 'Active Matters Growth',
    description: 'Your active matters have increased by 15% this month. Consider allocating additional resources to maintain quality.',
    citation: 'Based on matter status analysis from the past 30 days',
  });

  // Example: Action to take
  suggestions.push({
    id: 'unbilled-time',
    type: 'action',
    title: 'Unbilled Time Entries',
    description: 'You have $2,450 in unbilled time entries from last week. Generate invoices to improve cash flow.',
    action: {
      label: 'Generate Invoices',
      onClick: () => console.log('Navigate to billing'),
    },
  });

  return suggestions;
};

/**
 * Generate suggestions for Matters List page
 */
const generateMattersListSuggestions = (context: AIContext): AISuggestion[] => {
  const suggestions: AISuggestion[] = [];

  const matters = context.data?.matters || [];

  if (matters.length > 0) {
    // Suggest filters
    suggestions.push({
      id: 'filter-suggestion',
      type: 'insight',
      title: 'Optimize Your View',
      description: `You have ${matters.length} matters. Try filtering by practice area or attorney to focus on specific cases.`,
    });

    // Pending matters
    const pendingCount = matters.filter((m: any) => m.status === 'pending').length;
    if (pendingCount > 0) {
      suggestions.push({
        id: 'pending-matters',
        type: 'action',
        title: 'Pending Matters Require Attention',
        description: `${pendingCount} matter${pendingCount > 1 ? 's are' : ' is'} in pending status. Review and update status to keep your practice organized.`,
        action: {
          label: 'Filter Pending',
          onClick: () => console.log('Apply pending filter'),
        },
      });
    }
  } else {
    // Empty state
    suggestions.push({
      id: 'create-first-matter',
      type: 'action',
      title: 'Get Started with Your First Matter',
      description: 'Create your first matter to begin tracking cases, deadlines, and billing. The system will guide you through the setup process.',
      action: {
        label: 'Create Matter',
        onClick: () => console.log('Open new matter modal'),
      },
    });
  }

  return suggestions;
};

/**
 * Generate suggestions for Clients List page
 */
const generateClientsListSuggestions = (context: AIContext): AISuggestion[] => {
  const suggestions: AISuggestion[] = [];

  const clients = context.data?.clients || [];

  if (clients.length > 0) {
    // Portal access insight
    const withoutPortal = clients.filter((c: any) => !c.portalAccess).length;
    if (withoutPortal > 0) {
      suggestions.push({
        id: 'portal-access',
        type: 'insight',
        title: 'Client Portal Opportunity',
        description: `${withoutPortal} client${withoutPortal > 1 ? 's don\'t' : ' doesn\'t'} have portal access. Enable the client portal to improve communication and reduce email overhead.`,
        action: {
          label: 'Enable Portal',
          onClick: () => console.log('Bulk enable portal'),
        },
      });
    }

    // Conflict check reminder
    const potentialConflicts = clients.filter((c: any) => c.conflictStatus === 'potential').length;
    if (potentialConflicts > 0) {
      suggestions.push({
        id: 'conflict-check',
        type: 'warning',
        title: 'Potential Conflicts Detected',
        description: `${potentialConflicts} client${potentialConflicts > 1 ? 's have' : ' has'} potential conflicts. Review and resolve to maintain ethical standards.`,
        citation: 'Rule 1.7 - ABA Model Rules of Professional Conduct',
      });
    }
  }

  return suggestions;
};

/**
 * Generate suggestions for Matter Detail page
 */
const generateMatterDetailSuggestions = (context: AIContext): AISuggestion[] => {
  const suggestions: AISuggestion[] = [];

  const matter = context.data?.matter;

  if (matter) {
    // Deadline management
    if (matter.upcomingDeadlines > 0) {
      suggestions.push({
        id: 'deadline-reminder',
        type: 'warning',
        title: 'Deadline Alert',
        description: `This matter has ${matter.upcomingDeadlines} upcoming deadline${matter.upcomingDeadlines > 1 ? 's' : ''}. Review to ensure timely filing.`,
        action: {
          label: 'View Deadlines',
          onClick: () => console.log('Scroll to deadlines'),
        },
      });
    }

    // Document organization
    if (matter.documentCount > 20) {
      suggestions.push({
        id: 'document-organization',
        type: 'insight',
        title: 'Document Management',
        description: 'This matter has numerous documents. Consider organizing them into folders for easier access.',
        action: {
          label: 'Organize Documents',
          onClick: () => console.log('Navigate to documents'),
        },
      });
    }

    // Billing reminder
    if (matter.unbilledHours > 0) {
      suggestions.push({
        id: 'unbilled-hours',
        type: 'action',
        title: 'Unbilled Time',
        description: `This matter has ${matter.unbilledHours} hours of unbilled time. Consider generating an invoice.`,
        action: {
          label: 'Create Invoice',
          onClick: () => console.log('Create invoice for matter'),
        },
      });
    }
  }

  return suggestions;
};

/**
 * Generate suggestions for Time & Billing page
 */
const generateBillingSuggestions = (context: AIContext): AISuggestion[] => {
  const suggestions: AISuggestion[] = [];

  suggestions.push({
    id: 'timer-suggestion',
    type: 'insight',
    title: 'Improve Time Tracking Accuracy',
    description: 'Use the integrated timer to track time in real-time. This increases billing accuracy by up to 20%.',
    citation: 'Legal Technology Resource Center - Time Tracking Best Practices',
  });

  suggestions.push({
    id: 'batch-invoicing',
    type: 'action',
    title: 'Batch Invoice Generation',
    description: 'Select multiple unbilled time entries to generate invoices faster. Perfect for month-end billing cycles.',
    action: {
      label: 'Learn More',
      onClick: () => console.log('Show batch invoicing tutorial'),
    },
  });

  return suggestions;
};

// ============================================================================
// HOOK
// ============================================================================

export function useAISuggestions(context: AIContext) {
  const [suggestions, setSuggestions] = useState<AISuggestion[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    // Simulate AI processing delay
    setLoading(true);
    setError(null);

    const timer = setTimeout(() => {
      try {
        let newSuggestions: AISuggestion[] = [];

        // Route to appropriate suggestion generator
        switch (context.page) {
          case 'dashboard':
            newSuggestions = generateDashboardSuggestions(context);
            break;
          case 'matters-list':
            newSuggestions = generateMattersListSuggestions(context);
            break;
          case 'clients-list':
            newSuggestions = generateClientsListSuggestions(context);
            break;
          case 'matter-detail':
            newSuggestions = generateMatterDetailSuggestions(context);
            break;
          case 'billing':
            newSuggestions = generateBillingSuggestions(context);
            break;
          default:
            newSuggestions = [];
        }

        setSuggestions(newSuggestions);
      } catch (err) {
        setError('Failed to generate suggestions');
        console.error('AI Suggestions Error:', err);
      } finally {
        setLoading(false);
      }
    }, 500); // Simulate network delay

    return () => clearTimeout(timer);
  }, [context.page, context.data, context.filters, context.userAction]);

  return { suggestions, loading, error };
}
