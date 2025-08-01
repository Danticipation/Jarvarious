import { useState } from "react";
import Header from "./Header";
import QuickActionLaunchpad from "./QuickActionLaunchpad";
import InteractiveActionCenter from "./InteractiveActionCenter";
import SmartCalendarCard from "../../components/ui/cards/SmartCalendarCard";
import VoiceStudioModal from "../../components/modals/VoiceStudioModal";
import { Button } from "../../components/ui/button";



export default function Dashboard() {
  const [isVoiceStudioOpen, setIsVoiceStudioOpen] = useState(false);
  const [isChatOpen, setIsChatOpen] = useState(false);

  const handleChatClick = () => {
    setIsChatOpen(true);
  };

  return (
    <div className="bg-black text-white min-h-screen">
      <Header />
      
      <div className="w-full px-2 py-8">
        <QuickActionLaunchpad />
        <InteractiveActionCenter />

        {/* RAG Knowledge Center Section */}
        <section className="mb-8">
          <div className="max-w-7xl mx-auto bg-slate-900 text-white border-2 border-[#0d82da] rounded-2xl p-6">
            <div className="mb-4">
              <h2 className="text-xl font-bold mb-1 text-white flex items-center">
                <i className="fas fa-folder text-yobot-blue mr-2"></i>📂 RAG Knowledge Center
              </h2>
              <p className="text-gray-400 text-base">Manage your knowledge base and document indexing</p>
            </div>
            
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
              {/* Document Upload Section - Full Width */}
              <div className="lg:col-span-3 mb-2">
                <div className="bg-slate-700 border border-slate-600 rounded-lg p-4">
                  <p className="text-white">Document upload functionality will be implemented</p>
                </div>
              </div>

              {/* Stats Section */}
              <div className="bg-slate-800 border border-slate-700 rounded-lg p-6">
                <h3 className="text-white text-lg font-semibold mb-4">Knowledge Stats</h3>
                <div className="space-y-4">
                  <div className="flex justify-between">
                    <span className="text-gray-300">Documents</span>
                    <span className="text-white font-semibold">1,247</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-300">Total Queries</span>
                    <span className="text-white font-semibold">15,832</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-300">Accuracy</span>
                    <span className="text-green-400 font-semibold">96.8%</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-300">Avg Response</span>
                    <span className="text-cyan-400 font-semibold">0.8s</span>
                  </div>
                </div>

                <div className="mt-6 pt-4 border-t border-slate-700">
                  <h4 className="text-white text-sm font-semibold mb-3">Recent Activity</h4>
                  <div className="space-y-2 text-xs text-gray-300">
                    <div className="flex items-start gap-2">
                      <div className="w-1.5 h-1.5 bg-green-500 rounded-full mt-1.5 flex-shrink-0"></div>
                      <span>RAG sync completed successfully</span>
                    </div>
                    <div className="flex items-start gap-2">
                      <div className="w-1.5 h-1.5 bg-blue-500 rounded-full mt-1.5 flex-shrink-0"></div>
                      <span>Knowledge base updated with 15 new documents</span>
                    </div>
                    <div className="flex items-start gap-2">
                      <div className="w-1.5 h-1.5 bg-yellow-500 rounded-full mt-1.5 flex-shrink-0"></div>
                      <span>Search performance optimized</span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Index Management */}
              <div className="bg-slate-800 border border-slate-700 rounded-lg p-6">
                <h3 className="text-white text-lg font-semibold mb-4">Index Management</h3>
                <p className="text-gray-300 mb-6 text-sm leading-relaxed">
                  Rebuilds the RAG index using all available uploaded PDFs and markdown files to ensure latest knowledge coverage.
                </p>
                <Button 
                  onClick={async () => {
                    const button = document.querySelector('[data-rag-button]') as HTMLButtonElement;
                    if (button) {
                      button.textContent = 'Indexing...';
                      button.disabled = true;
                    }
                    
                    try {
                      const response = await fetch('/api/run-rag-indexer', {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({ refresh_all: true })
                      });

                      const data = await response.json();
                      if (data.status === 'success') {
                        if (button) {
                          button.textContent = '✓ Index Updated!';
                          button.className = button.className.replace('bg-[#0d82da]', 'bg-green-600');
                        }
                        setTimeout(() => {
                          if (button) {
                            button.textContent = 'Run RAG Indexer';
                            button.className = button.className.replace('bg-green-600', 'bg-[#0d82da]');
                            button.disabled = false;
                          }
                        }, 3000);
                      } else {
                        if (button) {
                          button.textContent = '✗ Failed';
                          button.className = button.className.replace('bg-[#0d82da]', 'bg-red-600');
                        }
                        setTimeout(() => {
                          if (button) {
                            button.textContent = 'Run RAG Indexer';
                            button.className = button.className.replace('bg-red-600', 'bg-[#0d82da]');
                            button.disabled = false;
                          }
                        }, 3000);
                      }
                    } catch (error) {
                      if (button) {
                        button.textContent = '✗ Error';
                        button.className = button.className.replace('bg-[#0d82da]', 'bg-red-600');
                      }
                      setTimeout(() => {
                        if (button) {
                          button.textContent = 'Run RAG Indexer';
                          button.className = button.className.replace('bg-red-600', 'bg-[#0d82da]');
                          button.disabled = false;
                        }
                      }, 3000);
                    }
                  }}
                  data-rag-button
                  className="w-full bg-[#0d82da] hover:bg-[#66ccff] text-white py-4 rounded-lg text-lg font-semibold transition-all duration-200"
                >
                  Run RAG Indexer
                </Button>
              </div>

              {/* Quick Actions & Recent Documents */}
              <div className="bg-slate-800 border border-slate-700 rounded-lg p-6">
                <h3 className="text-white text-lg font-semibold mb-4">Quick Actions</h3>
                
                {/* Quick Action Buttons */}
                <div className="space-y-3 mb-6">
                  <button className="w-full bg-gradient-to-r from-blue-600 to-blue-700 hover:from-blue-700 hover:to-blue-800 text-white text-sm py-2 px-3 rounded-lg transition-all duration-200 flex items-center justify-center gap-2">
                    <i className="fas fa-search text-xs"></i>
                    Smart Search
                  </button>
                  <button className="w-full bg-gradient-to-r from-purple-600 to-purple-700 hover:from-purple-700 hover:to-purple-800 text-white text-sm py-2 px-3 rounded-lg transition-all duration-200 flex items-center justify-center gap-2">
                    <i className="fas fa-brain text-xs"></i>
                    AI Summary
                  </button>
                  <button className="w-full bg-gradient-to-r from-green-600 to-green-700 hover:from-green-700 hover:to-green-800 text-white text-sm py-2 px-3 rounded-lg transition-all duration-200 flex items-center justify-center gap-2">
                    <i className="fas fa-download text-xs"></i>
                    Export Data
                  </button>
                </div>

                {/* Recent Documents */}
                <div className="border-t border-slate-700 pt-4">
                  <h4 className="text-white text-sm font-semibold mb-3">Recent Documents</h4>
                  <div className="space-y-2 text-xs text-gray-300">
                    <div className="flex items-center gap-2 p-2 rounded hover:bg-slate-700 transition-colors">
                      <i className="fas fa-file-pdf text-red-400 text-xs"></i>
                      <span className="flex-1 truncate">YoBot_Integration_Guide.pdf</span>
                      <span className="text-gray-500">2m ago</span>
                    </div>
                    <div className="flex items-center gap-2 p-2 rounded hover:bg-slate-700 transition-colors">
                      <i className="fas fa-file-text text-blue-400 text-xs"></i>
                      <span className="flex-1 truncate">API_Documentation.md</span>
                      <span className="text-gray-500">15m ago</span>
                    </div>
                    <div className="flex items-center gap-2 p-2 rounded hover:bg-slate-700 transition-colors">
                      <i className="fas fa-file-word text-blue-600 text-xs"></i>
                      <span className="flex-1 truncate">Business_Requirements.docx</span>
                      <span className="text-gray-500">1h ago</span>
                    </div>
                    <div className="flex items-center gap-2 p-2 rounded hover:bg-slate-700 transition-colors">
                      <i className="fas fa-file-text text-green-400 text-xs"></i>
                      <span className="flex-1 truncate">Training_Data.txt</span>
                      <span className="text-gray-500">3h ago</span>
                    </div>
                  </div>
                </div>

                {/* System Status Indicator */}
                <div className="border-t border-slate-700 pt-4 mt-4">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-gray-400">RAG System</span>
                    <div className="flex items-center gap-1">
                      <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></div>
                      <span className="text-green-400">Online</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>
        
        {/* Voice Studio Section */}
        <section className="mb-8">
          <div className="bg-gradient-to-br from-gray-900 to-black border-2 border-[#0d82da] rounded-2xl p-6 shadow-lg shadow-[#0d82da]/20">
            <h2 className="text-xl font-bold mb-4 text-white flex items-center">
              <i className="fas fa-microphone text-yobot-blue mr-2"></i>Voice Studio
            </h2>
            <div className="text-center">
              <p className="text-gray-300 mb-4">Professional voice recording and ElevenLabs integration</p>
              <Button 
                className="btn-blue px-6 py-3 rounded-lg text-white"
                onClick={() => setIsVoiceStudioOpen(true)}
              >
                <i className="fas fa-microphone-alt mr-2"></i>Open Voice Studio
              </Button>
            </div>
          </div>
        </section>

        <SmartCalendarCard />
      </div>
      
      {isVoiceStudioOpen && (
        <VoiceStudioModal onClose={() => setIsVoiceStudioOpen(false)} />
      )}
    </div>
  );
}
