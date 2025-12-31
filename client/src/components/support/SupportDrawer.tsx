// ============================================================================
// Support Drawer - Right-side panel for AI support chat
// ============================================================================

import React, { useState } from 'react';
import { HelpCircle, X, Plus, Settings } from 'lucide-react';
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import { cn } from '@/lib/utils';
import { SupportChat } from './SupportChat';

// ============================================================================
// Types
// ============================================================================

interface SupportDrawerProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  initialContext?: any;
  className?: string;
}

// ============================================================================
// Component
// ============================================================================

export const SupportDrawer: React.FC<SupportDrawerProps> = ({
  open,
  onOpenChange,
  initialContext,
  className,
}) => {
  const [sendContext, setSendContext] = useState(true);
  const [chatKey, setChatKey] = useState(0);

  // Handler to start new chat
  const handleNewChat = () => {
    setChatKey((prev) => prev + 1);
  };

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side="right"
        className={cn(
          'w-full sm:w-[380px] md:w-[440px] p-0 flex flex-col',
          'bg-[var(--legal-bg-primary)] border-l border-[var(--legal-border)]',
          className
        )}
      >
        {/* Sticky Header */}
        <SheetHeader className="sticky top-0 z-10 bg-[var(--legal-bg-primary)] border-b border-[var(--legal-border)] px-6 py-4">
          <div className="flex items-center justify-between">
            <SheetTitle className="text-lg font-semibold text-[var(--legal-text-primary)] flex items-center gap-2">
              <HelpCircle className="h-5 w-5" />
              Help & Support
            </SheetTitle>

            <div className="flex items-center gap-2">
              {/* New Chat Button */}
              <Button
                variant="ghost"
                size="icon"
                onClick={handleNewChat}
                className="h-8 w-8 text-[var(--legal-text-secondary)] hover:text-[var(--legal-text-primary)] hover:bg-[var(--legal-hover)]"
                aria-label="Start new chat"
              >
                <Plus className="h-4 w-4" />
              </Button>

              {/* Close Button */}
              <Button
                variant="ghost"
                size="icon"
                onClick={() => onOpenChange(false)}
                className="h-8 w-8 text-[var(--legal-text-secondary)] hover:text-[var(--legal-text-primary)] hover:bg-[var(--legal-hover)]"
                aria-label="Close"
              >
                <X className="h-4 w-4" />
              </Button>
            </div>
          </div>

          {/* Send Context Toggle */}
          <div className="flex items-center justify-between mt-4 pt-4 border-t border-[var(--legal-border)]">
            <div className="flex items-center gap-2">
              <Settings className="h-4 w-4 text-[var(--legal-text-secondary)]" />
              <Label
                htmlFor="send-context"
                className="text-sm text-[var(--legal-text-secondary)] cursor-pointer"
              >
                Send page context
              </Label>
            </div>
            <Switch
              id="send-context"
              checked={sendContext}
              onCheckedChange={setSendContext}
              aria-label="Toggle sending page context with messages"
            />
          </div>
        </SheetHeader>

        {/* Chat Content - Scrollable */}
        <div className="flex-1 overflow-hidden">
          <SupportChat
            key={chatKey}
            sendContext={sendContext}
            initialContext={initialContext}
          />
        </div>
      </SheetContent>
    </Sheet>
  );
};

// ============================================================================
// Export Default
// ============================================================================

export default SupportDrawer;
