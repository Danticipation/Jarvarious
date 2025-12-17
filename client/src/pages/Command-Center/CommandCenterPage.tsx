import { useQuery } from "@tanstack/react-query";
import { KpiCard } from "@/components/ui/kpi-card";
import type { KpiMetric } from "@shared/schema";
import VoicePerformanceCard from "./cards/VoicePerformanceCard";
import SmartSpendCard from "./cards/SmartSpendCard";
import BotalyticsCard from "./cards/BotalyticsCard";
import AIAvatarOverlayCard from "../ui/cards/AIAvatarOverlayCard";
import CallSentimentLogCard from "../ui/cards/CallSentimentLogCard";
import { useState } from "react";
import { RAGModal } from "../modals/RAGModal";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import CallLogsCard from "./cards/CallLogsCard";
import ComplianceChecklistCard from "./cards/ComplianceChecklistCard";
import FollowUpRemindersCard from "./cards/FollowUpRemindersCard";
import LeadQualifierCard from "./cards/LeadQualifierCard";
import PDFQuoteGeneratorCard from "./cards/PDFQuoteGeneratorCard";
import PredictiveAnalyticsCard from "./cards/PredictiveAnalyticsCard";
import SlackAlertsCard from "./cards/SlackAlertsCard";
import SmartQuotingCard from "./cards/SmartQuotingCard";
import SmartCalendarCard from "../ui/cards/SmartCalendarCard";
import VoiceStudioCard       from "@/components/cards/VoiceStudioCard";
import RAGKnowledgeCard      from "@/components/cards/RAGKnowledgeCard";
import CallsCompletedCard    from "@/components/cards/CallsCompletedCard";
import MissedCallLogCard     from "@/components/cards/MissedCallLogCard";
import MonthlyRevenueCard    from "@/components/cards/MonthlyRevenueCard";
import CRMHealthCheckCard    from "@/components/cards/CRMHealthCheckCard";
import PipelineCallsModal    from "@/components/modals/PipelineCallsModal";
import ManualDialerModal     from "@/components/modals/ManualDialerModal";
import SubmitTicketModal     from "@/components/modals/SubmitTicketModal";
import ContentCreatorModal   from "@/components/modals/ContentCreatorModal";
import SalesOrderModal       from "@/components/modals/SalesOrderModal";
import SmartQuotingModal     from "@/components/modals/SmartQuotingModal";
import SmartSchedulerModal   from "@/components/modals/SmartSchedulerModal";
import SlackMonitorModal     from "@/components/modals/SlackMonitorModal";
import GenerateSocialContent from "@/backend/generate_social_content";


interface AnalyticsDashboardProps {
  onChatClick?: () => void;
}

