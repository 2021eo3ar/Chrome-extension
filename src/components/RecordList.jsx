import React from 'react';
import { TrashIcon, UserIcon, DollarSignIcon, ClipboardListIcon } from './Icons';

function RecordList({ records, type, isLoading, onDelete, searchQuery }) {
    if (isLoading) {
        return (
            <div className="flex-1 flex flex-col items-center justify-center p-8">
                <div className="w-10 h-10 border-3 border-dark-700 border-t-indigo-500 rounded-full animate-spin" />
                <p className="mt-4 text-sm text-gray-400">Loading data...</p>
            </div>
        );
    }

    if (records.length === 0) {
        const emptyConfig = {
            contacts: { icon: '👥', message: 'No contacts extracted yet. Navigate to HubSpot Contacts and click "Extract Now".' },
            deals: { icon: '💰', message: 'No deals extracted yet. Navigate to HubSpot Deals and click "Extract Now".' },
            tasks: { icon: '📋', message: 'No tasks extracted yet. Navigate to HubSpot Tasks and click "Extract Now".' }
        };

        const config = emptyConfig[type];

        return (
            <div className="flex-1 flex flex-col items-center justify-center p-8 text-center animate-fade-in">
                <div className="text-5xl mb-4 opacity-50">{config.icon}</div>
                <h3 className="text-base font-semibold text-gray-300 mb-2">
                    No {type} found
                </h3>
                <p className="text-sm text-gray-500 max-w-[280px] leading-relaxed">
                    {searchQuery ? 'Try a different search term' : config.message}
                </p>
            </div>
        );
    }

    return (
        <div className="flex-1 overflow-y-auto p-3 space-y-2">
            {records.map((record, index) => (
                <RecordCard
                    key={record.id}
                    record={record}
                    type={type}
                    onDelete={() => {
                        if (window.confirm('Delete this record?')) {
                            onDelete(type, record.id);
                        }
                    }}
                    delay={index * 50}
                />
            ))}
        </div>
    );
}

function RecordCard({ record, type, onDelete, delay }) {
    const IconComponent = type === 'contacts' ? UserIcon : type === 'deals' ? DollarSignIcon : ClipboardListIcon;

    const formatCurrency = (amount) => {
        if (!amount && amount !== 0) return '-';
        return new Intl.NumberFormat('en-US', {
            style: 'currency',
            currency: 'USD',
            minimumFractionDigits: 0
        }).format(amount);
    };

    return (
        <div
            className="group bg-gradient-to-r from-dark-800 to-dark-600 border border-white/10 
                 rounded-lg p-4 transition-all duration-300
                 hover:border-indigo-500/30 hover:translate-x-1 relative
                 animate-slide-in"
            style={{ animationDelay: `${delay}ms` }}
        >
            {/* Left accent bar */}
            <div className="absolute left-0 top-0 w-0.5 h-full bg-gradient-to-b from-indigo-500 to-purple-500 
                      rounded-l-lg opacity-0 group-hover:opacity-100 transition-opacity" />

            <div className="flex items-start justify-between mb-2">
                <div className="flex items-center gap-2">
                    <div className="w-8 h-8 bg-dark-700 rounded-md flex items-center justify-center">
                        <IconComponent className="w-5 h-5 text-gray-400" />
                    </div>
                    <span className="font-semibold text-white">
                        {type === 'contacts' ? record.name : type === 'deals' ? record.name : record.title}
                    </span>
                </div>
                <button
                    onClick={onDelete}
                    className="p-1.5 rounded-md text-gray-500 opacity-0 group-hover:opacity-100
                     hover:bg-red-500/20 hover:text-red-400 transition-all"
                >
                    <TrashIcon className="w-4 h-4" />
                </button>
            </div>

            <div className="grid grid-cols-2 gap-2">
                {type === 'contacts' && (
                    <>
                        <Field label="Email" value={record.email} highlight />
                        <Field label="Phone" value={record.phone} />
                        <Field label="Owner" value={record.owner} fullWidth />
                    </>
                )}
                {type === 'deals' && (
                    <>
                        <Field label="Amount" value={formatCurrency(record.amount)} badge="green" />
                        <Field label="Stage" value={record.stage} badge="indigo" />
                        <Field label="Close Date" value={record.closeDate} fullWidth />
                    </>
                )}
                {type === 'tasks' && (
                    <>
                        <Field label="Due Date" value={record.dueDate} />
                        <Field label="Type" value={record.type} />
                        <Field label="Associated Record" value={record.record} fullWidth />
                    </>
                )}
            </div>
        </div>
    );
}

function Field({ label, value, fullWidth, highlight, badge }) {
    const badgeColors = {
        green: 'bg-green-500/20 text-green-400',
        indigo: 'bg-indigo-500/20 text-indigo-400'
    };

    return (
        <div className={`flex flex-col gap-0.5 ${fullWidth ? 'col-span-2' : ''}`}>
            <span className="text-[10px] uppercase tracking-wider text-gray-500 font-semibold">
                {label}
            </span>
            {badge ? (
                <span className={`inline-flex w-fit px-2 py-0.5 rounded-full text-xs font-semibold ${badgeColors[badge]}`}>
                    {value || '-'}
                </span>
            ) : (
                <span className={`text-xs break-words ${highlight ? 'text-indigo-400 font-medium' : 'text-gray-400'}`}>
                    {value || '-'}
                </span>
            )}
        </div>
    );
}

export default RecordList;
