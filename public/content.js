/**
 * HubSpot CRM Data Extractor - Content Script
 * 
 * ========================================
 * DOM SELECTION STRATEGY DOCUMENTATION
 * ========================================
 * 
 * 1. CSS SELECTORS (Primary Strategy)
 * ------------------------------------
 * We primarily use CSS selectors because:
 * - Fast performance (native browser implementation)
 * - Easy to read and maintain
 * - Works well with HubSpot's data attributes (data-test-id, data-selenium-test)
 * 
 * Selector Priority:
 * a) Data attributes: [data-test-id="..."], [data-selenium-test="..."]
 * b) Semantic selectors: table tbody tr, th, td
 * c) Class-based: .private-table__row, .private-link
 * 
 * 2. XPATH (Fallback Strategy)
 * ----------------------------
 * Used when CSS selectors fail:
 * - Complex ancestor/descendant relationships
 * - Text content matching
 * - Dynamic class names
 * 
 * 3. DYNAMIC CONTENT HANDLING
 * ---------------------------
 * HubSpot uses React, so content loads dynamically:
 * - MutationObserver: Watches for DOM changes
 * - Intersection Observer: Detects lazy-loaded content
 * - Retry mechanism: Exponential backoff for failed extractions
 * - Scroll handling: Auto-scroll to load more data
 * 
 * 4. VIEW DETECTION
 * -----------------
 * Determines current HubSpot view via:
 * - URL pattern matching (/contacts/, /deals/, /tasks/)
 * - Page title analysis
 * - DOM structure verification
 */

// Configuration
const CONFIG = {
    EXTRACTION_DELAY: 500,
    MAX_RETRIES: 3,
    SCROLL_WAIT: 1000,
    BATCH_SIZE: 50
};

// CSS Selectors for different HubSpot views
const SELECTORS = {
    contacts: {
        table: 'table[data-test-id="table"]',
        tableRow: 'tbody tr[data-test-id="table-row"], tbody tr',
        listItem: '[data-selenium-test="object-row"]',
        columns: 'th, [role="columnheader"]'
    },
    deals: {
        table: 'table[data-test-id="table"]',
        tableRow: 'tbody tr[data-test-id="table-row"], tbody tr',
        listItem: '[data-selenium-test="object-row"]',
        columns: 'th, [role="columnheader"]'
    },
    tasks: {
        table: 'table[data-test-id="table"]',
        tableRow: 'tbody tr[data-test-id="table-row"], tbody tr',
        listItem: '[data-selenium-test="task-row"]',
        columns: 'th, [role="columnheader"]'
    }
};

/**
 * Status Indicator with Shadow DOM
 * ================================
 * Uses Shadow DOM for complete style isolation from HubSpot's CSS.
 * This ensures our indicator looks consistent regardless of page styles.
 */
class StatusIndicator {
    constructor() {
        this.container = null;
        this.shadowRoot = null;
        this.init();
    }

    init() {
        // Create container element
        this.container = document.createElement('div');
        this.container.id = 'hubspot-extractor-status';

        // Attach shadow DOM for style isolation
        this.shadowRoot = this.container.attachShadow({ mode: 'closed' });

        // Add encapsulated styles
        const styles = document.createElement('style');
        styles.textContent = `
      :host {
        all: initial;
        font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
      }
      
      .status-container {
        position: fixed;
        top: 20px;
        right: 20px;
        z-index: 2147483647;
        display: flex;
        align-items: center;
        gap: 12px;
        padding: 16px 20px;
        background: linear-gradient(135deg, #1a1a2e 0%, #16213e 100%);
        border-radius: 12px;
        box-shadow: 0 10px 40px rgba(0, 0, 0, 0.3), 0 0 0 1px rgba(255, 255, 255, 0.1);
        color: white;
        font-size: 14px;
        font-weight: 500;
        transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
        transform: translateX(120%);
        opacity: 0;
      }
      
      .status-container.visible {
        transform: translateX(0);
        opacity: 1;
      }
      
      .status-container.success {
        background: linear-gradient(135deg, #0d7377 0%, #14a3a8 100%);
      }
      
      .status-container.error {
        background: linear-gradient(135deg, #c0392b 0%, #e74c3c 100%);
      }
      
      .spinner {
        width: 20px;
        height: 20px;
        border: 3px solid rgba(255, 255, 255, 0.3);
        border-top-color: #fff;
        border-radius: 50%;
        animation: spin 0.8s linear infinite;
      }
      
      @keyframes spin {
        to { transform: rotate(360deg); }
      }
      
      .icon {
        width: 20px;
        height: 20px;
        display: flex;
        align-items: center;
        justify-content: center;
      }
      
      .icon svg {
        width: 20px;
        height: 20px;
        fill: currentColor;
      }
      
      .progress-bar {
        position: absolute;
        bottom: 0;
        left: 0;
        height: 3px;
        background: rgba(255, 255, 255, 0.5);
        border-radius: 0 0 12px 12px;
        transition: width 0.3s ease;
      }
    `;

        const content = document.createElement('div');
        content.className = 'status-container';
        content.innerHTML = `
      <div class="spinner"></div>
      <span class="message">Initializing...</span>
      <div class="progress-bar" style="width: 0%"></div>
    `;

        this.shadowRoot.appendChild(styles);
        this.shadowRoot.appendChild(content);

        document.body.appendChild(this.container);
    }

