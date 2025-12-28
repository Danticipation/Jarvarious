/**
 * LegalFlow - Help & Support Page
 * Placeholder for AI Support module (Step 8)
 */

import React from 'react';
import { HelpCircle, MessageSquare, Book, Video, Mail, ExternalLink } from 'lucide-react';
import { LegalCard } from '@/components/legal/ui/LegalCard';
import { LegalButton } from '@/components/legal/ui/LegalButton';
import { LegalEmptyState } from '@/components/legal/ui/LegalEmptyState';

export const HelpPage: React.FC = () => {
  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-display font-bold text-[var(--legal-text-primary)]">
            Help & Support
          </h1>
          <p className="text-sm sm:text-base text-[var(--legal-text-secondary)] mt-1">
            Get help with LegalFlow and contact support
          </p>
        </div>
      </div>

      {/* AI Support Coming Soon */}
      <LegalCard variant="premium">
        <div className="p-8">
          <LegalEmptyState
            icon={<MessageSquare className="w-16 h-16" strokeWidth={1.5} />}
            title="AI Support Assistant - Coming Soon"
            description="We're building an intelligent support assistant that will help you navigate LegalFlow, answer questions, and resolve issues instantly. This feature will be available in Step 8 of our production quality upgrade."
          />
        </div>
      </LegalCard>

      {/* Help Resources */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {/* Documentation */}
        <LegalCard className="hover:shadow-md transition-shadow cursor-pointer">
          <div className="p-6">
            <div className="w-12 h-12 rounded-lg bg-[var(--legal-primary)]/10 flex items-center justify-center mb-4">
              <Book className="w-6 h-6 text-[var(--legal-primary)]" strokeWidth={2} />
            </div>
            <h3 className="text-lg font-semibold text-[var(--legal-text-primary)] mb-2">
              Documentation
            </h3>
            <p className="text-sm text-[var(--legal-text-secondary)] mb-4">
              Browse comprehensive guides and tutorials for using LegalFlow effectively.
            </p>
            <LegalButton
              variant="secondary"
              size="sm"
              rightIcon={<ExternalLink className="w-4 h-4" />}
            >
              View Docs
            </LegalButton>
          </div>
        </LegalCard>

        {/* Video Tutorials */}
        <LegalCard className="hover:shadow-md transition-shadow cursor-pointer">
          <div className="p-6">
            <div className="w-12 h-12 rounded-lg bg-[var(--legal-accent)]/10 flex items-center justify-center mb-4">
              <Video className="w-6 h-6 text-[var(--legal-accent)]" strokeWidth={2} />
            </div>
            <h3 className="text-lg font-semibold text-[var(--legal-text-primary)] mb-2">
              Video Tutorials
            </h3>
            <p className="text-sm text-[var(--legal-text-secondary)] mb-4">
              Watch step-by-step video guides covering common workflows and features.
            </p>
            <LegalButton
              variant="secondary"
              size="sm"
              rightIcon={<ExternalLink className="w-4 h-4" />}
            >
              Watch Videos
            </LegalButton>
          </div>
        </LegalCard>

        {/* Contact Support */}
        <LegalCard className="hover:shadow-md transition-shadow cursor-pointer">
          <div className="p-6">
            <div className="w-12 h-12 rounded-lg bg-[var(--legal-success)]/10 flex items-center justify-center mb-4">
              <Mail className="w-6 h-6 text-[var(--legal-success)]" strokeWidth={2} />
            </div>
            <h3 className="text-lg font-semibold text-[var(--legal-text-primary)] mb-2">
              Contact Support
            </h3>
            <p className="text-sm text-[var(--legal-text-secondary)] mb-4">
              Need personalized help? Reach out to our support team directly.
            </p>
            <LegalButton
              variant="secondary"
              size="sm"
              rightIcon={<Mail className="w-4 h-4" />}
            >
              Email Support
            </LegalButton>
          </div>
        </LegalCard>
      </div>

      {/* FAQ Section */}
      <LegalCard>
        <div className="p-6">
          <h3 className="text-lg font-semibold text-[var(--legal-text-primary)] mb-4 flex items-center gap-2">
            <HelpCircle className="w-5 h-5 text-[var(--legal-primary)]" />
            Frequently Asked Questions
          </h3>

          <div className="space-y-4">
            {[
              {
                q: 'How do I create a new matter?',
                a: 'Navigate to the Matters page and click the "Create New Matter" button. Fill in the required fields and click Save.',
              },
              {
                q: 'How do I track billable time?',
                a: 'Use the Time & Billing page or the timer widget in the top bar. You can start/stop timers and manually add time entries.',
              },
              {
                q: 'Can I customize my dashboard?',
                a: 'Dashboard customization is coming soon. For now, the dashboard shows the most important metrics and recent activity.',
              },
              {
                q: 'How do I invite team members?',
                a: 'Go to Settings > Team Management to invite new users and manage permissions.',
              },
              {
                q: 'Is my data encrypted?',
                a: 'Yes, all data is encrypted in transit (TLS) and at rest. We use industry-standard security practices.',
              },
            ].map((faq, i) => (
              <div key={i} className="pb-4 border-b border-[var(--legal-border)] last:border-0 last:pb-0">
                <h4 className="text-sm font-semibold text-[var(--legal-text-primary)] mb-2">
                  {faq.q}
                </h4>
                <p className="text-sm text-[var(--legal-text-secondary)]">
                  {faq.a}
                </p>
              </div>
            ))}
          </div>
        </div>
      </LegalCard>

      {/* Quick Links */}
      <LegalCard>
        <div className="p-6">
          <h3 className="text-lg font-semibold text-[var(--legal-text-primary)] mb-4">
            Quick Links
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <a
              href="#"
              className="flex items-center gap-2 text-sm text-[var(--legal-primary)] hover:text-[var(--legal-primary-hover)] transition-colors"
            >
              <ExternalLink className="w-4 h-4" />
              Release Notes
            </a>
            <a
              href="#"
              className="flex items-center gap-2 text-sm text-[var(--legal-primary)] hover:text-[var(--legal-primary-hover)] transition-colors"
            >
              <ExternalLink className="w-4 h-4" />
              Keyboard Shortcuts
            </a>
            <a
              href="#"
              className="flex items-center gap-2 text-sm text-[var(--legal-primary)] hover:text-[var(--legal-primary-hover)] transition-colors"
            >
              <ExternalLink className="w-4 h-4" />
              API Documentation
            </a>
            <a
              href="#"
              className="flex items-center gap-2 text-sm text-[var(--legal-primary)] hover:text-[var(--legal-primary-hover)] transition-colors"
            >
              <ExternalLink className="w-4 h-4" />
              Status Page
            </a>
          </div>
        </div>
      </LegalCard>
    </div>
  );
};
