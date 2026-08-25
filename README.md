# HubSpot CRM Data Extractor

A **Manifest V3 Chrome extension** that extracts Contacts, Deals, and Tasks from HubSpot CRM pages and provides a local dashboard for searching, filtering, managing, and exporting the collected data.

The project focuses on browser extension architecture, DOM extraction from a dynamic React application, cross-context messaging, and reliable local data persistence.

---

## ✨ What It Does

The extension can:

* Extract **Contacts, Deals, and Tasks** from HubSpot list views
* Store extracted data locally using `chrome.storage.local`
* Search and filter extracted records
* Delete individual records
* Export data as **JSON or CSV**
* Synchronize stored data across browser tabs
* Detect changes to HubSpot's dynamically rendered pages
* Display extraction progress directly inside the HubSpot page
* Preserve data across browser reloads

---

## 🖥️ How It Works

```text id="mz8s4f"
                ┌──────────────────────┐
                │     HubSpot CRM      │
                │                      │
                │ Contacts / Deals /   │
                │ Tasks                │
                └──────────┬───────────┘
                           │
                           ▼
                ┌──────────────────────┐
                │    Content Script    │
                │                      │
                │ DOM Extraction        │
                │ MutationObserver      │
                └──────────┬───────────┘
                           │
                           │ Chrome Messages
                           ▼
                ┌──────────────────────┐
                │   Background Worker  │
                │      (MV3)           │
                │                      │
                │ Message Coordination │
                │ Storage Operations   │
                └──────────┬───────────┘
                           │
                           ▼
                ┌──────────────────────┐
                │ chrome.storage.local │
                │                      │
                │ Contacts             │
                │ Deals                │
                │ Tasks                │
                └──────────┬───────────┘
                           │
                           ▼
                ┌──────────────────────┐
                │     React Popup      │
                │                      │
                │ Search / Filter      │
                │ Delete / Export      │
                │ Last Sync            │
                └──────────────────────┘
```

---

## 🧠 The Interesting Part: DOM Extraction

HubSpot's interface is dynamically rendered, so extracting data is not as simple as selecting a fixed set of elements.

The extension uses multiple strategies depending on what is available on the page.

### 1. CSS Selectors

Stable and semantic selectors are preferred:

```js id="15d1ba"
'table tbody tr'
'[data-test-id="table-row"]'
'[data-selenium-test="object-row"]'
```

These provide the fastest and simplest extraction path when the required elements are available.

### 2. Dynamic Column Mapping

Rather than relying on a hard-coded column order, the extractor examines table headers and determines where specific fields are located.

For example:

```text id="0v3x8e"
Name → column 1
Email → column 3
Owner → column 5
```

This allows extraction to continue working when users customize the visible columns or change their order.

### 3. XPath Fallback

When CSS selectors are insufficient, XPath is used as a fallback for more complex DOM relationships and text-based matching.

### 4. Dynamic Content Detection

HubSpot uses a dynamic React-based interface, so content can appear after the initial page load.

The extension uses `MutationObserver` to detect DOM changes and handle:

* lazy-loaded rows
* virtual DOM updates
* infinite scrolling
* newly rendered table content

### 5. View Detection

The extension identifies the current HubSpot view from the page URL:

```text id="mefwns"
 /contacts/ → Contacts
 /deals/    → Deals
 /tasks/    → Tasks
```

---

## 🔄 Message Passing Architecture

Chrome extension components cannot all directly access the same browser context.

The extension therefore separates responsibilities across the popup, service worker, and content script.

```text id="6jxtdo"
┌──────────────┐
│    Popup     │
│   React UI   │
└──────┬───────┘
       │
       │ Chrome Runtime Messages
       ▼
┌──────────────────┐
│ Background Worker│
│   background.js  │
└────────┬─────────┘
         │
         │ Chrome Runtime Messages
         ▼
┌──────────────────┐
│  Content Script  │
│    content.js    │
│                  │
│   DOM Access     │
└────────┬─────────┘
         │
         ▼
┌──────────────────┐
│ chrome.storage   │
│      .local      │
└──────────────────┘
```

This keeps page-level DOM access inside the content script while the service worker coordinates communication and storage operations.

---

## 💾 Local Storage & Data Integrity

Extracted records are stored under a shared `hubspot_data` structure.

A simplified representation looks like:

```json id="rj51el"
{
  "hubspot_data": {
    "contacts": [],
    "deals": [],
    "tasks": [],
    "lastSync": 1704067200000
  }
}
```

Each record contains identifiers and timestamps that allow the storage layer to distinguish new data from existing data.

### Data integrity mechanisms

| Concern           | Approach                                  |
| ----------------- | ----------------------------------------- |
| Duplicate records | Records are keyed by unique identifiers   |
| Updates           | Newer extraction updates existing records |
| Deletion          | Records are removed by ID                 |
| Concurrent writes | Async lock protects storage updates       |
| Tracking          | `extractedAt` / `updatedAt` timestamps    |
| Persistence       | `chrome.storage.local`                    |