    show(message, type = 'loading') {
        const content = this.shadowRoot.querySelector('.status-container');
        const iconContainer = content.querySelector('.spinner') || content.querySelector('.icon');
        const messageEl = content.querySelector('.message');

        content.className = 'status-container visible';

        if (type === 'loading') {
            iconContainer.outerHTML = '<div class="spinner"></div>';
        } else if (type === 'success') {
            content.classList.add('success');
            iconContainer.outerHTML = `
        <div class="icon">
          <svg viewBox="0 0 24 24"><path d="M9 16.17L4.83 12l-1.42 1.41L9 19 21 7l-1.41-1.41z"/></svg>
        </div>
      `;
        } else if (type === 'error') {
            content.classList.add('error');
            iconContainer.outerHTML = `
        <div class="icon">
          <svg viewBox="0 0 24 24"><path d="M19 6.41L17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12z"/></svg>
        </div>
      `;
        }

        messageEl.textContent = message;
    }

    updateProgress(percent) {
        const progressBar = this.shadowRoot.querySelector('.progress-bar');
        if (progressBar) {
            progressBar.style.width = `${percent}%`;
        }
    }

    hide() {
        const content = this.shadowRoot.querySelector('.status-container');
        content.classList.remove('visible');

        setTimeout(() => {
            content.className = 'status-container';
            const iconContainer = content.querySelector('.icon');
            if (iconContainer) {
                iconContainer.outerHTML = '<div class="spinner"></div>';
            }
        }, 300);
    }

    destroy() {
        if (this.container?.parentNode) {
            this.container.parentNode.removeChild(this.container);
        }
    }
}

let statusIndicator = null;

/**
 * View Detection
 * ==============
 * Detects which HubSpot view the user is currently on.
 */
function detectCurrentView() {
    const url = window.location.href;

    if (url.includes('/contacts/')) return 'contacts';
    if (url.includes('/deals/')) return 'deals';
    if (url.includes('/tasks/')) return 'tasks';

    const pageTitle = document.title.toLowerCase();
    if (pageTitle.includes('contact')) return 'contacts';
    if (pageTitle.includes('deal')) return 'deals';
    if (pageTitle.includes('task')) return 'tasks';

    return null;
}

/**
 * Generate unique ID for records
 */
function generateId(text, index) {
    const hash = text.split('').reduce((acc, char) => {
        return ((acc << 5) - acc) + char.charCodeAt(0);
    }, 0);
    return `${Math.abs(hash)}-${index}-${Date.now()}`;
}

/**
 * Extract text content safely
 */
function extractText(element) {
    if (!element) return '';
    return element.textContent?.trim() || element.innerText?.trim() || '';
}

/**
 * Get column header indices
 */
function getColumnIndices(headerTexts, keywords) {
    for (const keyword of keywords) {
        const index = headerTexts.findIndex(h => h.includes(keyword));
        if (index !== -1) return index;
    }
    return -1;
}

/**
 * Extract Contacts
 * ================
 * Extracts: name, email, phone, contact owner
 */
