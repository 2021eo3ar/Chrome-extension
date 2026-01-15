import React, { useState } from 'react';
import {
    DownloadIcon,
    MoreVerticalIcon,
    FileJsonIcon,
    FileSpreadsheetIcon,
    TrashIcon,
    RefreshCwIcon
} from './Icons';

function Header({ isExtracting, onExtract, onExport, onClearAll, lastSync }) {
    const [dropdownOpen, setDropdownOpen] = useState(false);

    const formatDate = (timestamp) => {
        if (!timestamp) return 'Never';
        const date = new Date(timestamp);
        const now = new Date();
        const diff = now - date;

        if (diff < 60000) return 'Just now';
        if (diff < 3600000) return `${Math.floor(diff / 60000)}m ago`;
        if (diff < 86400000) return `${Math.floor(diff / 3600000)}h ago`;

        return date.toLocaleDateString('en-US', {
            month: 'short',
            day: 'numeric',
            hour: '2-digit',
            minute: '2-digit'
        });
    };

    return (
        <header className="bg-gradient-to-r from-dark-800 to-dark-600 p-4 border-b border-white/10 relative">
            {/* Gradient top border */}
            <div className="absolute top-0 left-0 right-0 h-0.5 bg-gradient-to-r from-indigo-500 to-purple-500" />

            <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                    <div className="w-7 h-7 bg-gradient-to-br from-indigo-500 to-purple-500 rounded-lg flex items-center justify-center text-sm">
                        🔶
                    </div>
                    <h1 className="text-lg font-bold bg-gradient-to-r from-indigo-400 to-purple-400 bg-clip-text text-transparent">
                        HubSpot Extractor
                    </h1>
                </div>

                <div className="flex gap-2">
                    <button
                        onClick={onExtract}
                        disabled={isExtracting}
                        className="flex items-center gap-1.5 px-4 py-2 bg-gradient-to-r from-indigo-500 to-purple-500 
                       rounded-lg text-sm font-semibold text-white shadow-lg shadow-indigo-500/30
                       hover:shadow-indigo-500/50 hover:-translate-y-0.5 transition-all duration-300
                       disabled:opacity-50 disabled:cursor-not-allowed disabled:transform-none"
                    >
                        {isExtracting ? (
                            <RefreshCwIcon className="w-4 h-4 animate-spin" />
                        ) : (
                            <DownloadIcon className="w-4 h-4" />
                        )}
                        <span>{isExtracting ? 'Extracting...' : 'Extract Now'}</span>
                    </button>

                    <div className="relative">
                        <button
                            onClick={() => setDropdownOpen(!dropdownOpen)}
                            className="p-2 bg-dark-700 border border-white/10 rounded-lg text-white
                         hover:bg-white/10 hover:border-white/20 transition-all"
                        >
                            <MoreVerticalIcon className="w-4 h-4" />
                        </button>

                        {dropdownOpen && (
                            <>
                                <div
                                    className="fixed inset-0 z-40"
                                    onClick={() => setDropdownOpen(false)}
                                />
                                <div className="absolute right-0 mt-1 w-44 bg-dark-800 border border-white/10 
                               rounded-lg shadow-xl z-50 animate-fade-in overflow-hidden">
                                    <button
                                        onClick={() => { onExport('json'); setDropdownOpen(false); }}
                                        className="flex items-center gap-2 w-full px-4 py-2.5 text-sm text-gray-300
                               hover:bg-white/5 hover:text-white transition-colors"
                                    >
                                        <FileJsonIcon className="w-4 h-4" />
                                        Export as JSON
                                    </button>
                                    <button
                                        onClick={() => { onExport('csv'); setDropdownOpen(false); }}
                                        className="flex items-center gap-2 w-full px-4 py-2.5 text-sm text-gray-300
                               hover:bg-white/5 hover:text-white transition-colors"
                                    >
                                        <FileSpreadsheetIcon className="w-4 h-4" />
                                        Export as CSV
                                    </button>
                                    <div className="h-px bg-white/10 my-1" />
                                    <button
                                        onClick={() => { onClearAll(); setDropdownOpen(false); }}
                                        className="flex items-center gap-2 w-full px-4 py-2.5 text-sm text-red-400
                               hover:bg-red-500/10 hover:text-red-300 transition-colors"
                                    >
                                        <TrashIcon className="w-4 h-4" />
                                        Clear All Data
                                    </button>
                                </div>
                            </>
                        )}
                    </div>
                </div>
            </div>

            {/* Sync status */}
            <div className="flex items-center gap-2 mt-2 px-3 py-1.5 bg-dark-900/50 rounded-lg text-xs text-gray-400">
                <div className="w-2 h-2 rounded-full bg-green-500 animate-pulse-dot" />
                <RefreshCwIcon className="w-3.5 h-3.5" />
                <span>Last sync: {formatDate(lastSync)}</span>
            </div>
        </header>
    );
}

export default Header;
