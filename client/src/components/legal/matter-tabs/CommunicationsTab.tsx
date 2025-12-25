/**
 * LegalFlow - Matter Communications Tab
 * Call logs, email threads, and communication history with AI summaries
 */

import React, { useState } from 'react';
import { Phone, Mail, MessageSquare, Plus, Clock, User, TrendingUp, FileText, Play } from 'lucide-react';
import { LegalButton } from '../ui/LegalButton';
import { LegalCard } from '../ui/LegalCard';
import { LegalBadge } from '../ui/LegalBadge';
import { LegalTable } from '../ui/LegalTable';
import { LegalModal } from '../ui/LegalModal';
import { LegalInput } from '../ui/LegalInput';
import { LegalSelect } from '../ui/LegalSelect';
import { LegalTextarea } from '../ui/LegalTextarea';
import { formatDateTime } from '@/lib/legalTheme';

// ============================================================================
// TYPES
// ============================================================================

interface Communication {
  id: string;
  type: 'call' | 'email' | 'meeting' | 'note';
  direction: 'inbound' | 'outbound';
  date: string;
  duration?: number; // minutes for calls/meetings
  from: string;
  to: string[];
  subject?: string;
  summary: string;
  transcript?: string;
  sentiment?: 'positive' | 'neutral' | 'negative';
  actionItems?: string[];
  attachments?: { name: string; size: number }[];
  recordingUrl?: string;
}

// ============================================================================
// MOCK DATA
// ============================================================================

const mockCommunications: Communication[] = [
  {
    id: '1',
    type: 'call',
    direction: 'outbound',
    date: '2024-12-23T14:30:00Z',
    duration: 25,
    from: 'Sarah Johnson',
    to: ['John Smith (Client)'],
    subject: 'Case Strategy Discussion',
    summary:
      'Discussed settlement options and client willingness to negotiate. Client prefers to pursue maximum compensation. Reviewed medical treatment progress and updated client on discovery timeline.',
    sentiment: 'positive',
    actionItems: [
      'Send updated medical records to opposing counsel',
      'Schedule deposition with expert witness',
      'Follow up on settlement demand response',
    ],
    recordingUrl: '/recordings/call-123.mp3',
  },
  {
    id: '2',
    type: 'email',
    direction: 'inbound',
    date: '2024-12-22T10:15:00Z',
    from: 'Michael Jones (Opposing Counsel)',
    to: ['Sarah Johnson'],
    subject: 'RE: Discovery Requests',
    summary:
      'Opposing counsel requesting extension for discovery responses due to document volume. Proposing 2-week extension.',
    sentiment: 'neutral',
    attachments: [
      { name: 'Extension Request.pdf', size: 145000 },
    ],
  },
  {
    id: '3',
    type: 'meeting',
    direction: 'outbound',
    date: '2024-12-20T13:00:00Z',
    duration: 60,
    from: 'Sarah Johnson',
    to: ['John Smith (Client)', 'Michael Chen'],
    subject: 'Initial Consultation',
    summary:
      'Comprehensive intake meeting covering accident details, injuries, medical treatment, and case evaluation. Client signed retainer agreement.',
    sentiment: 'positive',
    actionItems: [
      'Obtain police report',
      'Request medical records from three providers',
      'Send engagement letter to client',
      'File complaint within 30 days',
    ],
  },
  {
    id: '4',
    type: 'call',
    direction: 'inbound',
    date: '2024-12-19T09:45:00Z',
    duration: 12,
    from: 'Dr. Emily Williams (Expert Witness)',
    to: ['Sarah Johnson'],
    subject: 'Medical Opinion Discussion',
    summary:
      'Expert confirmed permanent injury assessment and provided opinion on causation. Will prepare written report by end of month.',
    sentiment: 'positive',
    recordingUrl: '/recordings/call-456.mp3',
  },
  {
    id: '5',
    type: 'email',
    direction: 'outbound',
    date: '2024-12-18T16:20:00Z',
    from: 'Sarah Johnson',
    to: ['Michael Jones (Opposing Counsel)'],
    subject: 'Settlement Demand',
    summary:
      'Sent formal settlement demand of $500,000 with supporting medical evidence, lost wages calculation, and pain/suffering assessment.',
    sentiment: 'neutral',
    attachments: [
      { name: 'Settlement Demand Letter.pdf', size: 892000 },
      { name: 'Medical Summary.pdf', size: 2340000 },
    ],
  },
];

