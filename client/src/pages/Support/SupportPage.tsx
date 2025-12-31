// ============================================================================
// Support Page - Full support interface with chat and ticket history
// ============================================================================

import React, { useState } from 'react';
import { HelpCircle, MessageSquare, Ticket } from 'lucide-react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Card } from '@/components/ui/card';
import { cn } from '@/lib/utils';
import { SupportChat } from '@/components/support/SupportChat';
import { useSupportContext } from '@/contexts/SupportContextProvider';

// ============================================================================
// Component
// ============================================================================

export const SupportPage: React.FC = () => {
  const { context } = useSupportContext();
  const [activeTab, setActiveTab] = useState('chat');

  return (
    <div className="min-h-screen bg-[var(--legal-bg-primary)] p-6">
      <div className="max-w-5xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <div className="flex items-center gap-3 mb-2">
            <div className="w-12 h-12 rounded-full bg-[var(--legal-primary)]/10 flex items-center justify-center">
              <HelpCircle className="h-6 w-6 text-[var(--legal-primary)]" />
            </div>
            <div>
              <h1 className="text-3xl font-bold text-[var(--legal-text-primary)]">
                Help & Support
              </h1>
              <p className="text-[var(--legal-text-secondary)] mt-1">
                Get instant help from our AI assistant or browse your support tickets
              </p>
            </div>
          </div>
        </div>

        {/* Tabs */}
        <Tabs value={activeTab} onValueChange={setActiveTab}>
          <TabsList className="grid w-full grid-cols-2 mb-6">
            <TabsTrigger value="chat" className="flex items-center gap-2">
              <MessageSquare className="h-4 w-4" />
              AI Chat
            </TabsTrigger>
            <TabsTrigger value="tickets" className="flex items-center gap-2">
              <Ticket className="h-4 w-4" />
              My Tickets
            </TabsTrigger>
          </TabsList>

          {/* Chat Tab */}
          <TabsContent value="chat" className="mt-0">
            <Card className={cn(
              'border border-[var(--legal-border)] bg-[var(--legal-bg-primary)]',
              'overflow-hidden'
            )}>
              <div className="h-[600px]">
                <SupportChat sendContext={true} initialContext={context} />
              </div>
            </Card>

            {/* Quick Links */}
            <div className="mt-6 grid grid-cols-1 md:grid-cols-3 gap-4">
              <QuickLinkCard
                title="Getting Started"
                description="Learn the basics of using the platform"
                icon="📚"
              />
              <QuickLinkCard
                title="Video Tutorials"
                description="Watch step-by-step guides"
                icon="🎥"
              />
              <QuickLinkCard
                title="Keyboard Shortcuts"
                description="Work faster with shortcuts"
                icon="⌨️"
              />
            </div>
          </TabsContent>

          {/* Tickets Tab */}
          <TabsContent value="tickets" className="mt-0">
            <Card className={cn(
              'p-6 border border-[var(--legal-border)] bg-[var(--legal-bg-primary)]'
            )}>
              <div className="text-center py-12">
                <Ticket className="h-12 w-12 text-[var(--legal-text-secondary)] mx-auto mb-4" />
                <h3 className="text-lg font-semibold text-[var(--legal-text-primary)] mb-2">
                  No support tickets yet
                </h3>
                <p className="text-sm text-[var(--legal-text-secondary)] mb-6">
                  Your support tickets will appear here once created
                </p>
                <p className="text-xs text-[var(--legal-text-secondary)]">
                  The AI assistant can help you resolve most issues instantly in the chat tab
                </p>
              </div>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
};

// ============================================================================
// Quick Link Card Component
// ============================================================================

interface QuickLinkCardProps {
  title: string;
  description: string;
  icon: string;
}

const QuickLinkCard: React.FC<QuickLinkCardProps> = ({ title, description, icon }) => {
  return (
    <Card className={cn(
      'p-4 border border-[var(--legal-border)] bg-[var(--legal-bg-secondary)]',
      'hover:border-[var(--legal-primary)] hover:bg-[var(--legal-hover)]',
      'transition-all cursor-pointer'
    )}>
      <div className="text-2xl mb-2">{icon}</div>
      <h4 className="font-semibold text-[var(--legal-text-primary)] mb-1">{title}</h4>
      <p className="text-sm text-[var(--legal-text-secondary)]">{description}</p>
    </Card>
  );
};

// ============================================================================
// Export Default
// ============================================================================

export default SupportPage;
