/**
 * LegalFlow - Client Portal Dashboard
 * Secure client portal for document sharing, payments, and communication
 *
 * Features:
 * - Dashboard overview
 * - Document viewer
 * - Invoice payments
 * - Secure messaging
 */

import React, { useState, useEffect } from 'react';
import {
  FileText,
  CreditCard,
  MessageSquare,
  Download,
  Eye,
  Check,
  AlertCircle,
  Calendar,
  DollarSign,
  Mail,
  Lock,
} from 'lucide-react';
import { apiClient } from '@/lib/apiClient';

// ============================================================================
// TYPES
// ============================================================================

interface PortalDashboardData {
  client: any;
  recentDocuments: any[];
  outstandingInvoices: any[];
  recentMessages: any[];
  stats: {
    totalDocuments: number;
    pendingInvoices: number;
    totalPaid: number;
    unreadMessages: number;
  };
}

// ============================================================================
// COMPONENT
// ============================================================================

export const ClientPortalDashboard: React.FC = () => {
  const [dashboardData, setDashboardData] = useState<PortalDashboardData | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [selectedInvoice, setSelectedInvoice] = useState<any | null>(null);
  const [showMessageComposer, setShowMessageComposer] = useState(false);

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const fetchDashboardData = async () => {
    setIsLoading(true);
    try {
      const response = await apiClient.get<PortalDashboardData>('/api/legal/portal/dashboard');
      setDashboardData(response);
    } catch (error) {
      console.error('Failed to fetch dashboard data:', error);
    } finally {
      setIsLoading(false);
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="text-center">
          <div className="w-16 h-16 border-4 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto mb-4" />
          <p className="text-gray-600">Loading your portal...</p>
        </div>
      </div>
    );
  }

  if (!dashboardData) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="text-center">
          <AlertCircle className="w-16 h-16 text-red-600 mx-auto mb-4" />
          <p className="text-gray-600">Failed to load dashboard data</p>
        </div>
      </div>
    );
  }

  const { client, recentDocuments, outstandingInvoices, recentMessages, stats } = dashboardData;

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold text-gray-900">
                Welcome, {client.firstName} {client.lastName}
              </h1>
              <p className="mt-1 text-gray-600">Client Portal</p>
            </div>
            <div className="flex items-center gap-3">
              <Lock className="w-5 h-5 text-green-600" />
              <span className="text-sm text-green-600 font-medium">Secure Connection</span>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Stats Grid */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
          <StatsCard
            icon={<FileText className="w-6 h-6" />}
            label="Total Documents"
            value={stats.totalDocuments}
            color="blue"
          />
          <StatsCard
            icon={<CreditCard className="w-6 h-6" />}
            label="Pending Invoices"
            value={stats.pendingInvoices}
            color="yellow"
          />
          <StatsCard
            icon={<DollarSign className="w-6 h-6" />}
            label="Total Paid"
            value={`$${stats.totalPaid.toLocaleString()}`}
            color="green"
          />
          <StatsCard
            icon={<MessageSquare className="w-6 h-6" />}
            label="Unread Messages"
            value={stats.unreadMessages}
            color="purple"
          />
        </div>

        {/* Content Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* Recent Documents */}
          <section className="bg-white rounded-lg shadow-sm border border-gray-200">
            <div className="px-6 py-4 border-b border-gray-200">
              <h2 className="text-lg font-semibold text-gray-900">Recent Documents</h2>
            </div>
            <div className="divide-y divide-gray-200">
              {recentDocuments.length === 0 ? (
                <div className="px-6 py-8 text-center text-gray-500">
                  No documents available
                </div>
              ) : (
                recentDocuments.map((document) => (
                  <DocumentItem key={document.id} document={document} />
                ))
              )}
            </div>
          </section>

          {/* Outstanding Invoices */}
          <section className="bg-white rounded-lg shadow-sm border border-gray-200">
            <div className="px-6 py-4 border-b border-gray-200">
              <h2 className="text-lg font-semibold text-gray-900">Outstanding Invoices</h2>
            </div>
            <div className="divide-y divide-gray-200">
              {outstandingInvoices.length === 0 ? (
                <div className="px-6 py-8 text-center text-gray-500">
                  All invoices paid - Thank you!
                </div>
              ) : (
                outstandingInvoices.map((invoice) => (
                  <InvoiceItem
                    key={invoice.id}
                    invoice={invoice}
                    onPay={() => setSelectedInvoice(invoice)}
                  />
                ))
              )}
            </div>
          </section>

          {/* Recent Messages */}
          <section className="bg-white rounded-lg shadow-sm border border-gray-200 lg:col-span-2">
            <div className="px-6 py-4 border-b border-gray-200 flex items-center justify-between">
              <h2 className="text-lg font-semibold text-gray-900">Recent Messages</h2>
              <button
                onClick={() => setShowMessageComposer(true)}
                className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 text-sm font-medium"
              >
                New Message
              </button>
            </div>
            <div className="divide-y divide-gray-200">
              {recentMessages.length === 0 ? (
                <div className="px-6 py-8 text-center text-gray-500">
                  No messages yet
                </div>
              ) : (
                recentMessages.map((message) => (
                  <MessageItem key={message.id} message={message} />
                ))
              )}
            </div>
          </section>
        </div>
      </main>

      {/* Payment Modal */}
      {selectedInvoice && (
        <PaymentModal
          invoice={selectedInvoice}
          onClose={() => setSelectedInvoice(null)}
          onSuccess={() => {
            setSelectedInvoice(null);
            fetchDashboardData();
          }}
        />
      )}

      {/* Message Composer Modal */}
      {showMessageComposer && (
        <MessageComposerModal
          onClose={() => setShowMessageComposer(false)}
          onSuccess={() => {
            setShowMessageComposer(false);
            fetchDashboardData();
          }}
        />
      )}
    </div>
  );
};

