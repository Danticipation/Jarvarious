import React, { useState } from 'react';
import { Button } from '../../components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible';
import { ChevronDown, ChevronUp } from 'lucide-react';
import LeadScraperModal from '@/components/modals/LeadScraperModal';

export default function QuickActionLaunchpad() {
  const [advancedToolsOpen, setAdvancedToolsOpen] = useState(false);
  const [leadScraperOpen, setLeadScraperOpen] = useState(false);

  // Primary 12 buttons in 4x3 grid (left to right order as requested)
  const primaryActions = [
    { icon: '📞', label: 'Start Pipeline Calls', action: 'startPipelineCalls' },
    { icon: '📧', label: 'Mailchimp', action: 'mailchimp', url: 'https://mailchimp.com' },
    { icon: '🔗', label: 'HubSpot CRM', action: 'hubspot', url: 'https://app.hubspot.com' },
    { icon: '🤖', label: 'AI Support Agent', action: 'aiSupportAgent' },
    { icon: '📲', label: 'Manual Call', action: 'manualCall' },
    { icon: '📊', label: 'Generate Report', action: 'generateReport' },
    { icon: '🧾', label: 'Sales Order', action: 'salesOrder' },
    { icon: '📝', label: 'Content Creator', action: 'openContentCreator' },
    { icon: '🎫', label: 'Submit Support Ticket', action: 'submitTicket' },
    { icon: '🔍', label: 'Lead Scraper', action: 'openLeadScraper' },
    { icon: '📋', label: 'Live Call Queue', action: 'liveCallQueue' },
    { icon: '📞', label: 'Live Transfer', action: 'liveTransfer' }
  ];

  // Advanced tools for collapsible section (left to right order as requested)
  const advancedActions = [
    { icon: '📅', label: 'Calendar Booking', action: 'calendarBooking' },
    { icon: '💰', label: 'Quote Generator', action: 'quoteGenerator' },
    { icon: '🧪', label: 'A/B Testing Engine', action: 'abTestingEngine' },
    { icon: '🔔', label: 'Slack Alerts', action: 'slackAlerts' },
    { icon: '🎭', label: 'Persona Designer', action: 'personaDesigner' },
    { icon: '📝', label: 'Content Creator', action: 'contentCreator' },
    { icon: '💬', label: 'Conversation Analyzer', action: 'conversationAnalyzer' },
    { icon: '🎯', label: 'Competitor Tracker', action: 'competitorTracker' },
    { icon: '🔗', label: 'Data Integrations', action: 'dataIntegrations' },
    { icon: '🛣️', label: 'Journey Automation', action: 'journeyAutomation' },
    { icon: '🏷️', label: 'White Label Manager', action: 'whiteLabelManager' },
    { icon: '📊', label: 'Airtable Sync', action: 'airtableSync' },
    { icon: '💼', label: 'QuickBooks Sync', action: 'quickBooksSync' }
  ];

  const handleAction = (action: string, url?: string) => {
    if (url) {
      window.open(url, '_blank');
      return;
    }

    // Handle different actions
    switch (action) {
      case 'openContentCreator':
        console.log('Opening Content Creator...');
        break;
      case 'generateKPIReports':
        console.log('Generating KPI Reports...');
        break;
      case 'uploadPDF':
        console.log('Opening PDF Upload...');
        break;
      case 'submitTicket':
        console.log('Opening Ticket Submission...');
        break;
      case 'openAdminLogin':
        console.log('Opening Admin Panel...');
        break;
      case 'runDiagnostics':
        console.log('Running System Diagnostics...');
        break;
      case 'openSettings':
        console.log('Opening Settings...');
        break;
      case 'startPipelineCalls':
        console.log('Starting Pipeline Calls...');
        break;
      case 'manualCall':
        console.log('Initiating Manual Call...');
        break;
      case 'openLeadScraper':
        setLeadScraperOpen(true);
        break;
      case 'aiSupportAgent':
        console.log('Opening AI Support Agent...');
        break;
      case 'generateReport':
        console.log('Generating Report...');
        break;
      case 'salesOrder':
        console.log('Opening Sales Order...');
        break;
      case 'liveCallQueue':
        console.log('Opening Live Call Queue...');
        break;
      case 'liveTransfer':
        console.log('Initiating Live Transfer...');
        break;
      case 'calendarBooking':
        console.log('Opening Calendar Booking...');
        break;
      case 'quoteGenerator':
        console.log('Opening Quote Generator...');
        break;
      case 'abTestingEngine':
        console.log('Opening A/B Testing Engine...');
        break;
      case 'slackAlerts':
        console.log('Opening Slack Alerts...');
        break;
      case 'personaDesigner':
        console.log('Opening Persona Designer...');
        break;
      case 'contentCreator':
        console.log('Opening Content Creator...');
        break;
      case 'conversationAnalyzer':
        console.log('Opening Conversation Analyzer...');
        break;
      case 'competitorTracker':
        console.log('Opening Competitor Tracker...');
        break;
      case 'dataIntegrations':
        console.log('Opening Data Integrations...');
        break;
      case 'journeyAutomation':
        console.log('Opening Journey Automation...');
        break;
      case 'whiteLabelManager':
        console.log('Opening White Label Manager...');
        break;
      case 'airtableSync':
        console.log('Opening Airtable Sync...');
        break;
      case 'quickBooksSync':
        console.log('Opening QuickBooks Sync...');
        break;
      default:
        console.log(`Action: ${action}`);
    }
  };

  return (
    <section className="mb-8">
      <div className="launchpad-container">
        <h2 className="text-2xl font-bold mb-6 text-center text-white relative z-10" style={{textShadow: '0 2px 4px rgba(0,0,0,0.8)'}}>
          🚀 YoBot® Quick Action Launchpad
        </h2>
        
        {/* Primary 4x3 Grid */}
        <div className="launchpad-grid mb-6">
          {primaryActions.map((action, index) => (
            <Button
              key={index}
              onClick={() => handleAction(action.action, action.url)}
              className="btn-blue launchpad-button hover:scale-105 transition-transform duration-200"
            >
              <span className="text-lg mb-1">{action.icon}</span>
              <span className="text-center leading-tight text-xs font-bold">{action.label}</span>
            </Button>
          ))}
        </div>

        {/* Advanced Tools Collapsible Section */}
        <Collapsible open={advancedToolsOpen} onOpenChange={setAdvancedToolsOpen} className="relative z-10">
          <CollapsibleTrigger asChild>
            <Button
              className="btn-blue w-full mb-4 flex items-center justify-center space-x-2"
            >
              <span className="text-lg">🔸</span>
              <span className="font-semibold">Advanced Tools</span>
              {advancedToolsOpen ? (
                <ChevronUp className="h-4 w-4" />
              ) : (
                <ChevronDown className="h-4 w-4" />
              )}
            </Button>
          </CollapsibleTrigger>
          
          <CollapsibleContent className="space-y-4 relative z-10">
            <div className="silver-gradient-bg rounded-xl p-4">
              <div className="grid grid-cols-4 gap-3 relative z-10">
                {advancedActions.map((tool, index) => (
                  <Button
                    key={index}
                    onClick={() => handleAction(tool.action)}
                    className="btn-blue h-16 flex flex-col items-center justify-center space-y-1 text-xs"
                  >
                    <span className="text-sm">{tool.icon}</span>
                    <span className="text-[9px] font-bold text-center leading-tight">
                      {tool.label}
                    </span>
                  </Button>
                ))}
              </div>
            </div>
          </CollapsibleContent>
        </Collapsible>

        {/* Status Indicator */}
        <div className="flex items-center justify-center mt-4 space-x-4 text-sm relative z-10">
          <div className="flex items-center space-x-2">
            <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></div>
            <span className="text-green-300 font-medium">System Online</span>
          </div>
          <div className="flex items-center space-x-2">
            <div className="w-2 h-2 bg-blue-400 rounded-full"></div>
            <span className="text-blue-300 font-medium">All Services Active</span>
          </div>
          <div className="flex items-center space-x-2">
            <div className="w-2 h-2 bg-purple-400 rounded-full"></div>
            <span className="text-purple-300 font-medium">AI Ready</span>
          </div>
        </div>
      </div>

      {/* Lead Scraper Modal */}
      <LeadScraperModal 
        isOpen={leadScraperOpen} 
        onClose={() => setLeadScraperOpen(false)} 
      />
    </section>
  );
}