export default function AnalyticsDashboard({ onChatClick }: AnalyticsDashboardProps) {
  const [ragModalOpen, setRagModalOpen] = useState(false);
  
  const { data: allMetrics = [] } = useQuery<KpiMetric[]>({
    queryKey: ['/api/kpi-metrics'],
  });

  // Group metrics by category
  const metricsByCategory = allMetrics.reduce((acc, metric) => {
    if (!acc[metric.category]) {
      acc[metric.category] = [];
    }
    acc[metric.category].push(metric);
    return acc;
  }, {} as Record<string, KpiMetric[]>);

  const formatMetricsForCard = (metrics: KpiMetric[]) => {
    return metrics.map(metric => ({
      label: metric.name,
      value: metric.value,
      color: metric.color as 'lime' | 'pink' | 'yellow' | 'orange' | 'purple'
    }));
  };

  return (
    <section className="mb-8 w-full px-6">
      <h2 className="text-2xl font-bold mb-6 text-white text-center">Analytics Dashboard</h2>
      
      {/* Core Performance Metrics */}
      <div className="mb-8">
        <h3 className="text-lg font-semibold mb-4 text-white flex items-center justify-center">
          <i className="fas fa-chart-line text-yobot-blue mr-2"></i>Core Performance Metrics
        </h3>
        <div className="grid grid-cols-2 gap-6 mb-6">
          <div className="analytics-card-container-large">
            <SmartSpendCard />
          </div>
          <div className="analytics-card-container-large">
            <BotalyticsCard />
          </div>
        </div>
        
        <div className="grid grid-cols-3 gap-6 mb-6">
          <div className="analytics-card-container">
            <VoicePerformanceCard />
          </div>
          <div className="analytics-card-container">
            <CallLogsCard />
          </div>
          <div className="analytics-card-container">
            <AIAvatarOverlayCard onChatClick={onChatClick} />
          </div>
        </div>
        
        <div className="grid grid-cols-3 gap-6 mb-6">
          <div className="analytics-card-container-tall">
            <Card 
              className="yobot-card rounded-2xl p-6 glow-thick border-bottom-lime h-full cursor-pointer"
              onClick={() => setRagModalOpen(true)}
            >
              <CardHeader className="pb-3">
                <CardTitle className="text-sm font-semibold text-white flex items-center">
                  <i className="fas fa-brain text-yobot-blue mr-2"></i>
                  <span className="card-title-with-underline">🧠 RAG Knowledge Center</span>
                </CardTitle>
              </CardHeader>
              <CardContent className="pt-0 pb-4 flex-1 flex flex-col h-full overflow-hidden justify-between">
                <div className="space-y-4 flex-1">
                  <div className="mb-4">
                    <p className="text-sm text-gray-300 mb-2">📚 Documents Indexed</p>
                    <p className="text-xl font-semibold text-cyan-400 mb-2">1,247</p>
                    <Progress value={85} className="h-2" />
                  </div>
                  <div className="mb-4">
                    <p className="text-sm text-gray-300 mb-2">🔍 Search Accuracy</p>
                    <p className="text-xl font-semibold text-cyan-400 mb-2">94.2%</p>
                    <Progress value={94} className="h-2" />
                  </div>
                  <div className="mb-4">
                    <p className="text-sm text-gray-300 mb-2">⚡ Query Response</p>
                    <p className="text-xl font-semibold text-cyan-400 mb-2">0.8s</p>
                    <Progress value={75} className="h-2" />
                  </div>
                  <div className="mb-4">
                    <p className="text-sm text-gray-300 mb-2">🎯 Relevance Score</p>
                    <p className="text-xl font-semibold text-cyan-400 mb-2">96.8%</p>
                    <Progress value={97} className="h-2" />
                  </div>
                  <div className="mb-6">
                    <p className="text-sm text-gray-300 mb-2">📈 Usage Growth</p>
                    <p className="text-xl font-semibold text-cyan-400 mb-2">+23.4%</p>
                    <Progress value={65} className="h-2" />
                  </div>
                </div>
                
                {/* Knowledge Source Distribution */}
                <div className="pt-4 border-t border-gray-700 space-y-3">
                  <div className="flex justify-between items-center">
                    <div className="text-sm text-gray-400">Knowledge Sources</div>
                    <div className="flex gap-4 text-sm">
                      <div className="flex items-center gap-2">
                        <div className="w-3 h-3 bg-green-500 rounded-full"></div>
                        <span className="text-gray-400">Docs: 847</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <div className="w-3 h-3 bg-blue-500 rounded-full"></div>
                        <span className="text-gray-400">API: 400</span>
                      </div>
                    </div>
                  </div>
                </div>
                
                {/* Status Indicator */}
                <div className="flex justify-between items-center pt-3">
                  <div className="flex items-center gap-2">
                    <div className="w-3 h-3 bg-green-500 rounded-full animate-pulse"></div>
                    <span className="text-sm text-gray-400">AI Active</span>
                  </div>
                  <span className="text-sm text-gray-400">Click to explore</span>
                </div>
              </CardContent>
            </Card>
          </div>
          <div className="analytics-card-container-tall">
            <CallSentimentLogCard />
          </div>
          <div className="analytics-card-container-tall">
            <SmartQuotingCard />
          </div>
        </div>
        
        <div className="grid grid-cols-2 gap-6 mb-6">
          <div className="analytics-card-container">
            <SlackAlertsCard />
          </div>
          <div className="analytics-card-container">
            <ComplianceChecklistCard />
          </div>
        </div>
      </div>

      {/* Predictive Analytics Section */}
      <div className="kpi-group mb-8">
        <h3 className="kpi-title neon-text text-center">
          <span className="mr-2">📈</span>
          Predictive Analytics
        </h3>
        <div className="grid grid-cols-3 gap-6 mb-6">
          <div className="analytics-card-container">
            <KpiCard
              title="📅 Revenue Forecast"
              icon="fas fa-chart-line"
              borderColor="pink"
              className="h-full"
              metrics={[
                { label: 'Q1 Forecast', value: '$125,000', color: 'pink', progress: 85, trend: '+8%' },
                { label: 'Q2 Projection', value: '$142,000', color: 'lime', progress: 92, trend: '+12%' },
                { label: 'YoY Growth', value: '+28%', color: 'yellow', progress: 78, trend: '+5%' },
                { label: 'Confidence', value: '94%', color: 'orange', progress: 94, trend: '+2%' },
                { label: 'Risk Factor', value: 'Low', color: 'purple', progress: 25, trend: 'Stable' },
              ]}
            />
          </div>
          <div className="analytics-card-container">
            <KpiCard
              title="📉 Projected Churn"
              icon="fas fa-arrow-down"
              borderColor="yellow"
              className="h-full"
              metrics={[
                { label: 'Current Churn', value: '12%', color: 'purple', progress: 12, trend: '-2%' },
                { label: 'Predicted Churn', value: '8.5%', color: 'orange', progress: 8, trend: '-3.5%' },
                { label: 'At-Risk Accounts', value: '24', color: 'pink', progress: 48, trend: '-6' },
                { label: 'Retention Rate', value: '88%', color: 'lime', progress: 88, trend: '+4%' },
                { label: 'Intervention Success', value: '76%', color: 'yellow', progress: 76, trend: '+8%' },
              ]}
            />
          </div>
          <div className="analytics-card-container">
            <KpiCard
              title="📈 Growth Trajectory"
              icon="fas fa-arrow-up"
              borderColor="lime"
              className="h-full"
              metrics={[
                { label: 'Monthly Growth', value: '+34%', color: 'lime', progress: 84, trend: '+6%' },
                { label: 'User Acquisition', value: '+127', color: 'pink', progress: 67, trend: '+23' },
                { label: 'Revenue Growth', value: '+42%', color: 'yellow', progress: 82, trend: '+8%' },
                { label: 'Market Expansion', value: '+18%', color: 'orange', progress: 68, trend: '+5%' },
                { label: 'Efficiency Gain', value: '+56%', color: 'purple', progress: 89, trend: '+12%' },
              ]}
            />
          </div>
        </div>
        
        <div className="grid grid-cols-3 gap-6">
          <div className="analytics-card-container">
            <KpiCard
              title="🧠 Behavior Forecast"
              icon="fas fa-brain"
              borderColor="yellow"
              className="h-full"
              metrics={[
                { label: 'Prediction Accuracy', value: '92%', color: 'yellow', progress: 92, trend: '+2.1%' },
                { label: 'Behavior Patterns', value: '156', color: 'lime', progress: 78, trend: '+12' },
                { label: 'Trend Analysis', value: '98.2%', color: 'pink', progress: 98, trend: '+0.8%' },
                { label: 'Future Actions', value: '89%', color: 'orange', progress: 89, trend: '+3.2%' },
                { label: 'Model Confidence', value: '94.7%', color: 'purple', progress: 95, trend: '+1.1%' },
              ]}
            />
          </div>
          <div className="analytics-card-container">
            <KpiCard
              title="🧲 AI Deal Prediction"
              icon="fas fa-bullseye"
              borderColor="orange"
              className="h-full"
              metrics={[
                { label: 'Deal Confidence', value: '87%', color: 'orange', progress: 87, trend: '+5%' },
                { label: 'Win Probability', value: '73%', color: 'lime', progress: 73, trend: '+8%' },
                { label: 'Pipeline Value', value: '$89K', color: 'pink', progress: 67, trend: '+12K' },
                { label: 'Close Timeline', value: '14d', color: 'yellow', progress: 85, trend: '-2d' },
                { label: 'Risk Assessment', value: 'Low', color: 'purple', progress: 92, trend: 'Stable' },
              ]}
            />
          </div>
          <div className="analytics-card-container">
            <PredictiveAnalyticsCard />
          </div>
        </div>
      </div>

      {/* Business Intelligence & Automation */}
      <div className="mb-8">
        <h3 className="text-lg font-semibold mb-4 text-white flex items-center justify-center">
          <i className="fas fa-brain text-yobot-blue mr-2"></i>Business Intelligence & Automation
        </h3>
        <div className="grid grid-cols-3 gap-6">
          <div className="analytics-card-container">
            <ComplianceChecklistCard />
          </div>
          <div className="analytics-card-container">
            <FollowUpRemindersCard />  
          </div>
          <div className="analytics-card-container">
            <LeadQualifierCard />
          </div>
        </div>
      </div>

      {/* Production Tools & Integrations */}
      <div className="mb-8">
        <h3 className="text-lg font-semibold mb-4 text-white flex items-center justify-center">
          <i className="fas fa-tools text-yobot-blue mr-2"></i>Production Tools & Integrations
        </h3>
        <div className="grid grid-cols-3 gap-6">
          <div className="analytics-card-container">
            <SlackAlertsCard />
          </div>
          <div className="analytics-card-container">
            <PDFQuoteGeneratorCard />
          </div>
          <div className="analytics-card-container">
            <KpiCard
              title="🔧 API Integration Hub"
              icon="fas fa-plug"
              borderColor="blue"
              className="h-full"
              metrics={[
                { label: 'Active APIs', value: '24', color: 'lime', progress: 96, trend: '+2' },
                { label: 'Uptime', value: '99.7%', color: 'pink', progress: 99, trend: '+0.2%' },
                { label: 'Requests/min', value: '1,247', color: 'yellow', progress: 75, trend: '+156' },
                { label: 'Error Rate', value: '0.03%', color: 'orange', progress: 97, trend: '-0.01%' },
                { label: 'Avg Response', value: '145ms', color: 'purple', progress: 88, trend: '-12ms' },
              ]}
            />
          </div>
          
          {/* Keep legacy sentiment data if available */}
          {metricsByCategory.sentiment && (
            <div className="analytics-card-container">
              <KpiCard
                title="📊 Sentiment Analysis"
                icon="fas fa-smile"
                borderColor="lime"
                className="h-full"
                metrics={formatMetricsForCard(metricsByCategory.sentiment)}
              />
            </div>
          )}
        </div>
      </div>

      {/* AI Logic & Learning Section */}
      <div className="mb-8">
        <h3 className="text-lg font-semibold mb-4 text-white flex items-center justify-center">
          <i className="fas fa-brain text-yobot-blue mr-2"></i>AI Logic & Learning
        </h3>
        <div className="grid grid-cols-3 gap-6 mb-6">
          <div className="analytics-card-container">
            <KpiCard
              title="RAG Insights"
              icon="fas fa-search"
              borderColor="lime"
              className="h-full"
              metrics={[
                { label: 'Queries', value: '2,341', color: 'lime', progress: 85, trend: '+341' },
                { label: 'Accuracy', value: '96.8%', color: 'pink', progress: 97, trend: '+1.2%' },
                { label: 'Avg Response', value: '0.8s', color: 'yellow', progress: 92, trend: '-0.1s' },
                { label: 'Knowledge Base', value: '15.2K', color: 'orange', progress: 76, trend: '+1.2K' },
                { label: 'Relevance', value: '94.3%', color: 'purple', progress: 94, trend: '+0.8%' },
              ]}
            />
          </div>
          <div className="analytics-card-container">
            <KpiCard
              title="Personality Pack"
              icon="fas fa-masks-theater"
              borderColor="pink"
              className="h-full"
              metrics={[
                { label: 'Active Personas', value: '7', color: 'lime', progress: 78, trend: '+2' },
                { label: 'Engagement', value: '89.2%', color: 'pink', progress: 89, trend: '+3.1%' },
                { label: 'Adaptation', value: '92.7%', color: 'yellow', progress: 93, trend: '+1.5%' },
                { label: 'Satisfaction', value: '8.4/10', color: 'orange', progress: 84, trend: '+0.3' },
                { label: 'Learning Rate', value: '+5.2%', color: 'purple', progress: 78, trend: '+0.8%' },
              ]}
            />
          </div>
          <div className="analytics-card-container">
            <KpiCard
              title="🤖 Neural Network Engine"
              icon="fas fa-project-diagram"
              borderColor="purple"
              className="h-full"
              metrics={[
                { label: 'Model Accuracy', value: '96.8%', color: 'lime', progress: 97, trend: '+1.2%' },
                { label: 'Training Speed', value: '2.4x', color: 'pink', progress: 80, trend: '+0.3x' },
                { label: 'Inference Time', value: '12ms', color: 'yellow', progress: 88, trend: '-2ms' },
                { label: 'GPU Utilization', value: '87.3%', color: 'orange', progress: 87, trend: '+3.1%' },
                { label: 'Memory Usage', value: '4.2GB', color: 'purple', progress: 70, trend: '+0.2GB' },
              ]}
            />
          </div>
        </div>
        
        <div className="grid grid-cols-3 gap-6">
          <div className="analytics-card-container">
            <KpiCard
              title="🧠 Machine Learning Ops"
              icon="fas fa-cogs"
              borderColor="orange"
              className="h-full"
              metrics={[
                { label: 'Models Deployed', value: '17', color: 'lime', progress: 68, trend: '+2' },
                { label: 'Training Jobs', value: '8', color: 'pink', progress: 32, trend: '+1' },
                { label: 'Data Pipeline', value: '99.2%', color: 'yellow', progress: 99, trend: '+0.5%' },
                { label: 'A/B Tests Active', value: '5', color: 'orange', progress: 50, trend: '+1' },
                { label: 'Auto-scaling', value: 'On', color: 'purple', progress: 100, trend: 'Active' },
              ]}
            />
          </div>
          <div className="analytics-card-container">
            <KpiCard
              title="🔬 Deep Learning Lab"
              icon="fas fa-flask"
              borderColor="yellow"
              className="h-full"
              metrics={[
                { label: 'Experiments', value: '142', color: 'lime', progress: 71, trend: '+12' },
                { label: 'Success Rate', value: '78.4%', color: 'pink', progress: 78, trend: '+2.3%' },
                { label: 'Hyperparameters', value: '1,247', color: 'yellow', progress: 83, trend: '+47' },
                { label: 'Convergence', value: '94.1%', color: 'orange', progress: 94, trend: '+1.2%' },
                { label: 'Optimization', value: '+23%', color: 'purple', progress: 77, trend: '+3%' },
              ]}
            />
          </div>
          <div className="analytics-card-container">
            <KpiCard
              title="🎯 Reinforcement Learning"
              icon="fas fa-bullseye"
              borderColor="pink"
              className="h-full"
              metrics={[
                { label: 'Agents Active', value: '12', color: 'lime', progress: 48, trend: '+2' },
                { label: 'Reward Score', value: '847', color: 'pink', progress: 85, trend: '+47' },
                { label: 'Episodes', value: '15.2K', color: 'yellow', progress: 76, trend: '+1.2K' },
                { label: 'Learning Rate', value: '0.001', color: 'orange', progress: 67, trend: 'Stable' },
                { label: 'Exploration', value: '23.7%', color: 'purple', progress: 24, trend: '+2.1%' },
              ]}
            />
          </div>
        </div>
      </div>

      {/* Sales Intelligence Section */}
      <div className="mb-8">
        <h3 className="text-lg font-semibold mb-4 text-white flex items-center">
          <i className="fas fa-chart-line text-yobot-blue mr-2"></i>Sales Intelligence
        </h3>
        <div className="grid grid-cols-3 gap-6 mb-6">
          <div className="analytics-card-container">
            <KpiCard
              title="Predictive Analytics"
              icon="fas fa-crystal-ball"
              borderColor="lime"
              className="h-full"
              metrics={[
                { label: 'Next Month', value: '$127K', color: 'lime', progress: 85, trend: '+$12K' },
                { label: 'Probability', value: '87.3%', color: 'pink', progress: 87, trend: '+3.2%' },
                { label: 'Growth', value: '+18.2%', color: 'yellow', progress: 73, trend: '+2.1%' },
                { label: 'Risk Score', value: 'Low', color: 'orange', progress: 15, trend: 'Stable' },
                { label: 'Confidence', value: '94.1%', color: 'purple', progress: 94, trend: '+1.5%' },
              ]}
            />
          </div>
          <div className="analytics-card-container">
            <KpiCard
              title="Follow Up Tracker"
              icon="fas fa-clock"
              borderColor="pink"
              className="h-full"
              metrics={[
                { label: 'Due Today', value: '17', color: 'lime', progress: 68, trend: '+3' },
                { label: 'Overdue', value: '3', color: 'pink', progress: 12, trend: '-2' },
                { label: 'This Week', value: '42', color: 'yellow', progress: 84, trend: '+8' },
                { label: 'Completion', value: '89.2%', color: 'orange', progress: 89, trend: '+2.1%' },
                { label: 'Avg Response', value: '1.8d', color: 'purple', progress: 72, trend: '-0.2d' },
              ]}
            />
          </div>
          <div className="analytics-card-container">
            <KpiCard
              title="Lead Qualification"
              icon="fas fa-filter"
              borderColor="yellow"
              className="h-full"
              metrics={[
                { label: 'Hot Leads', value: '34', color: 'lime', progress: 68, trend: '+7' },
                { label: 'Warm Leads', value: '67', color: 'pink', progress: 67, trend: '+12' },
                { label: 'Cold Leads', value: '123', color: 'yellow', progress: 49, trend: '+18' },
                { label: 'Qualification Rate', value: '42.8%', color: 'orange', progress: 43, trend: '+3.1%' },
                { label: 'Conversion', value: '18.7%', color: 'purple', progress: 19, trend: '+2.3%' },
              ]}
            />
          </div>
        </div>
        
        <div className="grid grid-cols-3 gap-6">
          <div className="analytics-card-container">
            <KpiCard
              title="ROI Tracking"
              icon="fas fa-percentage"
              borderColor="orange"
              className="h-full"
              metrics={[
                { label: 'Total ROI', value: '347%', color: 'lime', progress: 87, trend: '+23%' },
                { label: 'Monthly', value: '28.9%', color: 'pink', progress: 72, trend: '+4.2%' },
                { label: 'Ad Spend', value: '$12.4K', color: 'yellow', progress: 62, trend: '+$1.2K' },
                { label: 'Revenue', value: '$43.1K', color: 'orange', progress: 86, trend: '+$5.2K' },
                { label: 'Cost Per Lead', value: '$47', color: 'purple', progress: 53, trend: '-$3' },
              ]}
            />
          </div>
          <div className="analytics-card-container">
            {metricsByCategory.deals ? (
              <KpiCard
                title="Deals Closed"
                icon="fas fa-handshake"
                borderColor="purple"
                className="h-full"
                metrics={formatMetricsForCard(metricsByCategory.deals)}
              />
            ) : (
              <KpiCard
                title="Deals Closed"
                icon="fas fa-handshake"
                borderColor="purple"
                className="h-full"
                metrics={[
                  { label: 'This Month', value: '47', color: 'lime', progress: 78, trend: '+8' },
                  { label: 'This Quarter', value: '142', color: 'pink', progress: 71, trend: '+23' },
                  { label: 'Win Rate', value: '73.2%', color: 'yellow', progress: 73, trend: '+4.1%' },
                  { label: 'Avg Deal Size', value: '$12.4K', color: 'orange', progress: 62, trend: '+$1.2K' },
                  { label: 'Pipeline Value', value: '$234K', color: 'purple', progress: 78, trend: '+$34K' },
                ]}
              />
            )}
          </div>
          <div className="analytics-card-container">
            <KpiCard
              title="Sales Performance"
              icon="fas fa-trophy"
              borderColor="blue"
              className="h-full"
              metrics={[
                { label: 'Top Rep', value: 'Sarah M.', color: 'lime', progress: 95, trend: 'Leading' },
                { label: 'Team Quota', value: '87.3%', color: 'pink', progress: 87, trend: '+5.2%' },
                { label: 'Calls Made', value: '1,247', color: 'yellow', progress: 83, trend: '+127' },
                { label: 'Conversion Rate', value: '18.7%', color: 'orange', progress: 75, trend: '+2.1%' },
                { label: 'Avg Deal Time', value: '21d', color: 'purple', progress: 84, trend: '-3d' },
              ]}
            />
          </div>
        </div>
      </div>

      {/* Revenue & Accounting Section */}
      <div className="mb-8">
        <h3 className="text-lg font-semibold mb-4 text-white flex items-center">
          <i className="fas fa-dollar-sign text-yobot-blue mr-2"></i>Revenue & Accounting
        </h3>
        <div className="grid grid-cols-3 gap-6 mb-6">
          <div className="analytics-card-container">
            <KpiCard
              title="SmartSpend™"
              icon="fas fa-brain"
              borderColor="lime"
              className="h-full"
              metrics={[
                { label: 'Monthly Savings', value: '$8.2K', color: 'lime', progress: 82, trend: '+$1.2K' },
                { label: 'ROI', value: '432%', color: 'pink', progress: 86, trend: '+34%' },
                { label: 'Efficiency', value: '94.7%', color: 'yellow', progress: 95, trend: '+2.1%' },
                { label: 'Cost Reduction', value: '-23.4%', color: 'orange', progress: 77, trend: '-3.2%' },
                { label: 'YTD Savings', value: '$47.8K', color: 'purple', progress: 96, trend: '+$5.8K' },
              ]}
            />
          </div>
          <div className="analytics-card-container">
            {metricsByCategory.revenue ? (
              <KpiCard
                title="Monthly Revenue"
                icon="fas fa-chart-bar"
                borderColor="pink"
                className="h-full"
                metrics={formatMetricsForCard(metricsByCategory.revenue)}
              />
            ) : (
              <KpiCard
                title="Monthly Revenue"
                icon="fas fa-chart-bar"
                borderColor="pink"
                className="h-full"
                metrics={[
                  { label: 'This Month', value: '$94.7K', color: 'lime', progress: 95, trend: '+$7.5K' },
                  { label: 'Last Month', value: '$87.2K', color: 'pink', progress: 87, trend: '+$5.2K' },
                  { label: 'Growth', value: '+8.6%', color: 'yellow', progress: 69, trend: '+2.1%' },
                  { label: 'Target', value: '$100K', color: 'orange', progress: 95, trend: 'On Track' },
                  { label: 'YTD Total', value: '$1.2M', color: 'purple', progress: 80, trend: '+$120K' },
                ]}
              />
            )}
          </div>
          <div className="analytics-card-container">
            <KpiCard
              title="Stripe Revenue"
              icon="fab fa-stripe"
              borderColor="yellow"
              className="h-full"
              metrics={[
                { label: 'Processed', value: '$94.7K', color: 'lime', progress: 95, trend: '+$12.3K' },
                { label: 'Fees', value: '$2.84K', color: 'pink', progress: 29, trend: '+$0.4K' },
                { label: 'Net', value: '$91.86K', color: 'yellow', progress: 92, trend: '+$11.9K' },
                { label: 'Transactions', value: '847', color: 'orange', progress: 85, trend: '+97' },
                { label: 'Success Rate', value: '98.7%', color: 'purple', progress: 99, trend: '+0.3%' },
              ]}
            />
          </div>
        </div>
        
        <div className="grid grid-cols-3 gap-6">
          <div className="analytics-card-container">
            <KpiCard
              title="PDF Generator"
              icon="fas fa-file-pdf"
              borderColor="orange"
              className="h-full"
              metrics={[
                { label: 'Generated', value: '342', color: 'lime', progress: 68, trend: '+47' },
                { label: 'Success Rate', value: '99.1%', color: 'pink', progress: 99, trend: '+0.3%' },
                { label: 'Avg Size', value: '247KB', color: 'yellow', progress: 62, trend: '+12KB' },
                { label: 'Processing Time', value: '2.3s', color: 'orange', progress: 77, trend: '-0.2s' },
                { label: 'Storage Used', value: '84.2MB', color: 'purple', progress: 84, trend: '+8.2MB' },
              ]}
            />
          </div>
          <div className="analytics-card-container">
            <KpiCard
              title="Financial Overview"
              icon="fas fa-calculator"
              borderColor="purple"
              className="h-full"
              metrics={[
                { label: 'Total Revenue', value: '$1.2M', color: 'lime', progress: 80, trend: '+$120K' },
                { label: 'Expenses', value: '$840K', color: 'pink', progress: 70, trend: '+$84K' },
                { label: 'Net Profit', value: '$360K', color: 'yellow', progress: 72, trend: '+$36K' },
                { label: 'Profit Margin', value: '30%', color: 'orange', progress: 75, trend: '+3%' },
                { label: 'Cash Flow', value: '+$47K', color: 'purple', progress: 78, trend: '+$8K' },
              ]}
            />
          </div>
          <div className="analytics-card-container">
            <KpiCard
              title="Cost Analytics"
              icon="fas fa-chart-pie"
              borderColor="blue"
              className="h-full"
              metrics={[
                { label: 'OpEx', value: '$42.7K', color: 'lime', progress: 85, trend: '+$4.2K' },
                { label: 'CapEx', value: '$18.3K', color: 'pink', progress: 37, trend: '+$1.8K' },
                { label: 'COGS', value: '$29.8K', color: 'yellow', progress: 60, trend: '+$2.9K' },
                { label: 'Marketing', value: '$12.4K', color: 'orange', progress: 62, trend: '+$1.2K' },
                { label: 'Overhead', value: '$8.9K', color: 'purple', progress: 45, trend: '+$0.9K' },
              ]}
            />
          </div>
        </div>
      </div>
      
      <RAGModal 
        isOpen={ragModalOpen} 
        onClose={() => setRagModalOpen(false)} 
      />
    </section>
  );
}
