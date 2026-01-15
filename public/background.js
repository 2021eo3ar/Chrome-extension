/**
 * HubSpot CRM Data Extractor - Background Service Worker
 * 
 * Handles message passing between popup and content scripts.
 * Manages storage operations and cross-tab synchronization.
 * Implements deduplication, updates, and race condition handling.
 */

// Storage schema structure
const STORAGE_SCHEMA = {
    hubspot_data: {
        contacts: [],
        deals: [],
        tasks: [],
        lastSync: null
    }
};

// Lock for preventing race conditions
let storageLock = false;

// Wait for storage lock to be released
const waitForLock = async () => {
    while (storageLock) {
        await new Promise(resolve => setTimeout(resolve, 50));
    }
};

// Initialize storage on extension install
chrome.runtime.onInstalled.addListener(async () => {
    console.log('HubSpot CRM Data Extractor installed');

    const data = await chrome.storage.local.get('hubspot_data');
    if (!data.hubspot_data) {
        await chrome.storage.local.set({ hubspot_data: STORAGE_SCHEMA.hubspot_data });
        console.log('Storage initialized with empty schema');
    }
});

// Message handler for communication between popup and content scripts
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
    console.log('Background received message:', message.action);

    const handlers = {
        'EXTRACT_DATA': () => handleExtractData(message.tabId, sendResponse),
        'GET_STORED_DATA': () => handleGetStoredData(sendResponse),
        'SAVE_EXTRACTED_DATA': () => handleSaveData(message.data, message.dataType, sendResponse),
        'DELETE_RECORD': () => handleDeleteRecord(message.dataType, message.recordId, sendResponse),
        'CLEAR_ALL_DATA': () => handleClearAllData(sendResponse),
        'EXPORT_DATA': () => handleExportData(message.format, sendResponse)
    };

    const handler = handlers[message.action];
    if (handler) {
        handler();
        return true; // Keep channel open for async response
    }

    sendResponse({ success: false, error: 'Unknown action' });
    return false;
});

// Trigger extraction on active HubSpot tab
async function handleExtractData(tabId, sendResponse) {
    try {
        if (!tabId) {
            const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
            tabId = tab?.id;
        }

        if (!tabId) {
            sendResponse({ success: false, error: 'No active tab found' });
            return;
        }

        const tab = await chrome.tabs.get(tabId);
        // Support all HubSpot subdomains (app.hubspot.com, app-na2.hubspot.com, app-eu1.hubspot.com, etc.)
        if (!tab.url?.match(/https:\/\/app[^.]*\.hubspot\.com/)) {
            sendResponse({ success: false, error: 'Please navigate to HubSpot CRM first' });
            return;
        }

        const response = await chrome.tabs.sendMessage(tabId, { action: 'START_EXTRACTION' });
        sendResponse(response);
    } catch (error) {
        console.error('Extract data error:', error);
        sendResponse({ success: false, error: error.message });
    }
}

// Get all stored data
async function handleGetStoredData(sendResponse) {
    try {
        const data = await chrome.storage.local.get('hubspot_data');
        sendResponse({ success: true, data: data.hubspot_data || STORAGE_SCHEMA.hubspot_data });
    } catch (error) {
        console.error('Get stored data error:', error);
        sendResponse({ success: false, error: error.message });
    }
}

// Save extracted data with deduplication and race condition handling
async function handleSaveData(newData, dataType, sendResponse) {
    try {
        // Wait for any ongoing operations
        await waitForLock();
        storageLock = true;

        const result = await chrome.storage.local.get('hubspot_data');
        const storedData = result.hubspot_data || { ...STORAGE_SCHEMA.hubspot_data };

        // Get existing records
        const existingRecords = storedData[dataType] || [];

        // Create a map for deduplication (using id as key)
        const recordMap = new Map();

        // Add existing records
        existingRecords.forEach(record => {
            recordMap.set(record.id, record);
        });

        // Add/update new records (newer data overwrites older)
        newData.forEach(record => {
            recordMap.set(record.id, {
                ...record,
                updatedAt: Date.now()
            });
        });

        // Convert back to array
        storedData[dataType] = Array.from(recordMap.values());
        storedData.lastSync = Date.now();

        await chrome.storage.local.set({ hubspot_data: storedData });

        storageLock = false;
        console.log(`Saved ${newData.length} ${dataType} records`);
        sendResponse({ success: true, count: newData.length });
    } catch (error) {
        storageLock = false;
        console.error('Save data error:', error);
        sendResponse({ success: false, error: error.message });
    }
}

