import React, { useState, useEffect, useCallback } from 'react';
import Header from './components/Header';
import Tabs from './components/Tabs';
import SearchBar from './components/SearchBar';
import RecordList from './components/RecordList';
import Footer from './components/Footer';
import Toast from './components/Toast';

// Initial state
const initialData = {
    contacts: [],
    deals: [],
    tasks: [],
    lastSync: null
};

function App() {
    const [activeTab, setActiveTab] = useState('contacts');
    const [data, setData] = useState(initialData);
    const [searchQuery, setSearchQuery] = useState('');
    const [isLoading, setIsLoading] = useState(true);
    const [isExtracting, setIsExtracting] = useState(false);
    const [toast, setToast] = useState(null);

    // Show toast notification
    const showToast = useCallback((message, type = 'success') => {
        setToast({ message, type });
        setTimeout(() => setToast(null), 3000);
    }, []);

    // Load stored data on mount
    useEffect(() => {
        loadStoredData();

        // Listen for storage changes (real-time sync)
        if (typeof chrome !== 'undefined' && chrome.storage) {
            chrome.storage.onChanged.addListener((changes, namespace) => {
                if (namespace === 'local' && changes.hubspot_data) {
                    setData(changes.hubspot_data.newValue);
                }
            });
        }
    }, []);

    // Load data from chrome storage
    const loadStoredData = async () => {
        try {
            if (typeof chrome !== 'undefined' && chrome.runtime) {
                const response = await chrome.runtime.sendMessage({ action: 'GET_STORED_DATA' });
                if (response.success) {
                    setData(response.data);
                }
            }
        } catch (error) {
            console.error('Failed to load data:', error);
        }
        setIsLoading(false);
    };

    // Trigger extraction
    const handleExtract = async () => {
        setIsExtracting(true);
        try {
            if (typeof chrome !== 'undefined' && chrome.runtime) {
                const response = await chrome.runtime.sendMessage({ action: 'EXTRACT_DATA' });
                if (response.success) {
                    showToast('Data extracted successfully!', 'success');
                    await loadStoredData();
                } else {
                    showToast(response.error || 'Extraction failed', 'error');
                }
            } else {
                showToast('Please open this in Chrome extension', 'error');
            }
        } catch (error) {
            showToast('Failed to connect to HubSpot page', 'error');
        }
        setIsExtracting(false);
    };

    // Delete a record
    const handleDelete = async (dataType, recordId) => {
        try {
            if (typeof chrome !== 'undefined' && chrome.runtime) {
                const response = await chrome.runtime.sendMessage({
                    action: 'DELETE_RECORD',
                    dataType,
                    recordId
                });
                if (response.success) {
                    showToast('Record deleted', 'success');
                    await loadStoredData();
                } else {
                    showToast('Failed to delete record', 'error');
                }
            }
        } catch (error) {
            showToast('Error deleting record', 'error');
        }
    };

    // Export data
    const handleExport = async (format) => {
        try {
            if (typeof chrome !== 'undefined' && chrome.runtime) {
                const response = await chrome.runtime.sendMessage({
                    action: 'EXPORT_DATA',
                    format
                });
                if (response.success) {
                    const blob = new Blob([response.data], {
                        type: format === 'json' ? 'application/json' : 'text/csv'
                    });
                    const url = URL.createObjectURL(blob);
                    const a = document.createElement('a');
                    a.href = url;
                    a.download = response.filename;
                    a.click();
                    URL.revokeObjectURL(url);
                    showToast(`Exported as ${format.toUpperCase()}`, 'success');
                } else {
                    showToast('Export failed', 'error');
                }
            }
        } catch (error) {
            showToast('Error exporting data', 'error');
        }
    };

    // Clear all data
    const handleClearAll = async () => {
        if (!window.confirm('Are you sure you want to delete all extracted data?')) return;

        try {
            if (typeof chrome !== 'undefined' && chrome.runtime) {
                const response = await chrome.runtime.sendMessage({ action: 'CLEAR_ALL_DATA' });
                if (response.success) {
                    showToast('All data cleared', 'success');
                    await loadStoredData();
                } else {
                    showToast('Failed to clear data', 'error');
                }
            }
        } catch (error) {
            showToast('Error clearing data', 'error');
        }
    };

    // Filter data based on search
    const filterData = (records) => {
        if (!searchQuery.trim()) return records;
        const query = searchQuery.toLowerCase();
        return records.filter(record =>
            Object.values(record).some(value =>
                String(value).toLowerCase().includes(query)
            )
        );
    };

    const filteredRecords = filterData(data[activeTab] || []);
    const totalRecords = (data.contacts?.length || 0) + (data.deals?.length || 0) + (data.tasks?.length || 0);

    return (
        <div className="flex flex-col h-screen max-h-[600px] bg-dark-900">
            <Header
                isExtracting={isExtracting}
                onExtract={handleExtract}
                onExport={handleExport}
                onClearAll={handleClearAll}
                lastSync={data.lastSync}
            />

            <Tabs
                activeTab={activeTab}
                onTabChange={(tab) => { setActiveTab(tab); setSearchQuery(''); }}
                counts={{
                    contacts: data.contacts?.length || 0,
                    deals: data.deals?.length || 0,
                    tasks: data.tasks?.length || 0
                }}
            />

            <SearchBar
                value={searchQuery}
                onChange={setSearchQuery}
                placeholder={`Search ${activeTab}...`}
            />

            <RecordList
                records={filteredRecords}
                type={activeTab}
                isLoading={isLoading}
                onDelete={handleDelete}
                searchQuery={searchQuery}
            />

            <Footer totalRecords={totalRecords} />

            {toast && <Toast message={toast.message} type={toast.type} />}
        </div>
    );
}

export default App;
