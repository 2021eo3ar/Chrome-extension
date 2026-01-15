import React from 'react';
import { UserIcon, DollarSignIcon, ClipboardListIcon } from './Icons';

const tabConfig = [
    { id: 'contacts', label: 'Contacts', Icon: UserIcon },
    { id: 'deals', label: 'Deals', Icon: DollarSignIcon },
    { id: 'tasks', label: 'Tasks', Icon: ClipboardListIcon }
];

function Tabs({ activeTab, onTabChange, counts }) {
    return (
        <div className="flex gap-1 p-1 bg-dark-800 border-b border-white/10">
            {tabConfig.map(({ id, label, Icon }) => (
                <button
                    key={id}
                    onClick={() => onTabChange(id)}
                    className={`flex-1 flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg
                      text-sm font-semibold transition-all duration-300
                      ${activeTab === id
                            ? 'bg-gradient-to-r from-indigo-500 to-purple-500 text-white shadow-lg shadow-indigo-500/30'
                            : 'text-gray-400 hover:text-white hover:bg-white/5'
                        }`}
                >
                    <Icon className="w-4 h-4" />
                    <span>{label}</span>
                    <span className={`px-2 py-0.5 rounded-full text-xs font-bold
                           ${activeTab === id ? 'bg-white/20' : 'bg-dark-700'}`}>
                        {counts[id]}
                    </span>
                </button>
            ))}
        </div>
    );
}

export default Tabs;