// ============================================================================
// STATS CARD
// ============================================================================

interface StatsCardProps {
  icon: React.ReactNode;
  label: string;
  value: number | string;
  color: 'blue' | 'yellow' | 'green' | 'purple';
}

const StatsCard: React.FC<StatsCardProps> = ({ icon, label, value, color }) => {
  const colorClasses = {
    blue: 'bg-blue-50 text-blue-600',
    yellow: 'bg-yellow-50 text-yellow-600',
    green: 'bg-green-50 text-green-600',
    purple: 'bg-purple-50 text-purple-600',
  };

  return (
    <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
      <div className={`w-12 h-12 rounded-lg ${colorClasses[color]} flex items-center justify-center mb-4`}>
        {icon}
      </div>
      <p className="text-sm text-gray-600 mb-1">{label}</p>
      <p className="text-2xl font-bold text-gray-900">{value}</p>
    </div>
  );
};

// ============================================================================
// DOCUMENT ITEM
// ============================================================================

const DocumentItem: React.FC<{ document: any }> = ({ document }) => {
  const handleView = async () => {
    // TODO: Open document viewer
    console.log('View document:', document.id);
  };

  const handleDownload = async () => {
    // TODO: Download document
    console.log('Download document:', document.id);
  };

  return (
    <div className="px-6 py-4 hover:bg-gray-50 transition-colors">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-blue-100 rounded-lg flex items-center justify-center">
            <FileText className="w-5 h-5 text-blue-600" />
          </div>
          <div>
            <h3 className="font-medium text-gray-900">{document.fileName}</h3>
            <p className="text-sm text-gray-500">
              {new Date(document.createdAt).toLocaleDateString()}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={handleView}
            className="p-2 text-gray-600 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
            title="View"
          >
            <Eye className="w-5 h-5" />
          </button>
          <button
            onClick={handleDownload}
            className="p-2 text-gray-600 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
            title="Download"
          >
            <Download className="w-5 h-5" />
          </button>
        </div>
      </div>
    </div>
  );
};

// ============================================================================
// INVOICE ITEM
// ============================================================================

const InvoiceItem: React.FC<{ invoice: any; onPay: () => void }> = ({ invoice, onPay }) => {
  const isOverdue = new Date(invoice.dueDate) < new Date();

  return (
    <div className="px-6 py-4">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="font-medium text-gray-900">Invoice #{invoice.invoiceNumber}</h3>
          <p className="text-sm text-gray-500 mt-1">
            Due: {new Date(invoice.dueDate).toLocaleDateString()}
            {isOverdue && <span className="ml-2 text-red-600 font-medium">(Overdue)</span>}
          </p>
        </div>
        <div className="text-right">
          <p className="text-lg font-bold text-gray-900">${Number(invoice.total).toFixed(2)}</p>
          <button
            onClick={onPay}
            className="mt-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 text-sm font-medium"
          >
            Pay Now
          </button>
        </div>
      </div>
    </div>
  );
};