// Delete a specific record
async function handleDeleteRecord(dataType, recordId, sendResponse) {
    try {
        await waitForLock();
        storageLock = true;

        const result = await chrome.storage.local.get('hubspot_data');
        const storedData = result.hubspot_data || { ...STORAGE_SCHEMA.hubspot_data };

        storedData[dataType] = (storedData[dataType] || []).filter(
            record => record.id !== recordId
        );
        storedData.lastSync = Date.now();

        await chrome.storage.local.set({ hubspot_data: storedData });

        storageLock = false;
        console.log(`Deleted ${dataType} record: ${recordId}`);
        sendResponse({ success: true });
    } catch (error) {
        storageLock = false;
        console.error('Delete record error:', error);
        sendResponse({ success: false, error: error.message });
    }
}

// Clear all stored data
async function handleClearAllData(sendResponse) {
    try {
        await chrome.storage.local.set({ hubspot_data: STORAGE_SCHEMA.hubspot_data });
        console.log('All data cleared');
        sendResponse({ success: true });
    } catch (error) {
        console.error('Clear data error:', error);
        sendResponse({ success: false, error: error.message });
    }
}

// Export data in specified format
async function handleExportData(format, sendResponse) {
    try {
        const result = await chrome.storage.local.get('hubspot_data');
        const data = result.hubspot_data || STORAGE_SCHEMA.hubspot_data;

        if (format === 'json') {
            sendResponse({
                success: true,
                data: JSON.stringify(data, null, 2),
                filename: 'hubspot_data.json'
            });
        } else if (format === 'csv') {
            const csvData = convertToCSV(data);
            sendResponse({ success: true, data: csvData, filename: 'hubspot_data.csv' });
        } else {
            sendResponse({ success: false, error: 'Unknown format' });
        }
    } catch (error) {
        console.error('Export data error:', error);
        sendResponse({ success: false, error: error.message });
    }
}

// Helper function to convert data to CSV
function convertToCSV(data) {
    let csv = '';

    if (data.contacts?.length > 0) {
        csv += '=== CONTACTS ===\n';
        csv += 'ID,Name,Email,Phone,Owner\n';
        data.contacts.forEach(c => {
            csv += `"${c.id}","${c.name || ''}","${c.email || ''}","${c.phone || ''}","${c.owner || ''}"\n`;
        });
        csv += '\n';
    }

    if (data.deals?.length > 0) {
        csv += '=== DEALS ===\n';
        csv += 'ID,Name,Amount,Stage,Close Date\n';
        data.deals.forEach(d => {
            csv += `"${d.id}","${d.name || ''}","${d.amount || ''}","${d.stage || ''}","${d.closeDate || ''}"\n`;
        });
        csv += '\n';
    }

    if (data.tasks?.length > 0) {
        csv += '=== TASKS ===\n';
        csv += 'ID,Title,Due Date,Type,Associated Record\n';
        data.tasks.forEach(t => {
            csv += `"${t.id}","${t.title || ''}","${t.dueDate || ''}","${t.type || ''}","${t.record || ''}"\n`;
        });
    }

    return csv;
}

// Listen for storage changes for real-time sync across tabs
chrome.storage.onChanged.addListener((changes, namespace) => {
    if (namespace === 'local' && changes.hubspot_data) {
        console.log('Storage changed, notifying all tabs');

        // Query all HubSpot tabs (all regional subdomains)
        chrome.tabs.query({ url: ['https://*.hubspot.com/*', 'https://app.hubspot.com/*'] }, (tabs) => {
            tabs.forEach(tab => {
                chrome.tabs.sendMessage(tab.id, {
                    action: 'STORAGE_UPDATED',
                    data: changes.hubspot_data.newValue
                }).catch(() => { });
            });
        });
    }
});