const communicationTypes = [
  { value: 'call', label: 'Phone Call', icon: Phone },
  { value: 'email', label: 'Email', icon: Mail },
  { value: 'meeting', label: 'Meeting', icon: User },
  { value: 'note', label: 'Note/Memo', icon: FileText },
];

// ============================================================================
// COMPONENT
// ============================================================================

export const CommunicationsTab: React.FC = () => {
  const [showNewComm, setShowNewComm] = useState(false);
  const [selectedComm, setSelectedComm] = useState<Communication | null>(null);
  const [filterType, setFilterType] = useState<'all' | Communication['type']>('all');

  const filteredCommunications = filterType === 'all'
    ? mockCommunications
    : mockCommunications.filter(c => c.type === filterType);

  const getTypeIcon = (type: Communication['type']) => {
    const iconMap = {
      call: <Phone className="w-4 h-4" />,
      email: <Mail className="w-4 h-4" />,
      meeting: <User className="w-4 h-4" />,
      note: <FileText className="w-4 h-4" />,
    };
    return iconMap[type];
  };

  const getTypeColor = (type: Communication['type']) => {
    const colorMap = {
      call: 'text-blue-400',
      email: 'text-purple-400',
      meeting: 'text-amber-400',
      note: 'text-gray-400',
    };
    return colorMap[type];
  };

  const getSentimentColor = (sentiment?: Communication['sentiment']) => {
    if (!sentiment) return 'default';
    const colorMap = {
      positive: 'success' as const,
      neutral: 'default' as const,
      negative: 'danger' as const,
    };
    return colorMap[sentiment];
  };

  const getSentimentIcon = (sentiment?: Communication['sentiment']) => {
    if (!sentiment) return null;
    return sentiment === 'positive' ? '😊' : sentiment === 'negative' ? '😟' : '😐';
  };

  // Statistics
  const totalCalls = mockCommunications.filter(c => c.type === 'call').length;
  const totalEmails = mockCommunications.filter(c => c.type === 'email').length;
  const totalMeetings = mockCommunications.filter(c => c.type === 'meeting').length;
  const averageSentiment = mockCommunications.filter(c => c.sentiment === 'positive').length / mockCommunications.length;

  const columns = [
    {
      key: 'type',
      header: 'Type',
      render: (comm: Communication) => (
        <div className={`flex items-center gap-2 ${getTypeColor(comm.type)}`}>
          {getTypeIcon(comm.type)}
          <span className="text-sm font-medium capitalize">{comm.type}</span>
        </div>
      ),
    },
    {
      key: 'date',
      header: 'Date',
      render: (comm: Communication) => (
        <div>
          <p className="text-sm text-legal-text-primary">{formatDateTime(comm.date)}</p>
          {comm.duration && (
            <div className="flex items-center gap-1 mt-0.5">
              <Clock className="w-3 h-3 text-legal-text-muted" />
              <span className="text-xs text-legal-text-muted">{comm.duration} min</span>
            </div>
          )}
        </div>
      ),
    },
    {
      key: 'participants',
      header: 'Participants',
      render: (comm: Communication) => (
        <div>
          <p className="text-sm text-legal-text-primary">
            {comm.direction === 'inbound' ? 'From: ' : 'To: '}
            {comm.direction === 'inbound' ? comm.from : comm.to.join(', ')}
          </p>
        </div>
      ),
    },
    {
      key: 'subject',
      header: 'Subject',
      render: (comm: Communication) => (
        <div>
          <p className="text-sm font-medium text-legal-text-primary line-clamp-1">{comm.subject}</p>
          <p className="text-xs text-legal-text-muted line-clamp-1">{comm.summary}</p>
        </div>
      ),
    },
    {
      key: 'sentiment',
      header: 'Sentiment',
      render: (comm: Communication) =>
        comm.sentiment ? (
          <LegalBadge variant={getSentimentColor(comm.sentiment)} size="sm">
            <span>{getSentimentIcon(comm.sentiment)}</span>
            <span className="capitalize">{comm.sentiment}</span>
          </LegalBadge>
        ) : (
          <span className="text-xs text-legal-text-muted">—</span>
        ),
    },
    {
      key: 'actions',
      header: 'Actions',
      render: (comm: Communication) => (
        <LegalButton
          variant="ghost"
          size="sm"
          onClick={() => setSelectedComm(comm)}
        >
          View Details
        </LegalButton>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      {/* Statistics */}
      <div className="grid grid-cols-4 gap-4">
        <LegalCard padding="md">
          <div className="text-center">
            <Phone className="w-8 h-8 text-blue-400 mx-auto mb-2" />
            <p className="text-3xl font-bold text-legal-text-primary mb-1">{totalCalls}</p>
            <p className="text-sm text-legal-text-muted">Phone Calls</p>
          </div>
        </LegalCard>

        <LegalCard padding="md">
          <div className="text-center">
            <Mail className="w-8 h-8 text-purple-400 mx-auto mb-2" />
            <p className="text-3xl font-bold text-legal-text-primary mb-1">{totalEmails}</p>
            <p className="text-sm text-legal-text-muted">Emails</p>
          </div>
        </LegalCard>

        <LegalCard padding="md">
          <div className="text-center">
            <User className="w-8 h-8 text-amber-400 mx-auto mb-2" />
            <p className="text-3xl font-bold text-legal-text-primary mb-1">{totalMeetings}</p>
            <p className="text-sm text-legal-text-muted">Meetings</p>
          </div>
        </LegalCard>

        <LegalCard variant="success" padding="md">
          <div className="text-center">
            <TrendingUp className="w-8 h-8 text-green-400 mx-auto mb-2" />
            <p className="text-3xl font-bold text-green-400 mb-1">{(averageSentiment * 100).toFixed(0)}%</p>
            <p className="text-sm text-legal-text-muted">Positive</p>
          </div>
        </LegalCard>
      </div>

      {/* Communications Table */}
      <LegalCard padding="none">
        <div className="p-4 border-b border-legal-border flex items-center justify-between">
          <div className="flex items-center gap-4">
            <h3 className="text-lg font-semibold text-legal-text-primary">Communication Log</h3>
            <LegalSelect value={filterType} onChange={(e) => setFilterType(e.target.value as any)}>
              <option value="all">All Types</option>
              {communicationTypes.map(type => (
                <option key={type.value} value={type.value}>{type.label}</option>
              ))}
            </LegalSelect>
          </div>
          <LegalButton
            variant="primary"
            size="sm"
            leftIcon={<Plus className="w-4 h-4" />}
            onClick={() => setShowNewComm(true)}
          >
            Log Communication
          </LegalButton>
        </div>
        <LegalTable columns={columns} data={filteredCommunications} />
      </LegalCard>

      {/* Communication Detail Modal */}
      {selectedComm && (
        <LegalModal
          isOpen={true}
          onClose={() => setSelectedComm(null)}
          title="Communication Details"
          size="lg"
        >
          <div className="space-y-4">
            <div className="flex items-center justify-between pb-4 border-b border-legal-border">
              <div className="flex items-center gap-3">
                <div className={`p-3 rounded-lg bg-legal-surface-elevated ${getTypeColor(selectedComm.type)}`}>
                  {getTypeIcon(selectedComm.type)}
                </div>
                <div>
                  <h4 className="text-lg font-semibold text-legal-text-primary">{selectedComm.subject}</h4>
                  <p className="text-sm text-legal-text-muted">{formatDateTime(selectedComm.date)}</p>
                </div>
              </div>
              {selectedComm.sentiment && (
                <LegalBadge variant={getSentimentColor(selectedComm.sentiment)}>
                  {getSentimentIcon(selectedComm.sentiment)} {selectedComm.sentiment}
                </LegalBadge>
              )}
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="text-xs text-legal-text-muted uppercase tracking-wide">From</label>
                <p className="text-sm text-legal-text-primary mt-1">{selectedComm.from}</p>
              </div>
              <div>
                <label className="text-xs text-legal-text-muted uppercase tracking-wide">To</label>
                <p className="text-sm text-legal-text-primary mt-1">{selectedComm.to.join(', ')}</p>
              </div>
              {selectedComm.duration && (
                <div>
                  <label className="text-xs text-legal-text-muted uppercase tracking-wide">Duration</label>
                  <p className="text-sm text-legal-text-primary mt-1">{selectedComm.duration} minutes</p>
                </div>
              )}
            </div>

            <div>
              <label className="text-xs text-legal-text-muted uppercase tracking-wide mb-2 block">AI Summary</label>
              <div className="p-4 rounded-lg bg-blue-950/50 border border-blue-500/30">
                <p className="text-sm text-blue-100 leading-relaxed">{selectedComm.summary}</p>
              </div>
            </div>

            {selectedComm.actionItems && selectedComm.actionItems.length > 0 && (
              <div>
                <label className="text-xs text-legal-text-muted uppercase tracking-wide mb-2 block">Action Items</label>
                <ul className="space-y-2">
                  {selectedComm.actionItems.map((item, index) => (
                    <li key={index} className="flex items-start gap-2 text-sm text-legal-text-primary">
                      <div className="w-1.5 h-1.5 rounded-full bg-legal-gold mt-1.5" />
                      {item}
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {selectedComm.recordingUrl && (
              <div>
                <label className="text-xs text-legal-text-muted uppercase tracking-wide mb-2 block">Recording</label>
                <div className="flex items-center gap-3 p-3 rounded-lg bg-legal-surface-elevated">
                  <Play className="w-5 h-5 text-legal-primary" />
                  <span className="text-sm text-legal-text-primary">Call Recording Available</span>
                  <LegalButton variant="ghost" size="sm">
                    Play
                  </LegalButton>
                </div>
              </div>
            )}

            {selectedComm.attachments && selectedComm.attachments.length > 0 && (
              <div>
                <label className="text-xs text-legal-text-muted uppercase tracking-wide mb-2 block">Attachments</label>
                <div className="space-y-2">
                  {selectedComm.attachments.map((att, index) => (
                    <div key={index} className="flex items-center justify-between p-3 rounded-lg bg-legal-surface-elevated">
                      <div className="flex items-center gap-2">
                        <FileText className="w-4 h-4 text-legal-primary" />
                        <span className="text-sm text-legal-text-primary">{att.name}</span>
                      </div>
                      <span className="text-xs text-legal-text-muted">{(att.size / 1024).toFixed(0)} KB</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </LegalModal>
      )}

      {/* New Communication Modal */}
      <LegalModal
        isOpen={showNewComm}
        onClose={() => setShowNewComm(false)}
        title="Log Communication"
        size="lg"
      >
        <div className="space-y-4">
          <div>
            <label className="legal-label">Type</label>
            <LegalSelect>
              {communicationTypes.map(type => (
                <option key={type.value} value={type.value}>{type.label}</option>
              ))}
            </LegalSelect>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="legal-label">Date & Time</label>
              <LegalInput type="datetime-local" defaultValue={new Date().toISOString().slice(0, 16)} />
            </div>
            <div>
              <label className="legal-label">Duration (minutes)</label>
              <LegalInput type="number" min="0" placeholder="15" />
            </div>
          </div>

          <div>
            <label className="legal-label">Subject</label>
            <LegalInput placeholder="Brief subject line..." />
          </div>

          <div>
            <label className="legal-label">With (Participants)</label>
            <LegalInput placeholder="Client name, opposing counsel, etc." />
          </div>

          <div>
            <label className="legal-label">Summary / Notes</label>
            <LegalTextarea rows={6} placeholder="Describe what was discussed..." />
          </div>

          <div>
            <label className="legal-label">Sentiment</label>
            <LegalSelect>
              <option value="positive">Positive 😊</option>
              <option value="neutral">Neutral 😐</option>
              <option value="negative">Negative 😟</option>
            </LegalSelect>
          </div>

          <div className="flex justify-end gap-3 pt-4">
            <LegalButton variant="ghost" onClick={() => setShowNewComm(false)}>
              Cancel
            </LegalButton>
            <LegalButton variant="primary">Save Communication</LegalButton>
          </div>
        </div>
      </LegalModal>
    </div>
  );
};
