import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import authService from '../services/authService';

function Dashboard() {
  const [user, setUser] = useState(null);
  const [showLogoutModal, setShowLogoutModal] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [showNotificationsPanel, setShowNotificationsPanel] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [isLoadingNotifications, setIsLoadingNotifications] = useState(false);
  const [notificationCounts, setNotificationCounts] = useState({
    out_of_stock: 0,
    low_stock: 0,
    poor_condition: 0,
    overdue: 0,
    due_soon: 0,
    total: 0
  });
  const [stats, setStats] = useState({
    totalItems: 0,
    categories: 0,
    borrowed: 0,
    lowStock: 0
  });
  const navigate = useNavigate();

  useEffect(() => {
    const currentUser = authService.getCurrentUser();
    if (!currentUser) {
      window.location.href = '/login';
    } else {
      setUser(currentUser);
      loadDashboardData();
    }
  }, []);

  const loadDashboardData = async () => {
    if (isLoadingNotifications) {
      console.log('Already loading, skipping...');
      return;
    }
    
    setIsLoadingNotifications(true);
    try {
      // Load data sequentially to avoid race conditions
      await fetchNotifications();
      await fetchNotificationCounts();
      await fetchDashboardStats();
    } catch (error) {
      console.error('Error loading dashboard data:', error);
    } finally {
      setIsLoadingNotifications(false);
    }
  };

  const handleLogout = () => {
    setSidebarOpen(false);
    setShowLogoutModal(true);
  };

  const confirmLogout = () => {
    authService.logout();
    window.location.href = '/login';
  };

  const cancelLogout = () => {
    setShowLogoutModal(false);
  };

  const handleModuleClick = (module) => {
    setSidebarOpen(false);
    navigate(`/${module}`);
  };

  const toggleSidebar = () => {
    setSidebarOpen(!sidebarOpen);
  };

  const fetchNotifications = async () => {
    try {
      const token = authService.getToken();
      const response = await axios.get('http://localhost:5000/api/notifications/all', {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (response.data.success) {
        setNotifications(response.data.notifications);
      }
    } catch (error) {
      console.error('Error fetching notifications:', error);
    }
  };

  const fetchNotificationCounts = async () => {
    try {
      const token = authService.getToken();
      const response = await axios.get('http://localhost:5000/api/notifications/counts', {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (response.data.success) {
        setNotificationCounts(response.data.counts);
      }
    } catch (error) {
      console.error('Error fetching notification counts:', error);
    }
  };

  const fetchDashboardStats = async () => {
    try {
      const token = authService.getToken();
      
      // Fetch total items
      const itemsResponse = await axios.get('http://localhost:5000/api/inventory/items?page=1&limit=1', {
        headers: { Authorization: `Bearer ${token}` }
      });
      
      // Fetch categories
      const categoriesResponse = await axios.get('http://localhost:5000/api/inventory/categories', {
        headers: { Authorization: `Bearer ${token}` }
      });
      
      // Fetch borrowed count
      const borrowedResponse = await axios.get('http://localhost:5000/api/borrow/transactions?status=Borrowed&page=1&limit=1', {
        headers: { Authorization: `Bearer ${token}` }
      });

      setStats({
        totalItems: itemsResponse.data.pagination?.totalItems || 0,
        categories: categoriesResponse.data.data?.length || 0,
        borrowed: borrowedResponse.data.pagination?.totalItems || 0,
        lowStock: 0 // Will be updated from notification counts
      });
    } catch (error) {
      console.error('Error fetching dashboard stats:', error);
    }
  };

  const toggleNotificationsPanel = () => {
    setShowNotificationsPanel(!showNotificationsPanel);
  };

  const getNotificationIcon = (type) => {
    switch (type) {
      case 'out_of_stock': return '🚫';
      case 'low_stock': return '⚠️';
      case 'poor_condition': return '🔧';
      case 'overdue': return '🔴';
      case 'due_soon': return '⏰';
      default: return '📢';
    }
  };

  const getSeverityColor = (severity) => {
    switch (severity) {
      case 'critical': return 'bg-red-100 border-red-300 text-red-800';
      case 'warning': return 'bg-yellow-100 border-yellow-300 text-yellow-800';
      case 'info': return 'bg-blue-100 border-blue-300 text-blue-800';
      default: return 'bg-gray-100 border-gray-300 text-gray-800';
    }
  };

  if (!user) {
    return <div className="loading">Loading...</div>;
  }

  const modules = [
    {
      id: 'inventory',
      name: 'Inventory Management',
      icon: '📦',
      description: 'Add, edit, delete items and manage locations',
      color: '#667eea'
    },
    {
      id: 'supply',
      name: 'Supply Monitoring',
      icon: '📊',
      description: 'Monitor stock levels and supplies',
      color: '#f093fb'
    },
    {
      id: 'borrow',
      name: 'Borrow / Return System',
      icon: '🔄',
      description: 'Manage item borrowing and returns',
      color: '#4facfe'
    },
    {
      id: 'reports',
      name: 'Reports',
      icon: '📈',
      description: 'Generate and view system reports',
      color: '#43e97b'
    },
    {
      id: 'users',
      name: 'User Management',
      icon: '👥',
      description: 'Manage system users and permissions',
      color: '#fa709a'
    }
  ];

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-200">
      {showLogoutModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg shadow-2xl p-6 max-w-md w-full mx-4">
            <h3 className="text-2xl font-bold mb-4 text-gray-800">Confirm Logout</h3>
            <p className="mb-6 text-gray-600">Are you sure you want to logout?</p>
            <div className="flex gap-3 justify-end">
              <button onClick={confirmLogout} className="px-6 py-2 bg-gradient-to-r from-red-500 to-red-600 text-white rounded-lg font-semibold hover:shadow-lg transition-all">
                Yes, Logout
              </button>
              <button onClick={cancelLogout} className="px-6 py-2 bg-gray-300 text-gray-700 rounded-lg font-semibold hover:bg-gray-400 transition-colors">
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Sidebar */}
      <div className={`fixed top-0 ${sidebarOpen ? 'left-0' : '-left-80'} w-80 h-screen bg-white shadow-2xl transition-all duration-300 z-[1001] overflow-y-auto`}>
        <div className="bg-gradient-to-r from-purple-500 to-purple-700 text-white p-5 flex justify-between items-center">
          <h2 className="text-2xl font-bold m-0">📋 Modules</h2>
          <button 
            className="bg-white bg-opacity-20 border-0 text-white w-9 h-9 rounded-full cursor-pointer text-lg flex items-center justify-center hover:bg-opacity-30 hover:rotate-90 transition-all duration-300" 
            onClick={toggleSidebar}
          >
            ✕
          </button>
        </div>
        
        <nav className="py-2">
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
                <h4 className="m-0 mb-1 text-base text-gray-800 font-semibold">{module.name}</h4>
                <p className="m-0 text-xs text-gray-500">{module.description}</p>
              </div>
              <span className="text-gray-400">→</span>
            </div>
          ))}
        </nav>

        <div className="p-5 border-t border-gray-200">
          <button onClick={handleLogout} className="w-full bg-gradient-to-r from-red-500 to-red-600 text-white px-6 py-3 rounded-lg font-semibold hover:shadow-lg transition-all">
            🚪 Logout
          </button>
        </div>
      </div>

      {/* Overlay */}
      {sidebarOpen && <div className="fixed inset-0 bg-black bg-opacity-50 z-[1000]" onClick={toggleSidebar}></div>}

      <div className="bg-white shadow-md p-4 mb-6">
        <div className="flex justify-between items-center">
          <div className="flex items-center gap-4">
            <button 
              className="flex flex-col gap-1 w-8 h-8 cursor-pointer border-none bg-transparent hover:opacity-70"
              onClick={toggleSidebar}
            >
              <span className="block w-full h-0.5 bg-gradient-to-r from-purple-500 to-purple-700"></span>
              <span className="block w-full h-0.5 bg-gradient-to-r from-purple-500 to-purple-700"></span>
              <span className="block w-full h-0.5 bg-gradient-to-r from-purple-500 to-purple-700"></span>
            </button>
            <div>
              <h1 className="text-3xl font-bold text-gray-800 m-0">🏢 SanBriIMS</h1>
              <p className="text-sm text-gray-500 m-0">Inventory Management System</p>
            </div>
          </div>
          <div className="flex items-center gap-4">
            <div className="relative">
              <button
                onClick={toggleNotificationsPanel}
                className="relative bg-gray-100 hover:bg-gray-200 p-3 rounded-full transition-all"
                title="Notifications"
              >
                <span className="text-2xl">🔔</span>
                {notificationCounts.total > 0 && (
                  <span className="absolute -top-1 -right-1 bg-red-500 text-white text-xs font-bold rounded-full w-6 h-6 flex items-center justify-center">
                    {notificationCounts.total > 99 ? '99+' : notificationCounts.total}
                  </span>
                )}
              </button>
            </div>
            <div className="flex items-center gap-2 bg-gray-100 px-4 py-2 rounded-lg">
              <span className="text-2xl">👤</span>
              <span className="font-semibold text-gray-700">{user.username}</span>
            </div>
            <button onClick={handleLogout} className="bg-gradient-to-r from-red-500 to-red-600 text-white px-6 py-2 rounded-lg font-semibold hover:shadow-lg transition-all">
              Logout
            </button>
          </div>
        </div>
      </div>
      
      <div className="max-w-7xl mx-auto p-6">
        <div className="bg-white rounded-lg shadow-md p-8 mb-6 text-center">
          <h2 className="text-3xl font-bold text-gray-800 mb-2">Welcome, {user.username}!</h2>
          <p className="text-gray-600">Click the menu icon to select a module</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="bg-white rounded-lg shadow-md p-6">
            <div className="text-4xl mb-4">📊</div>
            <h3 className="text-2xl font-bold text-gray-800 mb-4">Quick Stats</h3>
            <div className="grid grid-cols-2 gap-4">
              <div className="text-center p-4 bg-gray-50 rounded-lg">
                <span className="block text-sm text-gray-600 mb-1">Total Items</span>
                <span className="block text-2xl font-bold text-gray-800">{stats.totalItems}</span>
              </div>
              <div className="text-center p-4 bg-gray-50 rounded-lg">
                <span className="block text-sm text-gray-600 mb-1">Categories</span>
                <span className="block text-2xl font-bold text-gray-800">{stats.categories}</span>
              </div>
              <div className="text-center p-4 bg-gray-50 rounded-lg">
                <span className="block text-sm text-gray-600 mb-1">Borrowed</span>
                <span className="block text-2xl font-bold text-gray-800">{stats.borrowed}</span>
              </div>
              <div className="text-center p-4 bg-red-50 rounded-lg">
                <span className="block text-sm text-gray-600 mb-1">Low Stock</span>
                <span className="block text-2xl font-bold text-red-600">{notificationCounts.low_stock + notificationCounts.out_of_stock}</span>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-lg shadow-md p-6">
            <div className="text-4xl mb-4">ℹ️</div>
            <h3 className="text-2xl font-bold text-gray-800 mb-4">System Info</h3>
            <p className="text-gray-600 mb-2">SanBri Inventory Management System v1.0</p>
            <p className="text-gray-600">Use the sidebar menu to navigate between modules.</p>
          </div>
        </div>
      </div>

      {/* Notifications Panel */}
      {showNotificationsPanel && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50" onClick={toggleNotificationsPanel}>
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-4xl max-h-[90vh] flex flex-col" onClick={(e) => e.stopPropagation()}>
            <div className="bg-gradient-to-r from-purple-500 to-purple-700 p-6 rounded-t-2xl flex justify-between items-center">
              <div>
                <h3 className="text-white text-2xl font-bold">🔔 Notifications</h3>
                <p className="text-white text-sm opacity-90">{notificationCounts.total} active alerts</p>
              </div>
              <div className="flex items-center gap-2">
                <button 
                  onClick={async () => {
                    await loadDashboardData();
                  }}
                  disabled={isLoadingNotifications}
                  className={`text-white hover:bg-white hover:bg-opacity-20 rounded-full w-10 h-10 flex items-center justify-center transition-all ${
                    isLoadingNotifications ? 'opacity-50 cursor-not-allowed animate-spin' : ''
                  }`}
                  title="Refresh notifications"
                >
                  🔄
                </button>
                <button 
                  onClick={toggleNotificationsPanel} 
                  className="text-white hover:bg-white hover:bg-opacity-20 rounded-full w-8 h-8 flex items-center justify-center transition-all"
                >
                  ✕
                </button>
              </div>
            </div>
            
            <div className="p-6 overflow-y-auto flex-1">
              {/* Notification Counts Summary */}
              <div className="grid grid-cols-5 gap-3 mb-6">
                <div className="bg-red-50 border border-red-200 rounded-lg p-3 text-center">
                  <span className="text-2xl">🚫</span>
                  <p className="text-xs text-gray-600 mt-1">Out of Stock</p>
                  <p className="text-lg font-bold text-red-600">{notificationCounts.out_of_stock}</p>
                </div>
                <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-3 text-center">
                  <span className="text-2xl">⚠️</span>
                  <p className="text-xs text-gray-600 mt-1">Low Stock</p>
                  <p className="text-lg font-bold text-yellow-600">{notificationCounts.low_stock}</p>
                </div>
                <div className="bg-orange-50 border border-orange-200 rounded-lg p-3 text-center">
                  <span className="text-2xl">🔧</span>
                  <p className="text-xs text-gray-600 mt-1">Poor Condition</p>
                  <p className="text-lg font-bold text-orange-600">{notificationCounts.poor_condition}</p>
                </div>
                <div className="bg-red-50 border border-red-200 rounded-lg p-3 text-center">
                  <span className="text-2xl">🔴</span>
                  <p className="text-xs text-gray-600 mt-1">Overdue</p>
                  <p className="text-lg font-bold text-red-600">{notificationCounts.overdue}</p>
                </div>
                <div className="bg-blue-50 border border-blue-200 rounded-lg p-3 text-center">
                  <span className="text-2xl">⏰</span>
                  <p className="text-xs text-gray-600 mt-1">Due Soon</p>
                  <p className="text-lg font-bold text-blue-600">{notificationCounts.due_soon}</p>
                </div>
              </div>

              {/* Notifications List */}
              <div className="space-y-3">
                {notifications.length === 0 ? (
                  <div className="bg-gray-50 border border-gray-200 rounded-lg p-8 text-center">
                    <span className="text-4xl mb-2 block">✅</span>
                    <p className="text-gray-600 font-semibold">All clear! No notifications at this time.</p>
                  </div>
                ) : (
                  notifications.map((notification) => (
                    <div 
                      key={notification.id} 
                      className={`border-2 rounded-lg p-4 ${getSeverityColor(notification.severity)}`}
                    >
                      <div className="flex items-start gap-3">
                        <span className="text-2xl flex-shrink-0">{getNotificationIcon(notification.type)}</span>
                        <div className="flex-1">
                          <h4 className="font-bold mb-1">{notification.title}</h4>
                          <p className="text-sm mb-2">{notification.message}</p>
                          <div className="flex gap-4 text-xs opacity-75">
                            {notification.item_code && (
                              <span>📦 {notification.item_code}</span>
                            )}
                            {notification.borrower_code && (
                              <span>👤 {notification.borrower_code}</span>
                            )}
                            {notification.transaction_code && (
                              <span>🔄 {notification.transaction_code}</span>
                            )}
                            {notification.days_overdue !== undefined && (
                              <span className="font-bold">⚠️ {notification.days_overdue} days overdue</span>
                            )}
                            {notification.days_until_due !== undefined && (
                              <span>📅 Due in {notification.days_until_due} day(s)</span>
                            )}
                          </div>
                        </div>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
            
            <div className="p-6 border-t border-gray-200 flex justify-end">
              <button 
                onClick={toggleNotificationsPanel} 
                className="px-6 py-2 bg-gray-300 text-gray-700 rounded-lg font-semibold hover:bg-gray-400 transition-colors"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default Dashboard;
