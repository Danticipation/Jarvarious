/**
 * LegalBot.ai - Reports Page
 * Analytics, insights, and custom reports
 */

import React, { useState } from 'react';
import { BarChart3, Download, Calendar, TrendingUp, Users, DollarSign, FileText } from 'lucide-react';
import { LegalButton } from '@/components/legal/ui/LegalButton';
import { LegalCard } from '@/components/legal/ui/LegalCard';
import { LegalMetricsCard } from '@/components/legal/widgets/LegalMetricsCard';
import { LegalChart } from '@/components/legal/widgets/LegalChart';
import { LegalProgressRing } from '@/components/legal/widgets/LegalProgressRing';
import { LegalSelect } from '@/components/legal/ui/LegalSelect';
import { formatCurrency } from '@/lib/legalTheme';

// ============================================================================
// MOCK DATA
// ============================================================================

const monthlyRevenueData = [
  { name: 'Jan', value: 45000 },
  { name: 'Feb', value: 52000 },
  { name: 'Mar', value: 48000 },
  { name: 'Apr', value: 61000 },
  { name: 'May', value: 58000 },
  { name: 'Jun', value: 65000 },
  { name: 'Jul', value: 72000 },
  { name: 'Aug', value: 68000 },
  { name: 'Sep', value: 75000 },
  { name: 'Oct', value: 82000 },
  { name: 'Nov', value: 79000 },
  { name: 'Dec', value: 88000 },
];

const practiceAreaData = [
  { name: 'Litigation', value: 45 },
  { name: 'Corporate', value: 25 },
  { name: 'Real Estate', value: 15 },
  { name: 'Family Law', value: 10 },
  { name: 'Other', value: 5 },
];

const billableVsNonBillable = [
  { name: 'Jan', billable: 120, nonBillable: 25 },
  { name: 'Feb', billable: 135, nonBillable: 30 },
  { name: 'Mar', billable: 125, nonBillable: 28 },
  { name: 'Apr', billable: 150, nonBillable: 32 },
  { name: 'May', billable: 145, nonBillable: 35 },
  { name: 'Jun', billable: 160, nonBillable: 38 },
];

// ============================================================================
// COMPONENT
// ============================================================================

export const ReportsPage: React.FC = () => {
  const [dateRange, setDateRange] = useState('year');

  const totalRevenue = 793000;
  const totalMatters = 48;
  const averageRealization = 92;
  const collectionRate = 88;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-display font-bold text-legal-text-primary">Reports & Analytics</h1>
          <p className="text-legal-text-secondary mt-1">Practice insights and performance metrics</p>
        </div>

        <div className="flex gap-3">
          <LegalSelect
            value={dateRange}
            onChange={e => setDateRange(e.target.value)}
            options={[
              { value: 'month', label: 'This Month' },
              { value: 'quarter', label: 'This Quarter' },
              { value: 'year', label: 'This Year' },
              { value: 'custom', label: 'Custom Range' },
            ]}
            className="w-40"
          />

          <LegalButton variant="secondary" leftIcon={<Download className="w-4 h-4" />}>
            Export Report
          </LegalButton>
        </div>
      </div>

      {/* Key Metrics */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <LegalMetricsCard
          title="Total Revenue"
          value={formatCurrency(totalRevenue)}
          icon={DollarSign}
          variant="premium"
          trend={{
            direction: 'up',
            value: '+15%',
            label: 'vs last year',
          }}
        />

        <LegalMetricsCard
          title="Active Matters"
          value={totalMatters.toString()}
          icon={FileText}
          variant="default"
          trend={{
            direction: 'up',
            value: '+8',
            label: 'this quarter',
          }}
        />

        <LegalMetricsCard
          title="Realization Rate"
          value={`${averageRealization}%`}
          icon={TrendingUp}
          variant="success"
          subtitle="Average across all matters"
        />

        <LegalMetricsCard
          title="Collection Rate"
          value={`${collectionRate}%`}
          icon={Users}
          variant="default"
          subtitle="Of invoiced amounts"
        />
      </div>

      {/* Charts Row 1 */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Monthly Revenue */}
        <LegalCard padding="md">
          <h3 className="text-lg font-semibold text-legal-text-primary mb-4">Monthly Revenue</h3>
          <LegalChart type="area" data={monthlyRevenueData} height={300} />
        </LegalCard>

        {/* Practice Area Distribution */}
        <LegalCard padding="md">
          <h3 className="text-lg font-semibold text-legal-text-primary mb-4">Revenue by Practice Area</h3>
          <LegalChart type="donut" data={practiceAreaData} height={300} showLegend />
        </LegalCard>
      </div>

      {/* Charts Row 2 */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Billable vs Non-Billable */}
        <LegalCard padding="md" className="lg:col-span-2">
          <h3 className="text-lg font-semibold text-legal-text-primary mb-4">Billable vs Non-Billable Hours</h3>
          <LegalChart
            type="bar"
            data={billableVsNonBillable}
            dataKeys={['billable', 'nonBillable']}
            height={300}
            showLegend
          />
        </LegalCard>

        {/* Performance Rings */}
        <LegalCard padding="md">
          <h3 className="text-lg font-semibold text-legal-text-primary mb-4">Performance Metrics</h3>

          <div className="space-y-6">
            <LegalProgressRing
              percentage={averageRealization}
              size={140}
              color="primary"
              label="Realization Rate"
            />

            <LegalProgressRing
              percentage={collectionRate}
              size={140}
              color="gold"
              label="Collection Rate"
            />
          </div>
        </LegalCard>
      </div>

      {/* Matter Profitability */}
      <LegalCard padding="md">
        <h3 className="text-lg font-semibold text-legal-text-primary mb-4">Top Performing Matters</h3>

        <div className="space-y-3">
          {[
            { matter: '2024-0015 - Johnson v. Corp', revenue: 52000, hours: 145, profitMargin: 42 },
            { matter: '2024-0022 - Estate Planning - Smith', revenue: 35000, hours: 95, profitMargin: 38 },
            { matter: '2024-0018 - Real Estate Closing', revenue: 28000, hours: 72, profitMargin: 35 },
          ].map((matter, index) => (
            <div
              key={index}
              className="p-4 bg-legal-surface-elevated rounded-lg border border-legal-border hover:border-legal-primary transition-colors"
            >
              <div className="flex items-center justify-between mb-2">
                <h4 className="text-legal-text-primary font-medium">{matter.matter}</h4>
                <span className="text-legal-gold font-bold">{formatCurrency(matter.revenue)}</span>
              </div>

              <div className="flex items-center gap-4 text-sm text-legal-text-muted">
                <span>{matter.hours} hours</span>
                <span>•</span>
                <span>{matter.profitMargin}% margin</span>
              </div>

              <div className="mt-3">
                <div className="legal-progress">
                  <div
                    className="legal-progress-bar legal-progress-bar-gold"
                    style={{ width: `${matter.profitMargin}%` }}
                  />
                </div>
              </div>
            </div>
          ))}
        </div>
      </LegalCard>
    </div>
  );
};