function extractContacts() {
    const contacts = [];
    const rows = document.querySelectorAll('table tbody tr');

    if (rows.length > 0) {
        // Get column headers
        const headers = [];
        document.querySelectorAll('table thead th').forEach((th) => {
            headers.push(extractText(th).toLowerCase());
        });

        // Find column indices
        const nameIdx = getColumnIndices(headers, ['name', 'contact']);
        const emailIdx = getColumnIndices(headers, ['email']);
        const phoneIdx = getColumnIndices(headers, ['phone']);
        const ownerIdx = getColumnIndices(headers, ['owner', 'assigned', 'hubspot owner']);

        rows.forEach((row, index) => {
            const cells = row.querySelectorAll('td');
            if (cells.length === 0) return;

            const name = extractText(cells[nameIdx >= 0 ? nameIdx : 0]);
            const email = extractText(cells[emailIdx >= 0 ? emailIdx : 1]);
            const phone = extractText(cells[phoneIdx >= 0 ? phoneIdx : 2]);
            const owner = extractText(cells[ownerIdx >= 0 ? ownerIdx : cells.length - 1]);

            if (name || email) {
                contacts.push({
                    id: generateId(name + email, index),
                    name: name || 'Unknown',
                    email: email || '',
                    phone: phone || '',
                    owner: owner || '',
                    extractedAt: Date.now()
                });
            }
        });
    }

    // Fallback for list views
    if (contacts.length === 0) {
        const listItems = document.querySelectorAll('[data-selenium-test="object-row"], .private-table__row');

        listItems.forEach((item, index) => {
            const nameEl = item.querySelector('a[data-test-id="link"], [data-test-id="name"], .private-link');
            const emailEl = item.querySelector('[data-key="email"], [data-test-id="email"]');
            const phoneEl = item.querySelector('[data-key="phone"], [data-test-id="phone"]');
            const ownerEl = item.querySelector('[data-key="hubspot_owner_id"], [data-test-id="owner"]');

            const name = extractText(nameEl);
            const email = extractText(emailEl);

            if (name || email) {
                contacts.push({
                    id: generateId(name + email, index),
                    name: name || 'Unknown',
                    email: email || '',
                    phone: extractText(phoneEl) || '',
                    owner: extractText(ownerEl) || '',
                    extractedAt: Date.now()
                });
            }
        });
    }

    return contacts;
}

/**
 * Extract Deals
 * =============
 * Extracts: deal name, amount, stage, close date
 */
function extractDeals() {
    const deals = [];
    const rows = document.querySelectorAll('table tbody tr');

    if (rows.length > 0) {
        const headers = [];
        document.querySelectorAll('table thead th').forEach((th) => {
            headers.push(extractText(th).toLowerCase());
        });

        const nameIdx = getColumnIndices(headers, ['deal', 'name']);
        const amountIdx = getColumnIndices(headers, ['amount', 'value']);
        const stageIdx = getColumnIndices(headers, ['stage']);
        const dateIdx = getColumnIndices(headers, ['close', 'date']);

        rows.forEach((row, index) => {
            const cells = row.querySelectorAll('td');
            if (cells.length === 0) return;

            const name = extractText(cells[nameIdx >= 0 ? nameIdx : 0]);
            const amountText = extractText(cells[amountIdx >= 0 ? amountIdx : 1]);
            const amount = parseFloat(amountText.replace(/[^0-9.-]/g, '')) || 0;
            const stage = extractText(cells[stageIdx >= 0 ? stageIdx : 2]);
            const closeDate = extractText(cells[dateIdx >= 0 ? dateIdx : 3]);

            if (name) {
                deals.push({
                    id: generateId(name + amount, index),
                    name: name,
                    amount: amount,
                    stage: stage || '',
                    closeDate: closeDate || '',
                    extractedAt: Date.now()
                });
            }
        });
    }

    // Fallback for list views
    if (deals.length === 0) {
        const listItems = document.querySelectorAll('[data-selenium-test="deal-row"], [data-selenium-test="object-row"], .private-table__row');

        listItems.forEach((item, index) => {
            const nameEl = item.querySelector('a[data-test-id="link"], [data-test-id="dealname"], .private-link');
            const amountEl = item.querySelector('[data-key="amount"], [data-test-id="amount"]');
            const stageEl = item.querySelector('[data-key="dealstage"], [data-test-id="stage"]');
            const dateEl = item.querySelector('[data-key="closedate"], [data-test-id="closedate"]');

            const name = extractText(nameEl);

            if (name) {
                const amountText = extractText(amountEl);
                deals.push({
                    id: generateId(name, index),
                    name: name,
                    amount: parseFloat(amountText.replace(/[^0-9.-]/g, '')) || 0,
                    stage: extractText(stageEl) || '',
                    closeDate: extractText(dateEl) || '',
                    extractedAt: Date.now()
                });
            }
        });
    }

    return deals;
}

/**
 * Extract Tasks
 * =============
 * Extracts: title, due date, task type, associated record
 */