// ============================================================================
// MESSAGE ITEM
// ============================================================================

const MessageItem: React.FC<{ message: any }> = ({ message }) => {
  const isUnread = !message.read;

  return (
    <div className={`px-6 py-4 ${isUnread ? 'bg-blue-50' : 'hover:bg-gray-50'} transition-colors`}>
      <div className="flex items-start gap-3">
        <div className={`w-2 h-2 rounded-full mt-2 ${isUnread ? 'bg-blue-600' : 'bg-gray-300'}`} />
        <div className="flex-1">
          <h3 className={`font-medium ${isUnread ? 'text-gray-900' : 'text-gray-700'}`}>
            {message.subject}
          </h3>
          <p className="text-sm text-gray-500 mt-1 line-clamp-2">{message.body}</p>
          <p className="text-xs text-gray-400 mt-2">
            {new Date(message.communicationDate).toLocaleDateString()}
          </p>
        </div>
      </div>
    </div>
  );
};

// ============================================================================
// PAYMENT MODAL
// ============================================================================

const PaymentModal: React.FC<{
  invoice: any;
  onClose: () => void;
  onSuccess: () => void;
}> = ({ invoice, onClose, onSuccess }) => {
  const [isProcessing, setIsProcessing] = useState(false);

  const handlePayment = async () => {
    setIsProcessing(true);
    try {
      // TODO: Process payment with Stripe
      await new Promise((resolve) => setTimeout(resolve, 2000));
      onSuccess();
    } catch (error) {
      console.error('Payment failed:', error);
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg shadow-xl max-w-md w-full p-6">
        <h2 className="text-xl font-bold text-gray-900 mb-4">Pay Invoice</h2>
        <div className="mb-6">
          <p className="text-sm text-gray-600 mb-2">Invoice #{invoice.invoiceNumber}</p>
          <p className="text-3xl font-bold text-gray-900">${Number(invoice.total).toFixed(2)}</p>
        </div>

        {/* Payment form would go here */}
        <div className="mb-6">
          <p className="text-sm text-gray-600">Payment processing coming soon...</p>
        </div>

        <div className="flex gap-3">
          <button
            onClick={onClose}
            className="flex-1 px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50"
            disabled={isProcessing}
          >
            Cancel
          </button>
          <button
            onClick={handlePayment}
            className="flex-1 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50"
            disabled={isProcessing}
          >
            {isProcessing ? 'Processing...' : 'Pay Now'}
          </button>
        </div>
      </div>
    </div>
  );
};

// ============================================================================
// MESSAGE COMPOSER MODAL
// ============================================================================

const MessageComposerModal: React.FC<{
  onClose: () => void;
  onSuccess: () => void;
}> = ({ onClose, onSuccess }) => {
  const [subject, setSubject] = useState('');
  const [body, setBody] = useState('');
  const [isSending, setIsSending] = useState(false);

  const handleSend = async () => {
    setIsSending(true);
    try {
      await apiClient.post('/api/legal/portal/messages', { subject, body });
      onSuccess();
    } catch (error) {
      console.error('Failed to send message:', error);
    } finally {
      setIsSending(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg shadow-xl max-w-2xl w-full p-6">
        <h2 className="text-xl font-bold text-gray-900 mb-4">New Message</h2>

        <div className="space-y-4 mb-6">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Subject</label>
            <input
              type="text"
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              placeholder="Enter subject"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Message</label>
            <textarea
              value={body}
              onChange={(e) => setBody(e.target.value)}
              rows={8}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              placeholder="Type your message..."
            />
          </div>
        </div>

        <div className="flex gap-3">
          <button
            onClick={onClose}
            className="flex-1 px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50"
            disabled={isSending}
          >
            Cancel
          </button>
          <button
            onClick={handleSend}
            className="flex-1 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50"
            disabled={isSending || !subject || !body}
          >
            {isSending ? 'Sending...' : 'Send Message'}
          </button>
        </div>
      </div>
    </div>
  );
};

export default ClientPortalDashboard;
