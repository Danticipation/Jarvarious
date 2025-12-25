/**
 * LegalFlow - Matter Billing Tab
 * Invoice generation, payment tracking, and billing history
 */

import React, { useState } from 'react';
import { DollarSign, Plus, Send, Download, Eye, CheckCircle, Clock, AlertCircle } from 'lucide-react';
import { LegalButton } from '../ui/LegalButton';
import { LegalCard } from '../ui/LegalCard';
import { LegalBadge } from '../ui/LegalBadge';
import { LegalTable } from '../ui/LegalTable';
import { LegalModal } from '../ui/LegalModal';
import { LegalInput } from '../ui/LegalInput';
import { LegalSelect } from '../ui/LegalSelect';
import { LegalTextarea } from '../ui/LegalTextarea';
import { formatCurrency, formatDate } from '@/lib/legalTheme';

// ============================================================================
// TYPES
// ============================================================================

interface Invoice {
  id: string;
  invoiceNumber: string;
  date: string;
  dueDate: string;
  status: 'draft' | 'sent' | 'viewed' | 'partial' | 'paid' | 'overdue';
  subtotal: number;
  tax: number;
  total: number;
  amountPaid: number;
  amountDue: number;
}

interface Payment {
  id: string;
  date: string;
  amount: number;
  method: 'check' | 'ach' | 'credit-card' | 'wire' | 'trust';
  reference: string;
  invoiceNumber: string;
}

// ============================================================================
// MOCK DATA
// ============================================================================

const mockInvoices: Invoice[] = [
  {
    id: '1',
    invoiceNumber: 'INV-2024-00123',
    date: '2024-11-30',
    dueDate: '2024-12-30',
    status: 'paid',
    subtotal: 3500,
    tax: 0,
    total: 3500,
    amountPaid: 3500,
    amountDue: 0,
  },
  {
    id: '2',
    invoiceNumber: 'INV-2024-00156',
    date: '2024-12-15',
    dueDate: '2025-01-14',
    status: 'sent',
    subtotal: 2750,
    tax: 0,
    total: 2750,
    amountPaid: 0,
    amountDue: 2750,
  },
  {
    id: '3',
    invoiceNumber: 'INV-2024-00189',
    date: '2024-12-20',
    dueDate: '2025-01-19',
    status: 'draft',
    subtotal: 1575,
    tax: 0,
    total: 1575,
    amountPaid: 0,
    amountDue: 1575,
  },
];

const mockPayments: Payment[] = [
  {
    id: '1',
    date: '2024-12-10',
    amount: 3500,
    method: 'check',
    reference: 'Check #1234',
    invoiceNumber: 'INV-2024-00123',
  },
];

// ============================================================================
// COMPONENT
// ============================================================================

