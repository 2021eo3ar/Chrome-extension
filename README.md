# HubSpot CRM Data Extractor - Chrome Extension

A powerful Chrome Extension built with **React.js** and **TailwindCSS** that extracts Contacts, Deals, and Tasks from HubSpot CRM, stores them locally, and displays them in a beautiful popup dashboard.

![Version](https://img.shields.io/badge/version-1.0.0-blue.svg)
![Manifest](https://img.shields.io/badge/manifest-v3-green.svg)
![React](https://img.shields.io/badge/React-18.2-61dafb.svg)
![TailwindCSS](https://img.shields.io/badge/TailwindCSS-3.4-06b6d4.svg)

## ✨ Features

### Core Features
- 📊 **Extract Data** - Automatically extract Contacts, Deals, and Tasks from HubSpot
- 💾 **Local Storage** - All data stored securely in Chrome's local storage
- 🔍 **Search & Filter** - Quickly find records with real-time search
- 🗑️ **Delete Records** - Remove individual records with one click
- 🎨 **Modern UI** - Beautiful React dashboard with TailwindCSS dark theme

### Bonus Features
- 📤 **Export Data** - Export to JSON or CSV formats
- 🔄 **Real-time Sync** - Automatic sync across browser tabs using `chrome.storage.onChanged`
- 👁️ **Visual Feedback** - Shadow DOM status indicator during extraction
- 🔔 **DOM Change Detection** - Detects when HubSpot page changes

## 🛠️ Technology Stack

| Requirement | Implementation |
|-------------|----------------|
| Chrome Manifest V3 | ✅ Service worker + content scripts |
| React.js with TailwindCSS | ✅ React 18 + Tailwind 3.4 |
| Shadow DOM | ✅ Style-isolated extraction indicator |
| chrome.storage.local | ✅ Persistent data storage |
| Chrome APIs | ✅ tabs, runtime, storage, scripting |

## 📁 Project Structure

```
hubspot-extractor/
├── src/
│   ├── components/
│   │   ├── Header.jsx      # Header with Extract button
│   │   ├── Tabs.jsx        # Tab navigation
│   │   ├── SearchBar.jsx   # Search input
│   │   ├── RecordList.jsx  # Record cards display
│   │   ├── Footer.jsx      # Footer with stats
│   │   ├── Toast.jsx       # Toast notifications
│   │   └── Icons.jsx       # SVG icons
│   ├── App.jsx             # Main React app
│   ├── main.jsx            # Entry point
│   └── index.css           # TailwindCSS styles
├── public/
│   ├── manifest.json       # Chrome Extension manifest
│   ├── background.js       # Service worker
│   ├── content.js          # DOM extraction script
│   └── icons/              # Extension icons
├── dist/                   # Built extension (load this in Chrome)
├── tailwind.config.js      # Tailwind configuration
├── vite.config.js          # Vite build configuration
└── package.json
```

## 🚀 Installation

### Step 1: Build the Extension
```bash
cd hubspot-extractor
npm install
npm run build
```

### Step 2: Load in Chrome
1. Open Chrome and navigate to `chrome://extensions/`
2. Enable **Developer mode** (toggle in top-right corner)
3. Click **Load unpacked**
4. Select the `dist` folder inside `hubspot-extractor`

### Step 3: Use the Extension
1. Navigate to [HubSpot CRM](https://app.hubspot.com) and log in
2. Go to Contacts, Deals, or Tasks list view
3. Click the extension icon in Chrome toolbar
4. Click **Extract Now** to capture data

## 🔧 DOM Selection Strategy

### Overview
The extension uses a multi-layer approach to extract data from HubSpot's dynamic React-based UI:

### 1. CSS Selectors (Primary Strategy)
```javascript
// Preferred for stable, semantic elements
'table tbody tr'                    // Table rows
'[data-test-id="table-row"]'       // HubSpot test attributes
'[data-selenium-test="object-row"]' // Selenium test attributes
```

**Why CSS Selectors?**
- Fast performance (native browser implementation)
- Easy to maintain
- Works well with HubSpot's data attributes

### 2. Column Header Mapping
```javascript
// Dynamic column detection
const headers = document.querySelectorAll('table thead th');
const nameIdx = headers.findIndex(h => h.text.includes('name'));
```

**Approach:**
- Scans table headers to find column indices
- Maps data correctly regardless of column order
- Handles custom views and hidden columns

### 3. XPath (Fallback Strategy)
Used when CSS selectors fail:
- Complex ancestor/descendant relationships
- Text content matching
- Dynamic class names

### 4. Dynamic Content Handling
```javascript
// MutationObserver for lazy-loaded content
const observer = new MutationObserver((mutations) => {
  // Detect when new data loads
});
observer.observe(document.body, { childList: true, subtree: true });
```

**Handles:**
- React's Virtual DOM updates
- Infinite scroll/pagination
- Lazy-loaded table rows

### 5. View Detection
```javascript
function detectCurrentView() {
  const url = window.location.href;
  if (url.includes('/contacts/')) return 'contacts';
  if (url.includes('/deals/')) return 'deals';
  if (url.includes('/tasks/')) return 'tasks';
  return null;
}
```

## 💾 Storage Schema

### Data Structure
```javascript
{
  "hubspot_data": {
    "contacts": [
      {
        "id": "unique-hash-timestamp",
        "name": "John Doe",
        "email": "john@example.com",
        "phone": "+1 (555) 123-4567",
        "owner": "Sales Rep",
        "extractedAt": 1704067200000,
        "updatedAt": 1704067200000
      }
    ],
    "deals": [
      {
        "id": "unique-hash-timestamp",
        "name": "Enterprise Deal",
        "amount": 50000,
        "stage": "Negotiation",
        "closeDate": "2024-03-15",
        "extractedAt": 1704067200000
      }
    ],
    "tasks": [
      {
        "id": "unique-hash-timestamp",
        "title": "Follow up call",
        "dueDate": "2024-01-20",
        "type": "Call",
        "record": "John Doe (Contact)",
        "extractedAt": 1704067200000
      }
    ],
    "lastSync": 1704067200000
  }
}
```

### Data Integrity Features

| Feature | Implementation |
|---------|---------------|
| **Deduplication** | Records keyed by unique ID; duplicates overwritten |
| **Updates** | Newer extractions update existing records with `updatedAt` |
| **Deletions** | Delete by ID; filtered from storage array |
| **Race Conditions** | Lock mechanism prevents concurrent writes |
| **Timestamps** | `extractedAt` and `updatedAt` for tracking |

## 🎨 Module Implementation

### Module 1: Data Extraction Engine
- Content script extracts from HubSpot's list views
- **Contacts**: name, email, phone, contact owner
- **Deals**: deal name, amount, stage, close date
- **Tasks**: title, due date, task type, associated record

### Module 2: Storage Layer
- Uses `chrome.storage.local` for persistence
- Handles deduplication via Map-based merging
- Race condition protection with async lock
- Maximum ~5MB storage capacity

### Module 3: Popup Dashboard (React + TailwindCSS)
- Tabs for Contacts, Deals, Tasks
- Real-time search/filter
- Delete individual records
- "Extract Now" button
- Last sync timestamp display
- Export to JSON/CSV

### Module 4: Visual Feedback (Shadow DOM)
- Extraction status indicator injected into page
- Complete style isolation from HubSpot CSS
- Shows: loading, progress, success, error states

## 🔄 Message Passing Architecture

```
┌─────────────┐     ┌─────────────────┐     ┌───────────────┐
│   Popup     │────▶│  Background.js  │────▶│ Content.js    │
│  (React)    │     │ (Service Worker)│     │ (DOM Access)  │
└─────────────┘     └─────────────────┘     └───────────────┘
      │                     │                       │
      │                     ▼                       │
      └─────────────▶┌─────────────┐◀───────────────┘
                     │ Chrome      │
                     │ Storage     │
                     └─────────────┘
```

## 🧪 Testing Checklist

- [ ] Load extension in Chrome from `dist` folder
- [ ] Navigate to HubSpot Contacts list
- [ ] Click "Extract Now" - verify status indicator appears
- [ ] Check popup shows extracted contacts with correct fields
- [ ] Switch to Deals tab, extract deals
- [ ] Switch to Tasks tab, extract tasks
- [ ] Search for a specific record
- [ ] Delete a record
- [ ] Export data as JSON
- [ ] Export data as CSV
- [ ] Refresh page - verify data persists
- [ ] Open second tab - verify real-time sync

## 📝 Development

```bash
# Install dependencies
npm install

# Run development server
npm run dev

# Build for production
npm run build
```

## 📄 License

MIT License

---

Built with ❤️ using React.js and TailwindCSS for the HubSpot community
