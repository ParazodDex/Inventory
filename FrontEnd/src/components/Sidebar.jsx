import React from 'react';
import { useNavigate } from 'react-router-dom';

function Sidebar({ isOpen, onClose }) {
  const navigate = useNavigate();

  const modules = [
    { id: 'inventory', name: 'Inventory Management', icon: '📦', color: '#667eea' },
    { id: 'supply', name: 'Supply Monitoring', icon: '📊', color: '#f093fb' },
    { id: 'borrow', name: 'Borrow / Return System', icon: '🔄', color: '#4facfe' },
    { id: 'reports', name: 'Reports', icon: '📈', color: '#43e97b' },
    { id: 'users', name: 'User Management', icon: '👥', color: '#fa709a' }
  ];

  const handleModuleClick = (module) => {
    onClose();
    if (module === 'dashboard') {
      navigate('/dashboard');
    } else {
      navigate(`/${module}`);
    }
  };

  return (
    <>
      {/* Sidebar */}
      <div className={`fixed top-0 ${isOpen ? 'left-0' : '-left-80'} w-80 h-screen bg-white shadow-2xl transition-all duration-300 z-[1001] overflow-y-auto`}>
        <div className="bg-gradient-to-r from-purple-500 to-purple-700 text-white p-5 flex justify-between items-center">
          <h2 className="text-2xl font-bold m-0">📋 Navigation</h2>
          <button 
            className="bg-white bg-opacity-20 border-0 text-white w-9 h-9 rounded-full cursor-pointer text-lg flex items-center justify-center hover:bg-opacity-30 hover:rotate-90 transition-all duration-300" 
            onClick={onClose}
          >
            ✕
          </button>
        </div>
        
        <nav className="py-2">
          <div 
            className="flex items-center px-5 py-4 cursor-pointer transition-all duration-300 gap-4 border-l-4 border-transparent hover:bg-gray-50 hover:border-purple-500"
            onClick={() => handleModuleClick('dashboard')}
          >
            <span className="w-12 h-12 rounded-xl flex items-center justify-center text-2xl flex-shrink-0" style={{ backgroundColor: '#667eea' }}>🏠</span>
            <div className="flex-1">
              <h4 className="m-0 mb-1 text-base text-gray-800 font-semibold">Dashboard</h4>
              <p className="m-0 text-xs text-gray-500">Return to main dashboard</p>
            </div>
            <span className="text-gray-400">→</span>
          </div>
          
          {modules.map(module => (
            <div
              key={module.id}
              className="flex items-center px-5 py-4 cursor-pointer transition-all duration-300 gap-4 border-l-4 border-transparent hover:bg-gray-50 hover:border-purple-500"
              onClick={() => handleModuleClick(module.id)}
            >
              <span className="w-12 h-12 rounded-xl flex items-center justify-center text-2xl flex-shrink-0" style={{ backgroundColor: module.color }}>
                {module.icon}
              </span>
              <div className="flex-1">
                <h4 className="m-0 text-base text-gray-800 font-semibold">{module.name}</h4>
              </div>
              <span className="text-gray-400">→</span>
            </div>
          ))}
        </nav>
      </div>

      {/* Overlay */}
      {isOpen && <div className="fixed inset-0 bg-black bg-opacity-50 z-[1000]" onClick={onClose}></div>}
    </>
  );
}

export default Sidebar;