export const BillingTab: React.FC = () => {
  const [showNewInvoice, setShowNewInvoice] = useState(false);
  const [showPayment, setShowPayment] = useState(false);
  const [selectedInvoice, setSelectedInvoice] = useState<Invoice | null>(null);

  const getStatusInfo = (status: Invoice['status']) => {
    const statusMap = {
      draft: { label: 'Draft', variant: 'default' as const, icon: <AlertCircle className="w-3 h-3" /> },
      sent: { label: 'Sent', variant: 'primary' as const, icon: <Send className="w-3 h-3" /> },
      viewed: { label: 'Viewed', variant: 'primary' as const, icon: <Eye className="w-3 h-3" /> },
      partial: { label: 'Partial', variant: 'warning' as const, icon: <Clock className="w-3 h-3" /> },
      paid: { label: 'Paid', variant: 'success' as const, icon: <CheckCircle className="w-3 h-3" /> },
      overdue: { label: 'Overdue', variant: 'danger' as const, icon: <AlertCircle className="w-3 h-3" /> },
    };
    return statusMap[status];
  };

  // Calculate totals
  const totalBilled = mockInvoices.reduce((sum, inv) => sum + inv.total, 0);
  const totalPaid = mockInvoices.reduce((sum, inv) => sum + inv.amountPaid, 0);
  const totalOutstanding = mockInvoices.reduce((sum, inv) => sum + inv.amountDue, 0);

  const invoiceColumns = [
    {
      key: 'invoiceNumber',
      header: 'Invoice #',
      render: (inv: Invoice) => (
        <span className="text-sm font-mono text-legal-primary font-semibold">{inv.invoiceNumber}</span>
      ),
    },
    {
      key: 'date',
      header: 'Date',
      render: (inv: Invoice) => <span className="text-sm text-legal-text-primary">{formatDate(inv.date)}</span>,
    },
    {
      key: 'dueDate',
      header: 'Due Date',
      render: (inv: Invoice) => <span className="text-sm text-legal-text-secondary">{formatDate(inv.dueDate)}</span>,
    },
    {
      key: 'total',
      header: 'Total',
      render: (inv: Invoice) => (
        <span className="text-sm font-semibold text-legal-text-primary">{formatCurrency(inv.total)}</span>
      ),
    },
    {
      key: 'amountPaid',
      header: 'Paid',
      render: (inv: Invoice) => (
        <span className="text-sm text-green-400">{formatCurrency(inv.amountPaid)}</span>
      ),
    },
    {
      key: 'amountDue',
      header: 'Due',
      render: (inv: Invoice) => (
        <span className="text-sm font-semibold text-amber-400">{formatCurrency(inv.amountDue)}</span>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      render: (inv: Invoice) => {
        const statusInfo = getStatusInfo(inv.status);
        return (
          <LegalBadge variant={statusInfo.variant} size="sm">
            {statusInfo.icon}
            {statusInfo.label}
          </LegalBadge>
        );
      },
    },
    {
      key: 'actions',
      header: 'Actions',
      render: (inv: Invoice) => (
        <div className="flex items-center gap-2">
          <button
            className="p-1 hover:bg-legal-surface-elevated rounded transition-colors"
            aria-label="View invoice"
            onClick={() => setSelectedInvoice(inv)}
          >
            <Eye className="w-4 h-4 text-legal-primary" />
          </button>
          <button
            className="p-1 hover:bg-legal-surface-elevated rounded transition-colors"
            aria-label="Download PDF"
          >
            <Download className="w-4 h-4 text-legal-text-secondary" />
          </button>
          {inv.status === 'draft' && (
            <button
              className="p-1 hover:bg-legal-surface-elevated rounded transition-colors"
              aria-label="Send invoice"
            >
              <Send className="w-4 h-4 text-green-400" />
            </button>
          )}
          {inv.amountDue > 0 && (
            <button
              className="p-1 hover:bg-legal-surface-elevated rounded transition-colors"
              aria-label="Record payment"
              onClick={() => {
                setSelectedInvoice(inv);
                setShowPayment(true);
              }}
            >
              <DollarSign className="w-4 h-4 text-legal-gold" />
            </button>
          )}
        </div>
      ),
    },
  ];

  const paymentColumns = [
    {
      key: 'date',
      header: 'Date',
      render: (pmt: Payment) => <span className="text-sm text-legal-text-primary">{formatDate(pmt.date)}</span>,
    },
    {
      key: 'amount',
      header: 'Amount',
      render: (pmt: Payment) => (
        <span className="text-sm font-semibold text-green-400">{formatCurrency(pmt.amount)}</span>
      ),
    },
    {
      key: 'method',
      header: 'Method',
      render: (pmt: Payment) => (
        <LegalBadge variant="ghost" size="sm">
          {pmt.method.replace('-', ' ').toUpperCase()}
        </LegalBadge>
      ),
    },
    {
      key: 'reference',
      header: 'Reference',
      render: (pmt: Payment) => <span className="text-sm text-legal-text-secondary">{pmt.reference}</span>,
    },
    {
      key: 'invoiceNumber',
      header: 'Invoice',
      render: (pmt: Payment) => <span className="text-sm font-mono text-legal-primary">{pmt.invoiceNumber}</span>,
    },
  ];

  return (
    <div className="space-y-6">
      {/* Summary Cards */}
      <div className="grid grid-cols-3 gap-4">
        <LegalCard variant="premium" padding="md">
          <div className="text-center">
            <p className="text-sm text-legal-text-muted mb-2">Total Billed</p>
            <p className="text-4xl font-bold text-legal-text-primary mb-1">{formatCurrency(totalBilled)}</p>
            <p className="text-xs text-legal-text-muted">{mockInvoices.length} invoices</p>
          </div>
        </LegalCard>

        <LegalCard variant="success" padding="md">
          <div className="text-center">
            <p className="text-sm text-legal-text-muted mb-2">Total Paid</p>
            <p className="text-4xl font-bold text-green-400 mb-1">{formatCurrency(totalPaid)}</p>
            <p className="text-xs text-legal-text-muted">{mockPayments.length} payments</p>
          </div>
        </LegalCard>

        <LegalCard variant="danger" padding="md">
          <div className="text-center">
            <p className="text-sm text-legal-text-muted mb-2">Outstanding</p>
            <p className="text-4xl font-bold text-amber-400 mb-1">{formatCurrency(totalOutstanding)}</p>
            <p className="text-xs text-legal-text-muted">
              {mockInvoices.filter((i) => i.amountDue > 0).length} unpaid
            </p>
          </div>
        </LegalCard>
      </div>

      {/* Invoices */}
      <LegalCard padding="none">
        <div className="p-4 border-b border-legal-border flex items-center justify-between">
          <h3 className="text-lg font-semibold text-legal-text-primary">Invoices</h3>
          <LegalButton variant="primary" size="sm" leftIcon={<Plus className="w-4 h-4" />} onClick={() => setShowNewInvoice(true)}>
            Create Invoice
          </LegalButton>
        </div>
        <LegalTable columns={invoiceColumns} data={mockInvoices} />
      </LegalCard>

      {/* Payment History */}
      <LegalCard padding="none">
        <div className="p-4 border-b border-legal-border">
          <h3 className="text-lg font-semibold text-legal-text-primary">Payment History</h3>
        </div>
        <LegalTable columns={paymentColumns} data={mockPayments} />
      </LegalCard>

      {/* New Invoice Modal */}
      <LegalModal
        isOpen={showNewInvoice}
        onClose={() => setShowNewInvoice(false)}
        title="Create Invoice"
        size="lg"
      >
        <div className="space-y-4">
          <div className="p-4 rounded-lg bg-blue-950/50 border border-blue-500/30">
            <p className="text-sm text-blue-200">
              This will generate an invoice from all unbilled time entries for this matter.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="legal-label">Invoice Date</label>
              <LegalInput type="date" defaultValue={new Date().toISOString().split('T')[0]} />
            </div>
            <div>
              <label className="legal-label">Due Date</label>
              <LegalInput
                type="date"
                defaultValue={new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0]}
              />
            </div>
          </div>

          <div>
            <label className="legal-label">Payment Terms</label>
            <LegalSelect>
              <option>Net 30</option>
              <option>Net 15</option>
              <option>Due on Receipt</option>
              <option>Net 60</option>
            </LegalSelect>
          </div>

          <div>
            <label className="legal-label">Notes (Optional)</label>
            <LegalTextarea rows={3} placeholder="Add any special instructions or notes..." />
          </div>

          <div className="pt-4 border-t border-legal-border">
            <div className="flex justify-between items-center mb-2">
              <span className="text-sm text-legal-text-muted">Unbilled Time</span>
              <span className="text-sm font-semibold text-legal-text-primary">{formatCurrency(2750)}</span>
            </div>
            <div className="flex justify-between items-center mb-2">
              <span className="text-sm text-legal-text-muted">Tax (0%)</span>
              <span className="text-sm font-semibold text-legal-text-primary">{formatCurrency(0)}</span>
            </div>
            <div className="flex justify-between items-center pt-2 border-t border-legal-border">
              <span className="text-base font-semibold text-legal-text-primary">Total</span>
              <span className="text-2xl font-bold text-legal-gold">{formatCurrency(2750)}</span>
            </div>
          </div>

          <div className="flex justify-end gap-3 pt-4">
            <LegalButton variant="ghost" onClick={() => setShowNewInvoice(false)}>
              Cancel
            </LegalButton>
            <LegalButton variant="secondary">Save as Draft</LegalButton>
            <LegalButton variant="primary" leftIcon={<Send className="w-4 h-4" />}>
              Create & Send
            </LegalButton>
          </div>
        </div>
      </LegalModal>

      {/* Record Payment Modal */}
      <LegalModal
        isOpen={showPayment}
        onClose={() => {
          setShowPayment(false);
          setSelectedInvoice(null);
        }}
        title="Record Payment"
        size="md"
      >
        <div className="space-y-4">
          {selectedInvoice && (
            <>
              <div className="p-4 rounded-lg bg-legal-surface-elevated border border-legal-border">
                <div className="flex justify-between items-center mb-2">
                  <span className="text-sm text-legal-text-muted">Invoice</span>
                  <span className="text-sm font-mono text-legal-primary">{selectedInvoice.invoiceNumber}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-sm text-legal-text-muted">Amount Due</span>
                  <span className="text-lg font-bold text-amber-400">{formatCurrency(selectedInvoice.amountDue)}</span>
                </div>
              </div>

              <div>
                <label className="legal-label">Payment Date</label>
                <LegalInput type="date" defaultValue={new Date().toISOString().split('T')[0]} />
              </div>

              <div>
                <label className="legal-label">Amount</label>
                <LegalInput
                  type="number"
                  step="0.01"
                  min="0"
                  max={selectedInvoice.amountDue}
                  defaultValue={selectedInvoice.amountDue}
                />
              </div>

              <div>
                <label className="legal-label">Payment Method</label>
                <LegalSelect>
                  <option value="check">Check</option>
                  <option value="ach">ACH/Bank Transfer</option>
                  <option value="credit-card">Credit Card</option>
                  <option value="wire">Wire Transfer</option>
                  <option value="trust">Trust Account</option>
                </LegalSelect>
              </div>

              <div>
                <label className="legal-label">Reference/Check Number</label>
                <LegalInput placeholder="e.g., Check #1234" />
              </div>

              <div>
                <label className="legal-label">Notes (Optional)</label>
                <LegalTextarea rows={2} placeholder="Add any notes about this payment..." />
              </div>

              <div className="flex justify-end gap-3 pt-4">
                <LegalButton
                  variant="ghost"
                  onClick={() => {
                    setShowPayment(false);
                    setSelectedInvoice(null);
                  }}
                >
                  Cancel
                </LegalButton>
                <LegalButton variant="primary">Record Payment</LegalButton>
              </div>
            </>
          )}
        </div>
      </LegalModal>
    </div>
  );
};
