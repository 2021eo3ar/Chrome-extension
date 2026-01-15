import React from 'react';

function Footer({ totalRecords }) {
    return (
        <footer className="flex items-center justify-between px-4 py-2 bg-dark-800 border-t border-white/10">
            <div className="flex items-center gap-4">
                <div className="flex items-center gap-1.5 text-xs text-gray-500">
                    <span>Total:</span>
                    <strong className="text-gray-300">{totalRecords} records</strong>
                </div>
            </div>
            <span className="text-[10px] text-gray-600">v1.0.0</span>
        </footer>
    );
}

export default Footer;
