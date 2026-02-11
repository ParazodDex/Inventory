import React, { useState } from 'react';
import Sidebar from './Sidebar.jsx';

function SupplyMonitoring() {
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const toggleSidebar = () => {
    setSidebarOpen(!sidebarOpen);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-200">
      <Sidebar isOpen={sidebarOpen} onClose={() => setSidebarOpen(false)} />

      <div className="bg-white shadow-md p-4 mb-6">
        <button 
          className="flex flex-col gap-1 w-8 h-8 cursor-pointer border-none bg-transparent hover:opacity-70"
          onClick={toggleSidebar}
        >
          <span className="block w-full h-0.5 bg-gradient-to-r from-purple-500 to-purple-700"></span>
          <span className="block w-full h-0.5 bg-gradient-to-r from-purple-500 to-purple-700"></span>
          <span className="block w-full h-0.5 bg-gradient-to-r from-purple-500 to-purple-700"></span>
        </button>
        <h1 className="text-3xl font-bold text-gray-800 mt-2">📊 Supply Monitoring</h1>
      </div>

      <div className="max-w-7xl mx-auto p-6">
        <div className="bg-white rounded-lg shadow-md p-8 text-center">
          <h3 className="text-2xl font-bold text-gray-800 mb-4">Coming Soon</h3>
          <p className="text-gray-600">Monitor stock levels, low stock alerts, and supply transactions.</p>
        </div>
      </div>
    </div>
  );
}

export default SupplyMonitoring;
