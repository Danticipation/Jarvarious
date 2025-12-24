/**
 * LegalFlow - Matter Workflow Visualization
 * Visual representation of matter status progression
 */

import React from 'react';
import { Check, Circle, ArrowRight } from 'lucide-react';
import { MatterStatus } from '@/types/legal';
import { cn } from '@/lib/utils';

// ============================================================================
// TYPES
// ============================================================================

interface WorkflowStep {
  id: MatterStatus;
  label: string;
  description: string;
}

interface MatterWorkflowProps {
  currentStatus: MatterStatus;
  onStatusChange?: (status: MatterStatus) => void;
}

// ============================================================================
// WORKFLOW STEPS
// ============================================================================

const workflowSteps: WorkflowStep[] = [
  {
    id: 'pending',
    label: 'Intake',
    description: 'Initial consultation & conflict check',
  },
  {
    id: 'active',
    label: 'Active',
    description: 'Matter in progress',
  },
  {
    id: 'closed',
    label: 'Closed',
    description: 'Matter resolved or settled',
  },
  {
    id: 'archived',
    label: 'Archived',
    description: 'Historical record',
  },
];

// ============================================================================
// COMPONENT
// ============================================================================

export const MatterWorkflow: React.FC<MatterWorkflowProps> = ({ currentStatus, onStatusChange }) => {
  const currentStepIndex = workflowSteps.findIndex((step) => step.id === currentStatus);

  const getStepState = (stepIndex: number): 'completed' | 'current' | 'upcoming' => {
    if (stepIndex < currentStepIndex) return 'completed';
    if (stepIndex === currentStepIndex) return 'current';
    return 'upcoming';
  };

  const stepStyles = {
    completed: {
      circle: 'bg-green-500 border-green-500 text-white',
      label: 'text-green-400',
      description: 'text-green-300/70',
      connector: 'bg-green-500',
    },
    current: {
      circle: 'bg-blue-500 border-blue-500 text-white animate-pulse',
      label: 'text-blue-400 font-semibold',
      description: 'text-blue-300/90',
      connector: 'bg-gray-600',
    },
    upcoming: {
      circle: 'bg-transparent border-gray-600 text-gray-500',
      label: 'text-gray-500',
      description: 'text-gray-600',
      connector: 'bg-gray-700',
    },
  };

  return (
    <div className="w-full">
      <h3 className="text-lg font-semibold text-legal-text-primary mb-6">Matter Status Workflow</h3>

      <div className="relative">
        {/* Progress line */}
        <div className="absolute top-6 left-0 right-0 h-0.5 bg-gray-700" />
        <div
          className="absolute top-6 left-0 h-0.5 bg-green-500 transition-all duration-500"
          style={{
            width: `${(currentStepIndex / (workflowSteps.length - 1)) * 100}%`,
          }}
        />

        {/* Steps */}
        <div className="relative flex justify-between">
          {workflowSteps.map((step, index) => {
            const state = getStepState(index);
            const styles = stepStyles[state];
            const isClickable = onStatusChange && index !== currentStepIndex;

            return (
              <div key={step.id} className="flex flex-col items-center flex-1">
                {/* Step Circle */}
                <button
                  onClick={() => isClickable && onStatusChange(step.id)}
                  disabled={!isClickable}
                  className={cn(
                    'w-12 h-12 rounded-full border-2 flex items-center justify-center transition-all duration-300 relative z-10',
                    styles.circle,
                    isClickable && 'cursor-pointer hover:scale-110',
                    !isClickable && 'cursor-default'
                  )}
                >
                  {state === 'completed' ? (
                    <Check className="w-6 h-6" />
                  ) : state === 'current' ? (
                    <Circle className="w-6 h-6 fill-current" />
                  ) : (
                    <Circle className="w-6 h-6" />
                  )}
                </button>

                {/* Step Label */}
                <div className="mt-4 text-center max-w-[120px]">
                  <p className={cn('text-sm font-medium transition-colors', styles.label)}>{step.label}</p>
                  <p className={cn('text-xs mt-1 transition-colors', styles.description)}>{step.description}</p>
                </div>

                {/* Connector Arrow (not on last step) */}
                {index < workflowSteps.length - 1 && (
                  <div className="absolute top-6 flex items-center justify-center" style={{ left: `${((index + 0.5) / workflowSteps.length) * 100}%` }}>
                    <ArrowRight className="w-4 h-4 text-gray-600" />
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Current Status Info */}
      <div className="mt-8 p-4 rounded-lg bg-blue-950/30 border border-blue-500/30">
        <div className="flex items-start gap-3">
          <div className="p-2 bg-blue-500/20 rounded-lg">
            <Circle className="w-5 h-5 text-blue-400 fill-current" />
          </div>
          <div className="flex-1">
            <p className="text-sm font-semibold text-blue-300">
              Current Status: {workflowSteps[currentStepIndex].label}
            </p>
            <p className="text-xs text-blue-200/70 mt-1">
              {workflowSteps[currentStepIndex].description}
            </p>
            {currentStepIndex < workflowSteps.length - 1 && (
              <p className="text-xs text-blue-300/60 mt-2">
                Next: {workflowSteps[currentStepIndex + 1].label}
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
