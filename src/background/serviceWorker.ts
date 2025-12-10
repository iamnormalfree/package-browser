// Chrome Extension Service Worker for Mortgage Package Updater
import { getAIParser } from '../ai/AIParser'
import type { ServiceWorkerMessage, ServiceWorkerResponse } from '../utils/types'

// Extension installation handler
chrome.runtime.onInstalled.addListener(() => {
  console.log('Mortgage Package Updater extension installed');
});

// Message handler for communication between popup and service worker
chrome.runtime.onMessage.addListener((request: ServiceWorkerMessage, _sender: chrome.runtime.MessageSender, sendResponse: (response: ServiceWorkerResponse) => void) => {
  console.log('Service worker received message:', request);
  
  // Handle different message types
  switch (request.type) {
    case 'PARSE_WHATSAPP_TEXT':
      handleParseWhatsAppText(request.data, sendResponse);
      return true; // Keep the message channel open for async response
    
    case 'PING':
      sendResponse({ success: true, data: { status: 'pong' } });
      break;
    
    default:
      console.warn('Unknown message type:', request.type);
      sendResponse({ success: false, error: 'Unknown message type' });
  }
});

// Function to handle WhatsApp text parsing using AIParser
async function handleParseWhatsAppText(data: { text: string; banker: string }, sendResponse: (response: ServiceWorkerResponse) => void) {
  try {
    console.log('Parsing WhatsApp text for banker:', data.banker);
    console.log('Text length:', data.text.length);
    
    // Use the properly configured AIParser to process the WhatsApp text
    const aiParser = await getAIParser();
    const result = await aiParser.parseWhatsAppText({
      whatsappText: data.text,
      bankerAlias: data.banker
    });
    
    if (result.success) {
      // Transform AIParser result to format expected by UI
      const transformedResults = result.packages.map((pkg: any, index: number) => ({
        id: `package_${index}`,
        packageName: pkg.extractedData.packageName || 'Unknown Package',
        bankName: pkg.extractedData.bankName || data.banker,
        confidence: pkg.confidence,
        year1Interest: pkg.extractedData.year1Interest,
        year1InterestType: pkg.extractedData.year1InterestType,
        year2Interest: pkg.extractedData.year2Interest,
        year2InterestType: pkg.extractedData.year2InterestType,
        year3Interest: pkg.extractedData.year3Interest,
        year3InterestType: pkg.extractedData.year3InterestType,
        year4Interest: pkg.extractedData.year4Interest,
        year4InterestType: pkg.extractedData.year4InterestType,
        year5Interest: pkg.extractedData.year5Interest,
        year5InterestType: pkg.extractedData.year5InterestType,
        thereafterInterest: pkg.extractedData.thereafterInterest,
        thereafterInterestType: pkg.extractedData.thereafterInterestType,
        lockInPeriod: pkg.extractedData.lockInPeriod,
        minLoanAmount: pkg.extractedData.minLoanAmount,
        remarks: pkg.extractedData.remarks,
        additionalInfo: pkg.extractedData.additionalInfo,
        rawExtraction: pkg.rawExtraction,
        selected: index === 0 // Auto-select first package
      }));

      sendResponse({
        success: true,
        data: {
          results: transformedResults,
          banker: data.banker,
          detectedBank: result.detectedBank,
          bankConfidence: result.bankConfidence,
          processingTime: result.processingTime
        }
      });
    } else {
      // Provide more specific error messages
      let errorMessage = result.error || 'Failed to parse WhatsApp text';
      
      if (result.error?.includes('JSON')) {
        errorMessage = 'AI response was malformed. This might be due to LLM configuration issues. Please check your LLM settings or try again.';
      } else if (result.error?.includes('Invalid input')) {
        errorMessage = 'The WhatsApp text format is invalid. Please check the text and banker selection.';
      } else if (result.error?.includes('CORS')) {
        errorMessage = 'Network configuration issue detected. The extension is working in offline mode.';
      }
      
      sendResponse({
        success: false,
        error: errorMessage
      });
    }
  } catch (error) {
    console.error('Error parsing WhatsApp text:', error);
    
    // Provide user-friendly error messages
    let userMessage = 'An unexpected error occurred during parsing.';
    
    if (error instanceof Error) {
      if (error.message.includes('JSON')) {
        userMessage = 'The AI response could not be processed due to formatting issues. Please try again or check your LLM settings.';
      } else if (error.message.includes('fetch')) {
        userMessage = 'Network connectivity issue detected. The extension will work in offline mode.';
      } else if (error.message.includes('timeout')) {
        userMessage = 'The parsing request timed out. Please try again with shorter text.';
      }
    }
    
    sendResponse({
      success: false,
      error: userMessage
    });
  }
}

// Keep service worker alive
chrome.runtime.onConnect.addListener((port: chrome.runtime.Port) => {
  console.log('Port connected:', port.name);
});

// Export for TypeScript (won't be used in runtime)
export {}; 