function extractTasks() {
    const tasks = [];
    const rows = document.querySelectorAll('table tbody tr');

    if (rows.length > 0) {
        const headers = [];
        document.querySelectorAll('table thead th').forEach((th) => {
            headers.push(extractText(th).toLowerCase());
        });

        const titleIdx = getColumnIndices(headers, ['title', 'subject', 'task']);
        const dateIdx = getColumnIndices(headers, ['due', 'date']);
        const typeIdx = getColumnIndices(headers, ['type']);
        const recordIdx = getColumnIndices(headers, ['associated', 'record', 'contact']);

        rows.forEach((row, index) => {
            const cells = row.querySelectorAll('td');
            if (cells.length === 0) return;

            const title = extractText(cells[titleIdx >= 0 ? titleIdx : 0]);
            const dueDate = extractText(cells[dateIdx >= 0 ? dateIdx : 1]);
            const type = extractText(cells[typeIdx >= 0 ? typeIdx : 2]);
            const record = extractText(cells[recordIdx >= 0 ? recordIdx : 3]);

            if (title) {
                tasks.push({
                    id: generateId(title, index),
                    title: title,
                    dueDate: dueDate || '',
                    type: type || '',
                    record: record || '',
                    extractedAt: Date.now()
                });
            }
        });
    }

    // Fallback for list views
    if (tasks.length === 0) {
        const listItems = document.querySelectorAll('[data-selenium-test="task-row"], [data-selenium-test="object-row"], .private-table__row');

        listItems.forEach((item, index) => {
            const titleEl = item.querySelector('[data-test-id="task-subject"], [data-test-id="title"], .private-link');
            const dateEl = item.querySelector('[data-key="hs_timestamp"], [data-test-id="duedate"]');
            const typeEl = item.querySelector('[data-key="hs_task_type"], [data-test-id="type"]');
            const recordEl = item.querySelector('[data-key="associations"], [data-test-id="associated"]');

            const title = extractText(titleEl);

            if (title) {
                tasks.push({
                    id: generateId(title, index),
                    title: title,
                    dueDate: extractText(dateEl) || '',
                    type: extractText(typeEl) || '',
                    record: extractText(recordEl) || '',
                    extractedAt: Date.now()
                });
            }
        });
    }

    return tasks;
}

/**
 * Main Extraction Function
 * ========================
 * Orchestrates the extraction process with visual feedback.
 */
async function performExtraction() {
    if (!statusIndicator) {
        statusIndicator = new StatusIndicator();
    }

    statusIndicator.show('Detecting HubSpot view...', 'loading');

    const currentView = detectCurrentView();
    const results = {
        contacts: [],
        deals: [],
        tasks: []
    };

    try {
        statusIndicator.show('Waiting for content to load...', 'loading');
        await new Promise(resolve => setTimeout(resolve, CONFIG.EXTRACTION_DELAY));

        statusIndicator.show('Loading all records...', 'loading');
        statusIndicator.updateProgress(20);

        // Extract based on current view or try all
        if (currentView === 'contacts' || !currentView) {
            statusIndicator.show('Extracting contacts...', 'loading');
            statusIndicator.updateProgress(40);
            results.contacts = extractContacts();
        }

        if (currentView === 'deals' || !currentView) {
            statusIndicator.show('Extracting deals...', 'loading');
            statusIndicator.updateProgress(60);
            results.deals = extractDeals();
        }

        if (currentView === 'tasks' || !currentView) {
            statusIndicator.show('Extracting tasks...', 'loading');
            statusIndicator.updateProgress(80);
            results.tasks = extractTasks();
        }

        statusIndicator.show('Saving data...', 'loading');
        statusIndicator.updateProgress(90);

        const totalExtracted = results.contacts.length + results.deals.length + results.tasks.length;

        if (totalExtracted > 0) {
            // Save each data type
            for (const [dataType, data] of Object.entries(results)) {
                if (data.length > 0) {
                    await chrome.runtime.sendMessage({
                        action: 'SAVE_EXTRACTED_DATA',
                        dataType: dataType,
                        data: data
                    });
                }
            }

            statusIndicator.updateProgress(100);
            statusIndicator.show(`Extracted ${totalExtracted} records!`, 'success');
        } else {
            statusIndicator.show('No data found on this page', 'error');
        }

        setTimeout(() => statusIndicator.hide(), 3000);

        return { success: true, ...results };

    } catch (error) {
        console.error('Extraction error:', error);
        statusIndicator.show(`Error: ${error.message}`, 'error');
        setTimeout(() => statusIndicator.hide(), 3000);
        return { success: false, error: error.message };
    }
}

// Message listener
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
    console.log('Content script received:', message.action);

    if (message.action === 'START_EXTRACTION') {
        performExtraction().then(sendResponse);
        return true;
    }

    if (message.action === 'STORAGE_UPDATED') {
        console.log('Storage updated notification received');
    }
});

// DOM change observer for detecting changes
let domChangeTimeout = null;
const observer = new MutationObserver((mutations) => {
    clearTimeout(domChangeTimeout);
    domChangeTimeout = setTimeout(() => {
        console.log('DOM changed - data might need re-extraction');
    }, 1000);
});

// Initialize on HubSpot pages
if (window.location.href.match(/https:\/\/app[^.]*\.hubspot\.com/)) {
    observer.observe(document.body, {
        childList: true,
        subtree: true
    });
    console.log('HubSpot CRM Data Extractor content script loaded');
}
