import React from 'react';
import { CheckIcon, AlertCircleIcon } from './Icons';

function Toast({ message, type }) {
    return (
        <div className="fixed bottom-4 left-1/2 -translate-x-1/2 z-50 animate-slide-in">
            <div className={`flex items-center gap-2 px-4 py-2.5 rounded-lg shadow-xl
                       bg-dark-800 border
                       ${type === 'success' ? 'border-green-500' : 'border-red-500'}`}>
                {type === 'success' ? (
                    <CheckIcon className="w-4 h-4 text-green-500" />
                ) : (
                    <AlertCircleIcon className="w-4 h-4 text-red-500" />
                )}
                <span className="text-sm text-white">{message}</span>
            </div>
        </div>
    );
}

export default Toast;