The storage layer also uses map-based merging to deduplicate extracted records. ([github.com](https://github.com/2021eo3ar/Chrome-extension))

---

## 📦 Data Extracted

### Contacts

```text id="0jt0t7"
- Name
- Email
- Phone
- Contact Owner
- Extraction timestamp
- Update timestamp
```

### Deals

```text id="z2lu7e"
- Deal Name
- Amount
- Stage
- Close Date
- Extraction timestamp
```

### Tasks

```text id="hw4a8j"
- Title
- Due Date
- Task Type
- Associated Record
- Extraction timestamp
```

---

## 🎨 Popup Dashboard

The popup is implemented using **React + Tailwind CSS**.

It provides:

* Contacts / Deals / Tasks tabs
* Search and filtering
* Delete actions
* Extraction controls
* Last-sync information
* JSON export
* CSV export

The UI is intentionally kept separate from the page-level extraction logic.

---

## 👁️ Extraction Status UI

The extension injects a status indicator into the HubSpot page using **Shadow DOM**.

This provides visual feedback while keeping the extension's styles isolated from HubSpot's own CSS.

The indicator supports states such as:

```text id="o8n6h3"
Loading
   ↓
Progress
   ↓
Success / Error
```

Using Shadow DOM prevents the injected UI from inheriting or accidentally modifying styles from the host application.

---

## 🛠️ Technology Stack

| Category              | Technology                        |
| --------------------- | --------------------------------- |
| Extension Platform    | Chrome Manifest V3                |
| UI                    | React 18                          |
| Styling               | Tailwind CSS                      |
| Build Tool            | Vite                              |
| Browser Storage       | `chrome.storage.local`            |
| Background Processing | Chrome Service Worker             |
| Page Integration      | Content Scripts                   |
| Browser APIs          | tabs, runtime, storage, scripting |
| DOM Observation       | MutationObserver                  |
| UI Isolation          | Shadow DOM                        |

---

## 📁 Project Structure

```text id="5jf9x3"
Chrome-extension/
│
├── public/
│   ├── manifest.json
│   ├── background.js
│   ├── content.js
│   └── icons/
│
├── src/
│   ├── components/
│   │   ├── Header.jsx
│   │   ├── Tabs.jsx
│   │   ├── SearchBar.jsx
│   │   ├── RecordList.jsx
│   │   ├── Footer.jsx
│   │   ├── Toast.jsx
│   │   └── Icons.jsx
│   │
│   ├── App.jsx
│   ├── main.jsx
│   └── index.css
│
├── tailwind.config.js
├── vite.config.js
├── package.json
└── README.md
```

---

## 🚀 Installation

### Prerequisites

* Google Chrome
* Node.js
* npm

### 1. Clone the repository

```bash id="5xyb6k"
git clone https://github.com/2021eo3ar/Chrome-extension.git
cd Chrome-extension
```

### 2. Install dependencies

```bash id="c4y9v8"
npm install
```

### 3. Build the extension

```bash id="hp8rsi"
npm run build
```

This generates the production extension bundle.

### 4. Load the extension into Chrome

1. Open `chrome://extensions/`
2. Enable **Developer mode**
3. Click **Load unpacked**
4. Select the generated `dist` directory

### 5. Use the extension

1. Log in to HubSpot
2. Open a Contacts, Deals, or Tasks list view
3. Open the extension from the Chrome toolbar
4. Select **Extract Now**
5. View the extracted records in the popup dashboard

---

## 🧪 Manual Testing Checklist

The current project can be manually verified through the following flows:

* [ ] Load the extension from `dist`
* [ ] Open HubSpot Contacts
* [ ] Extract contact records
* [ ] Verify extracted fields
* [ ] Extract Deals
* [ ] Extract Tasks
* [ ] Search for a record
* [ ] Delete a record
* [ ] Export JSON
* [ ] Export CSV
* [ ] Reload the browser and verify persistence
* [ ] Open another tab and verify storage synchronization
* [ ] Verify extraction status feedback

---

## ⚠️ Limitations

This extension extracts information from HubSpot's rendered DOM rather than through an official HubSpot API.

That means changes to HubSpot's:

* DOM structure
* selectors
* page layout
* URL patterns
* rendering behavior

may require updates to the extraction logic.

The extension also uses `chrome.storage.local`, so its persistence capacity is limited by Chrome's extension storage constraints.

---

## 🔮 Possible Improvements

* [ ] Add automated unit/integration tests for extraction logic
* [ ] Improve selector fallback strategies
* [ ] Add configurable extraction fields
* [ ] Add pagination-aware extraction controls
* [ ] Add larger-scale data export workflows
* [ ] Add optional backend synchronization
* [ ] Add Chrome Web Store packaging
* [ ] Add better telemetry/error reporting for failed extraction
* [ ] Type the codebase with TypeScript

---

## 📜 License

MIT License

---

<p align="center">
  Built with React, Chrome Extension APIs, and a lot of DOM inspection.
</p>
