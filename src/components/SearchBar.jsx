import React from 'react';
import { SearchIcon } from './Icons';

function SearchBar({ value, onChange, placeholder }) {
    return (
        <div className="p-3 bg-dark-800 border-b border-white/10">
            <div className="relative flex items-center">
                <SearchIcon className="absolute left-3 w-4 h-4 text-gray-500 pointer-events-none" />
                <input
                    type="text"
                    value={value}
                    onChange={(e) => onChange(e.target.value)}
                    placeholder={placeholder}
                    className="w-full pl-10 pr-4 py-2 bg-dark-700 border border-white/10 rounded-lg
                     text-white text-sm placeholder-gray-500
                     focus:outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20
                     transition-all duration-300"
                />
            </div>
        </div>
    );
}

export default SearchBar;
