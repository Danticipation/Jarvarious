import { exec } from 'child_process';
import path from 'path';

export function callPythonFunction(funcName: string): Promise<any> {
  return new Promise((resolve, reject) => {
    const scriptPath = path.resolve(__dirname, 'function_library.py');
    exec(`python "${scriptPath}" ${funcName}`, (error, stdout, stderr) => {
      if (error) {
        console.error(`Python Error: ${stderr}`);
        return reject(stderr);
      }

      try {
        const result = JSON.parse(stdout);
        resolve(result);
      } catch (e) {
        reject(`Invalid JSON: ${stdout}`);
      }
    });
  });
}

// 🚀 Auto-generated function exports
export const fetchLeadsFromApollo = () => callPythonFunction('fetchLeadsFromApollo');
export const openVoiceStudio = () => callPythonFunction('openVoiceStudio');
export const getUpcomingCalendarEvents = () => callPythonFunction('getUpcomingCalendarEvents');
export const generateQuotePDF = () => callPythonFunction('generateQuotePDF');
export const runContentCreation = () => callPythonFunction('runContentCreation');
export const submitSupportTicket = () => callPythonFunction('submitSupportTicket');
export const syncHubSpotContacts = () => callPythonFunction('syncHubSpotContacts');
export const exportAllData = () => callPythonFunction('exportAllData');
export const syncCalendarToAirtable = () => callPythonFunction('syncCalendarToAirtable');
export const createVoiceStudioRecord = () => callPythonFunction('createVoiceStudioRecord');
export const submitQuoteToAirtable = () => callPythonFunction('submitQuoteToAirtable');
export const submitContentPost = () => callPythonFunction('submitContentPost');
export const submitTicketToAirtable = () => callPythonFunction('submitTicketToAirtable');
export const syncContactsToCRM = () => callPythonFunction('syncContactsToCRM');
export const pushExportToDrive = () => callPythonFunction('pushExportToDrive');
export const logEvent = () => callPythonFunction('logEvent');
export const toggleFeature = () => callPythonFunction('toggleFeature');
export const submitPdfUploadToAirtable = () => callPythonFunction('submitPdfUploadToAirtable');
export const submitRagQueryToAirtable = () => callPythonFunction('submitRagQueryToAirtable');
export const syncRagArticles = () => callPythonFunction('syncRagArticles');
export const runSystemDiagnostics = () => callPythonFunction('runSystemDiagnostics');
export const triggerEmergencyProtocol = () => callPythonFunction('triggerEmergencyProtocol');
export const submitSalesOrderToQBO = () => callPythonFunction('submitSalesOrderToQBO');
export const syncQuickBooksInvoices = () => callPythonFunction('syncQuickBooksInvoices');
export const postToMailchimp = () => callPythonFunction('postToMailchimp');
export const openMailchimpPage = () => callPythonFunction('openMailchimpPage');
export const openHubSpotPage = () => callPythonFunction('openHubSpotPage');
export const triggerSocialPoster = () => callPythonFunction('triggerSocialPoster');
export const fetchSmartSpendStats = () => callPythonFunction('fetchSmartSpendStats');
export const fetchBotalyticsStats = () => callPythonFunction('fetchBotalyticsStats');
  
