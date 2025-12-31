// ============================================================================
// Feedback Page - Feature requests and voting
// ============================================================================

import React, { useState } from 'react';
import { Lightbulb, Plus } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { useToast } from '@/hooks/use-toast';
import { cn } from '@/lib/utils';
import { FeatureRequestForm } from '@/components/feedback/FeatureRequestForm';
import { FeatureRequestsList } from '@/components/feedback/FeatureRequestsList';
import type { FeatureRequest, FeatureRequestFormData } from '@/types/feedback';

// ============================================================================
// Component
// ============================================================================

export const FeedbackPage: React.FC = () => {
  const { toast } = useToast();
  const [showForm, setShowForm] = useState(false);
  const [requests, setRequests] = useState<FeatureRequest[]>([]);
  const [isLoading, setIsLoading] = useState(false);

  // Load feature requests on mount
  React.useEffect(() => {
    loadRequests();
  }, []);

  // Load all feature requests
  const loadRequests = async () => {
    setIsLoading(true);
    try {
      const response = await fetch('/api/feedback/requests?userId=demo-user');
      const data = await response.json();

      if (data.success) {
        setRequests(data.data.requests);
      }
    } catch (error) {
      console.error('Load requests error:', error);
      toast({
        title: 'Error',
        description: 'Failed to load feature requests',
        variant: 'destructive',
      });
    } finally {
      setIsLoading(false);
    }
  };

  // Handle form submission
  const handleSubmitRequest = async (formData: FeatureRequestFormData) => {
    try {
      const response = await fetch('/api/feedback/requests', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...formData,
          userId: 'demo-user',
          userName: 'Demo User',
        }),
      });

      const data = await response.json();

      if (data.success) {
        toast({
          title: 'Success!',
          description: 'Your feature request has been submitted',
        });

        setShowForm(false);
        loadRequests(); // Reload list
      } else {
        throw new Error(data.error);
      }
    } catch (error: any) {
      toast({
        title: 'Error',
        description: error.message || 'Failed to submit feature request',
        variant: 'destructive',
      });
    }
  };

  // Handle vote
  const handleVote = async (requestId: string) => {
    try {
      const response = await fetch('/api/feedback/vote', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          requestId,
          userId: 'demo-user',
        }),
      });

      const data = await response.json();

      if (data.success) {
        // Update local state
        setRequests((prev) =>
          prev.map((req) =>
            req.id === requestId
              ? {
                  ...req,
                  votes: data.data.newVoteCount,
                  userVoted: data.data.voted,
                }
              : req
          )
        );
      } else {
        throw new Error(data.error);
      }
    } catch (error: any) {
      toast({
        title: 'Error',
        description: error.message || 'Failed to process vote',
        variant: 'destructive',
      });
      throw error; // Re-throw so VoteButton can revert
    }
  };

  return (
    <div className="min-h-screen bg-[var(--legal-bg-primary)] p-6">
      <div className="max-w-5xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <div className="flex items-start justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-full bg-[var(--legal-accent)]/10 flex items-center justify-center">
                <Lightbulb className="h-6 w-6 text-[var(--legal-accent)]" />
              </div>
              <div>
                <h1 className="text-3xl font-bold text-[var(--legal-text-primary)]">
                  Feature Requests
                </h1>
                <p className="text-[var(--legal-text-secondary)] mt-1">
                  Vote on features you'd like to see or suggest your own ideas
                </p>
              </div>
            </div>

            <Button
              onClick={() => setShowForm(true)}
              className={cn(
                'bg-[var(--legal-primary)] hover:bg-[var(--legal-primary-hover)]',
                'text-white'
              )}
            >
              <Plus className="h-4 w-4 mr-2" />
              Submit Idea
            </Button>
          </div>
        </div>

        {/* Feature Requests List */}
        <FeatureRequestsList
          requests={requests}
          onVote={handleVote}
          isLoading={isLoading}
        />

        {/* Submit Form Dialog */}
        <Dialog open={showForm} onOpenChange={setShowForm}>
          <DialogContent className="sm:max-w-[600px] bg-[var(--legal-bg-primary)] border-[var(--legal-border)]">
            <DialogHeader>
              <DialogTitle className="text-[var(--legal-text-primary)]">
                Submit Feature Request
              </DialogTitle>
            </DialogHeader>

            <FeatureRequestForm
              onSubmit={handleSubmitRequest}
              onCancel={() => setShowForm(false)}
            />
          </DialogContent>
        </Dialog>
      </div>
    </div>
  );
};

// ============================================================================
// Export Default
// ============================================================================

export default FeedbackPage;
