// ============================================================================
// Vote Button - Upvote feature requests
// ============================================================================

import React, { useState } from 'react';
import { ChevronUp } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

// ============================================================================
// Types
// ============================================================================

interface VoteButtonProps {
  requestId: string;
  votes: number;
  userVoted: boolean;
  onVote: (requestId: string) => Promise<void>;
  className?: string;
  disabled?: boolean;
}

// ============================================================================
// Component
// ============================================================================

export const VoteButton: React.FC<VoteButtonProps> = ({
  requestId,
  votes,
  userVoted,
  onVote,
  className,
  disabled = false,
}) => {
  const [isVoting, setIsVoting] = useState(false);
  const [localVoted, setLocalVoted] = useState(userVoted);
  const [localVotes, setLocalVotes] = useState(votes);

  const handleVote = async () => {
    if (disabled || isVoting) return;

    setIsVoting(true);

    // Optimistic update
    const previousVoted = localVoted;
    const previousVotes = localVotes;

    setLocalVoted(!localVoted);
    setLocalVotes(localVoted ? localVotes - 1 : localVotes + 1);

    try {
      await onVote(requestId);
    } catch (error) {
      // Revert on error
      setLocalVoted(previousVoted);
      setLocalVotes(previousVotes);
      console.error('Vote error:', error);
    } finally {
      setIsVoting(false);
    }
  };

  return (
    <Button
      variant="outline"
      size="sm"
      onClick={handleVote}
      disabled={disabled || isVoting}
      className={cn(
        'flex flex-col items-center justify-center gap-0.5 h-auto py-2 px-3 min-w-[56px]',
        'transition-all duration-200',
        localVoted
          ? 'bg-[var(--legal-primary)] border-[var(--legal-primary)] text-white hover:bg-[var(--legal-primary-hover)] hover:border-[var(--legal-primary-hover)]'
          : 'bg-[var(--legal-bg-secondary)] border-[var(--legal-border)] text-[var(--legal-text-secondary)] hover:bg-[var(--legal-hover)] hover:border-[var(--legal-primary)] hover:text-[var(--legal-primary)]',
        disabled && 'opacity-50 cursor-not-allowed',
        className
      )}
      aria-label={localVoted ? 'Remove vote' : 'Vote for this feature'}
    >
      <ChevronUp
        className={cn(
          'h-4 w-4 transition-transform',
          localVoted && 'fill-current',
          isVoting && 'animate-bounce'
        )}
      />
      <span className={cn('text-xs font-semibold', localVoted && 'text-white')}>
        {localVotes}
      </span>
    </Button>
  );
};

// ============================================================================
// Export Default
// ============================================================================

export default VoteButton;
