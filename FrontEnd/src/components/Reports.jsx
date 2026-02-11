import React, { useState, useEffect } from 'react';
import Sidebar from './Sidebar.jsx';
import authService from '../services/authService';

function Reports() {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [selectedPeriod, setSelectedPeriod] = useState('monthly');
  const [selectedReport, setSelectedReport] = useState('overview');
  const [loading, setLoading] = useState(false);
  
  // Data states
  const [overviewData, setOverviewData] = useState(null);
  const [borrowingStats, setBorrowingStats] = useState([]);
  const [inventoryTrends, setInventoryTrends] = useState([]);
  const [damagedReport, setDamagedReport] = useState({ damagedItems: [], conditionHistory: [] });
  const [topBorrowedItems, setTopBorrowedItems] = useState([]);
  const [categoryReport, setCategoryReport] = useState([]);

  const toggleSidebar = () => {
    setSidebarOpen(!sidebarOpen);
  };

  useEffect(() => {
    loadReportData();
  }, [selectedReport, selectedPeriod]);

  const loadReportData = async () => {
    setLoading(true);
    try {
      const token = authService.getToken();
      const headers = { Authorization: `Bearer ${token}` };

      switch (selectedReport) {
        case 'overview':
          await loadOverview(headers);
          break;
        case 'borrowing':
          await loadBorrowingStats(headers);
          break;
        case 'inventory':
          await loadInventoryTrends(headers);
          break;
        case 'damaged':
          await loadDamagedReport(headers);
          break;
        case 'top-borrowed':
          await loadTopBorrowed(headers);
          break;
        case 'category':
          await loadCategoryReport(headers);
          break;
        default:
          await loadOverview(headers);
      }
    } catch (error) {
      console.error('Error loading report data:', error);
    } finally {
      setLoading(false);
    }
  };

  const loadOverview = async (headers) => {
    try {
      const response = await fetch('http://localhost:5000/api/reports/overview', { headers });
      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }
      const data = await response.json();
      console.log('Overview data received:', data);
      setOverviewData(data);
    } catch (error) {
      console.error('Error loading overview:', error);
      setOverviewData({ overview: null, conditionBreakdown: [] });
    }
  };

  const loadBorrowingStats = async (headers) => {
    try {
      const response = await fetch(`http://localhost:5000/api/reports/borrowing-stats?period=${selectedPeriod}`, { headers });
      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }
      const data = await response.json();
      setBorrowingStats(data.borrowingStats || []);
    } catch (error) {
      console.error('Error loading borrowing stats:', error);
      setBorrowingStats([]);
    }
  };

  const loadInventoryTrends = async (headers) => {
    try {
      const response = await fetch(`http://localhost:5000/api/reports/inventory-trends?period=${selectedPeriod}`, { headers });
      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }
      const data = await response.json();
      setInventoryTrends(data.inventoryTrends || []);
    } catch (error) {
      console.error('Error loading inventory trends:', error);
      setInventoryTrends([]);
    }
  };

  const loadDamagedReport = async (headers) => {
    try {
      const response = await fetch('http://localhost:5000/api/reports/damaged-maintenance', { headers });
      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }
      const data = await response.json();
      setDamagedReport(data);
    } catch (error) {
      console.error('Error loading damaged report:', error);
      setDamagedReport({ damagedItems: [], conditionHistory: [] });
    }
  };

  const loadTopBorrowed = async (headers) => {
    try {
      const response = await fetch('http://localhost:5000/api/reports/top-borrowed?limit=10', { headers });
      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }
      const data = await response.json();
      setTopBorrowedItems(data.topBorrowedItems || []);
    } catch (error) {
      console.error('Error loading top borrowed:', error);
      setTopBorrowedItems([]);
    }
  };

  const loadCategoryReport = async (headers) => {
    try {
      const response = await fetch('http://localhost:5000/api/reports/category', { headers });
      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }
      const data = await response.json();
      setCategoryReport(data.categoryReport || []);
    } catch (error) {
      console.error('Error loading category report:', error);
      setCategoryReport([]);
    }
  };

  const formatCurrency = (value) => {
    return new Intl.NumberFormat('en-PH', {
      style: 'currency',
      currency: 'PHP'
    }).format(value);
  };

  const renderOverview = () => {
    if (!overviewData || !overviewData.overview) {
      return <div className="bg-white rounded-lg shadow-md p-8 text-center text-gray-500">No data available</div>;
    }

    const { overview, conditionBreakdown } = overviewData;

    return (
      <div className="space-y-6">
        {/* Key Metrics */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-gradient-to-br from-blue-500 to-blue-600 text-white p-6 rounded-xl shadow-lg">
            <div className="text-3xl mb-2">📦</div>
            <div className="text-2xl font-bold">{overview.totalItems}</div>
            <div className="text-sm opacity-90">Total Items</div>
          </div>

          <div className="bg-gradient-to-br from-green-500 to-green-600 text-white p-6 rounded-xl shadow-lg">
            <div className="text-3xl mb-2">📊</div>
            <div className="text-2xl font-bold">{overview.totalQuantity}</div>
            <div className="text-sm opacity-90">Total Quantity</div>
          </div>

          <div className="bg-gradient-to-br from-purple-500 to-purple-600 text-white p-6 rounded-xl shadow-lg">
            <div className="text-3xl mb-2">💰</div>
            <div className="text-2xl font-bold">{formatCurrency(overview.totalValue)}</div>
            <div className="text-sm opacity-90">Total Value</div>
          </div>

          <div className="bg-gradient-to-br from-orange-500 to-orange-600 text-white p-6 rounded-xl shadow-lg">
            <div className="text-3xl mb-2">📤</div>
            <div className="text-2xl font-bold">{overview.activeBorrows}</div>
            <div className="text-sm opacity-90">Active Borrows</div>
          </div>
        </div>

        {/* Alerts Section */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-red-50 border-2 border-red-200 p-6 rounded-xl">
            <div className="text-3xl mb-2">🚫</div>
            <div className="text-2xl font-bold text-red-600">{overview.outOfStock}</div>
            <div className="text-sm text-gray-600">Out of Stock</div>
          </div>

          <div className="bg-yellow-50 border-2 border-yellow-200 p-6 rounded-xl">
            <div className="text-3xl mb-2">⚠️</div>
            <div className="text-2xl font-bold text-yellow-600">{overview.lowStock}</div>
            <div className="text-sm text-gray-600">Low Stock</div>
          </div>

          <div className="bg-orange-50 border-2 border-orange-200 p-6 rounded-xl">
            <div className="text-3xl mb-2">🔧</div>
            <div className="text-2xl font-bold text-orange-600">{overview.damagedItems}</div>
            <div className="text-sm text-gray-600">Damaged Items</div>
          </div>

          <div className="bg-red-50 border-2 border-red-200 p-6 rounded-xl">
            <div className="text-3xl mb-2">🔴</div>
            <div className="text-2xl font-bold text-red-600">{overview.overdueCount}</div>
            <div className="text-sm text-gray-600">Overdue Returns</div>
          </div>
        </div>

        {/* Condition Breakdown */}
        <div className="bg-white rounded-xl shadow-lg p-6">
          <h3 className="text-xl font-bold mb-4 text-gray-800">Items by Condition</h3>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-100">
                <tr>
                  <th className="p-3 text-left">Condition</th>
                  <th className="p-3 text-right">Count</th>
                  <th className="p-3 text-left">Visual</th>
                </tr>
              </thead>
              <tbody>
                {conditionBreakdown.map((item, index) => (
                  <tr key={index} className="border-b border-gray-200">
                    <td className="p-3 font-semibold">{item.condition}</td>
                    <td className="p-3 text-right">{item.count}</td>
                    <td className="p-3">
                      <div className="bg-gray-200 rounded-full h-4 overflow-hidden">
                        <div 
                          className={`h-full ${
                            item.condition === 'Excellent' ? 'bg-green-500' :
                            item.condition === 'Good' ? 'bg-blue-500' :
                            item.condition === 'Fair' ? 'bg-yellow-500' :
                            item.condition === 'Poor' ? 'bg-orange-500' :
                            'bg-red-500'
                          }`}
                          style={{ width: `${(parseInt(item.count) / overview.totalItems) * 100}%` }}
                        ></div>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    );
  };

  const renderBorrowingStats = () => {
    if (borrowingStats.length === 0) return <div className="text-center py-8 text-gray-500">No data available</div>;

    const maxValue = Math.max(...borrowingStats.map(s => parseInt(s.total_transactions)));

    return (
      <div className="space-y-6">
        <div className="bg-white rounded-xl shadow-lg p-6">
          <h3 className="text-xl font-bold mb-4 text-gray-800">Borrowing Trends - {selectedPeriod.charAt(0).toUpperCase() + selectedPeriod.slice(1)}</h3>
          
          {/* Bar Chart */}
          <div className="space-y-3 mb-6">
            {borrowingStats.map((stat, index) => (
              <div key={index}>
                <div className="flex justify-between text-sm mb-1">
                  <span className="font-semibold">{stat.period}</span>
                  <span className="text-gray-600">{stat.total_transactions} transactions</span>
                </div>
                <div className="bg-gray-200 rounded-full h-8 overflow-hidden flex">
                  <div 
                    className="bg-green-500 flex items-center justify-center text-white text-xs font-bold"
                    style={{ width: `${(parseInt(stat.returned) / maxValue) * 100}%` }}
                    title={`Returned: ${stat.returned}`}
                  >
                    {parseInt(stat.returned) > 0 && stat.returned}
                  </div>
                  <div 
                    className="bg-blue-500 flex items-center justify-center text-white text-xs font-bold"
                    style={{ width: `${(parseInt(stat.active) / maxValue) * 100}%` }}
                    title={`Active: ${stat.active}`}
                  >
                    {parseInt(stat.active) > 0 && stat.active}
                  </div>
                  <div 
                    className="bg-red-500 flex items-center justify-center text-white text-xs font-bold"
                    style={{ width: `${(parseInt(stat.overdue) / maxValue) * 100}%` }}
                    title={`Overdue: ${stat.overdue}`}
                  >
                    {parseInt(stat.overdue) > 0 && stat.overdue}
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Legend */}
          <div className="flex gap-4 justify-center text-sm">
            <div className="flex items-center gap-2">
              <div className="w-4 h-4 bg-green-500 rounded"></div>
              <span>Returned</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-4 h-4 bg-blue-500 rounded"></div>
              <span>Active</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-4 h-4 bg-red-500 rounded"></div>
              <span>Overdue</span>
            </div>
          </div>
        </div>

        {/* Summary Table */}
        <div className="bg-white rounded-xl shadow-lg p-6 overflow-x-auto">
          <h3 className="text-xl font-bold mb-4 text-gray-800">Detailed Statistics</h3>
          <table className="w-full">
            <thead className="bg-gray-100">
              <tr>
                <th className="p-3 text-left">Period</th>
                <th className="p-3 text-right">Total</th>
                <th className="p-3 text-right">Returned</th>
                <th className="p-3 text-right">Active</th>
                <th className="p-3 text-right">Overdue</th>
                <th className="p-3 text-right">Return Rate</th>
              </tr>
            </thead>
            <tbody>
              {borrowingStats.map((stat, index) => {
                const returnRate = (parseInt(stat.returned) / parseInt(stat.total_transactions) * 100).toFixed(1);
                return (
                  <tr key={index} className="border-b border-gray-200">
                    <td className="p-3 font-semibold">{stat.period}</td>
                    <td className="p-3 text-right">{stat.total_transactions}</td>
                    <td className="p-3 text-right text-green-600">{stat.returned}</td>
                    <td className="p-3 text-right text-blue-600">{stat.active}</td>
                    <td className="p-3 text-right text-red-600">{stat.overdue}</td>
                    <td className="p-3 text-right">{returnRate}%</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    );
  };

  const renderInventoryTrends = () => {
    if (inventoryTrends.length === 0) return <div className="text-center py-8 text-gray-500">No data available</div>;

    return (
      <div className="space-y-6">
        <div className="bg-white rounded-xl shadow-lg p-6">
          <h3 className="text-xl font-bold mb-4 text-gray-800">Inventory Growth - {selectedPeriod.charAt(0).toUpperCase() + selectedPeriod.slice(1)}</h3>
          
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-100">
                <tr>
                  <th className="p-3 text-left">Period</th>
                  <th className="p-3 text-right">Items Added</th>
                  <th className="p-3 text-right">Quantity Added</th>
                  <th className="p-3 text-right">Value Added</th>
                </tr>
              </thead>
              <tbody>
                {inventoryTrends.map((trend, index) => (
                  <tr key={index} className="border-b border-gray-200">
                    <td className="p-3 font-semibold">{trend.period}</td>
                    <td className="p-3 text-right">{trend.items_added}</td>
                    <td className="p-3 text-right">{trend.total_quantity_added}</td>
                    <td className="p-3 text-right">{formatCurrency(parseFloat(trend.total_value_added || 0))}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    );
  };

  const renderDamagedReport = () => {
    const { damagedItems, conditionHistory } = damagedReport;

    return (
      <div className="space-y-6">
        {/* Damaged Items List */}
        <div className="bg-white rounded-xl shadow-lg p-6">
          <h3 className="text-xl font-bold mb-4 text-gray-800">🔧 Items Needing Attention</h3>
          
          {damagedItems.length === 0 ? (
            <div className="text-center py-8 text-gray-500">No damaged or maintenance items</div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-gray-100">
                  <tr>
                    <th className="p-3 text-left">Item Code</th>
                    <th className="p-3 text-left">Name</th>
                    <th className="p-3 text-left">Condition</th>
                    <th className="p-3 text-left">Status</th>
                    <th className="p-3 text-left">Category</th>
                    <th className="p-3 text-left">Location</th>
                    <th className="p-3 text-center">Qty</th>
                  </tr>
                </thead>
                <tbody>
                  {damagedItems.map((item, index) => (
                    <tr key={index} className="border-b border-gray-200">
                      <td className="p-3 font-mono text-sm">{item.item_code}</td>
                      <td className="p-3">{item.name}</td>
                      <td className="p-3">
                        <span className={`px-2 py-1 rounded text-xs font-semibold ${
                          item.condition === 'Damaged' ? 'bg-red-100 text-red-800' :
                          item.condition === 'Poor' ? 'bg-orange-100 text-orange-800' :
                          'bg-gray-100 text-gray-800'
                        }`}>
                          {item.condition}
                        </span>
                      </td>
                      <td className="p-3">{item.status}</td>
                      <td className="p-3">{item.category || 'N/A'}</td>
                      <td className="p-3">{item.location || 'N/A'}</td>
                      <td className="p-3 text-center">{item.quantity}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Condition Change History */}
        {conditionHistory.length > 0 && (
          <div className="bg-white rounded-xl shadow-lg p-6">
            <h3 className="text-xl font-bold mb-4 text-gray-800">📋 Recent Condition Changes</h3>
            <div className="space-y-3">
              {conditionHistory.slice(0, 10).map((history, index) => (
                <div key={index} className="bg-gray-50 p-4 rounded-lg border border-gray-200">
                  <div className="flex justify-between items-start">
                    <div>
                      <div className="font-semibold">{history.item_code} - {history.item_name}</div>
                      <div className="text-sm text-gray-600 mt-1">
                        Changed from <span className="font-semibold">{history.old_value}</span> to <span className="font-semibold">{history.new_value}</span>
                      </div>
                    </div>
                    <div className="text-right text-sm text-gray-500">
                      <div>{new Date(history.changed_at).toLocaleDateString()}</div>
                      <div>{history.changed_by_user || 'System'}</div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    );
  };

  const renderTopBorrowed = () => {
    if (topBorrowedItems.length === 0) return <div className="text-center py-8 text-gray-500">No data available</div>;

    const maxBorrows = Math.max(...topBorrowedItems.map(item => parseInt(item.borrow_count)));

    return (
      <div className="bg-white rounded-xl shadow-lg p-6">
        <h3 className="text-xl font-bold mb-4 text-gray-800">🏆 Top 10 Most Borrowed Items</h3>
        
        <div className="space-y-4">
          {topBorrowedItems.map((item, index) => (
            <div key={index} className="border-b border-gray-200 pb-4">
              <div className="flex justify-between items-start mb-2">
                <div>
                  <div className="font-semibold text-lg">#{index + 1} {item.name}</div>
                  <div className="text-sm text-gray-600">{item.item_code} • {item.category}</div>
                </div>
                <div className="text-right">
                  <div className="text-2xl font-bold text-purple-600">{item.borrow_count}</div>
                  <div className="text-xs text-gray-500">borrows</div>
                </div>
              </div>
              
              {/* Progress bar */}
              <div className="bg-gray-200 rounded-full h-6 overflow-hidden flex">
                <div 
                  className="bg-green-500 flex items-center justify-center text-white text-xs font-bold"
                  style={{ width: `${(parseInt(item.returned_count) / parseInt(item.borrow_count)) * 100}%` }}
                  title={`Returned: ${item.returned_count}`}
                >
                  {parseInt(item.returned_count) > 0 && `${item.returned_count} ✓`}
                </div>
                <div 
                  className="bg-red-500 flex items-center justify-center text-white text-xs font-bold"
                  style={{ width: `${(parseInt(item.overdue_count) / parseInt(item.borrow_count)) * 100}%` }}
                  title={`Overdue: ${item.overdue_count}`}
                >
                  {parseInt(item.overdue_count) > 0 && `${item.overdue_count} ⚠`}
                </div>
              </div>
              
              <div className="flex gap-4 text-xs text-gray-600 mt-2">
                <span>✓ {item.returned_count} returned</span>
                <span>⚠ {item.overdue_count} overdue</span>
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  };

  const renderCategoryReport = () => {
    if (categoryReport.length === 0) return <div className="text-center py-8 text-gray-500">No data available</div>;

    const totalValue = categoryReport.reduce((sum, cat) => sum + parseFloat(cat.total_value || 0), 0);

    return (
      <div className="bg-white rounded-xl shadow-lg p-6">
        <h3 className="text-xl font-bold mb-4 text-gray-800">📊 Category-wise Inventory Report</h3>
        
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gray-100">
              <tr>
                <th className="p-3 text-left">Category</th>
                <th className="p-3 text-right">Items</th>
                <th className="p-3 text-right">Total Qty</th>
                <th className="p-3 text-right">Total Value</th>
                <th className="p-3 text-right">Out of Stock</th>
                <th className="p-3 text-right">Damaged</th>
                <th className="p-3 text-left">Value %</th>
              </tr>
            </thead>
            <tbody>
              {categoryReport.map((cat, index) => {
                const valuePercent = ((parseFloat(cat.total_value || 0) / totalValue) * 100).toFixed(1);
                return (
                  <tr key={index} className="border-b border-gray-200">
                    <td className="p-3 font-semibold">{cat.category}</td>
                    <td className="p-3 text-right">{cat.total_items}</td>
                    <td className="p-3 text-right">{cat.total_quantity}</td>
                    <td className="p-3 text-right">{formatCurrency(parseFloat(cat.total_value || 0))}</td>
                    <td className="p-3 text-right">
                      {cat.out_of_stock_count > 0 && (
                        <span className="text-red-600 font-semibold">{cat.out_of_stock_count}</span>
                      )}
                      {cat.out_of_stock_count === '0' && <span className="text-gray-400">—</span>}
                    </td>
                    <td className="p-3 text-right">
                      {cat.damaged_count > 0 && (
                        <span className="text-orange-600 font-semibold">{cat.damaged_count}</span>
                      )}
                      {cat.damaged_count === '0' && <span className="text-gray-400">—</span>}
                    </td>
                    <td className="p-3">
                      <div className="flex items-center gap-2">
                        <div className="bg-gray-200 rounded-full h-4 flex-1 overflow-hidden">
                          <div 
                            className="h-full bg-purple-500"
                            style={{ width: `${valuePercent}%` }}
                          ></div>
                        </div>
                        <span className="text-xs text-gray-600 min-w-[40px]">{valuePercent}%</span>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
            <tfoot className="bg-gray-50 font-bold">
              <tr>
                <td className="p-3">TOTAL</td>
                <td className="p-3 text-right">{categoryReport.reduce((sum, cat) => sum + parseInt(cat.total_items), 0)}</td>
                <td className="p-3 text-right">{categoryReport.reduce((sum, cat) => sum + parseInt(cat.total_quantity), 0)}</td>
                <td className="p-3 text-right">{formatCurrency(totalValue)}</td>
                <td className="p-3 text-right">{categoryReport.reduce((sum, cat) => sum + parseInt(cat.out_of_stock_count), 0)}</td>
                <td className="p-3 text-right">{categoryReport.reduce((sum, cat) => sum + parseInt(cat.damaged_count), 0)}</td>
                <td className="p-3">100%</td>
              </tr>
            </tfoot>
          </table>
        </div>
      </div>
    );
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
        <h1 className="text-3xl font-bold text-gray-800 mt-2">📈 Reports & Analytics</h1>
      </div>

      <div className="max-w-7xl mx-auto p-6">
        {/* Report Type Selector */}
        <div className="bg-white rounded-lg shadow-md p-6 mb-6">
          <div className="flex flex-wrap gap-3">
            <button
              onClick={() => setSelectedReport('overview')}
              className={`px-6 py-3 rounded-lg font-semibold transition-all ${
                selectedReport === 'overview'
                  ? 'bg-gradient-to-r from-purple-500 to-purple-700 text-white shadow-lg'
                  : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
              }`}
            >
              📊 Overview
            </button>
            <button
              onClick={() => setSelectedReport('borrowing')}
              className={`px-6 py-3 rounded-lg font-semibold transition-all ${
                selectedReport === 'borrowing'
                  ? 'bg-gradient-to-r from-purple-500 to-purple-700 text-white shadow-lg'
                  : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
              }`}
            >
              📤 Borrowing Stats
            </button>
            <button
              onClick={() => setSelectedReport('inventory')}
              className={`px-6 py-3 rounded-lg font-semibold transition-all ${
                selectedReport === 'inventory'
                  ? 'bg-gradient-to-r from-purple-500 to-purple-700 text-white shadow-lg'
                  : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
              }`}
            >
              📦 Inventory Trends
            </button>
            <button
              onClick={() => setSelectedReport('damaged')}
              className={`px-6 py-3 rounded-lg font-semibold transition-all ${
                selectedReport === 'damaged'
                  ? 'bg-gradient-to-r from-purple-500 to-purple-700 text-white shadow-lg'
                  : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
              }`}
            >
              🔧 Damaged/Maintenance
            </button>
            <button
              onClick={() => setSelectedReport('top-borrowed')}
              className={`px-6 py-3 rounded-lg font-semibold transition-all ${
                selectedReport === 'top-borrowed'
                  ? 'bg-gradient-to-r from-purple-500 to-purple-700 text-white shadow-lg'
                  : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
              }`}
            >
              🏆 Top Borrowed
            </button>
            <button
              onClick={() => setSelectedReport('category')}
              className={`px-6 py-3 rounded-lg font-semibold transition-all ${
                selectedReport === 'category'
                  ? 'bg-gradient-to-r from-purple-500 to-purple-700 text-white shadow-lg'
                  : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
              }`}
            >
              📂 By Category
            </button>
          </div>

          {/* Period Selector (for time-based reports) */}
          {(selectedReport === 'borrowing' || selectedReport === 'inventory') && (
            <div className="mt-4 flex gap-3">
              <span className="text-gray-700 font-semibold flex items-center">Time Period:</span>
              {['daily', 'weekly', 'monthly', 'annually'].map(period => (
                <button
                  key={period}
                  onClick={() => setSelectedPeriod(period)}
                  className={`px-4 py-2 rounded-lg font-semibold transition-all ${
                    selectedPeriod === period
                      ? 'bg-blue-500 text-white'
                      : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                  }`}
                >
                  {period.charAt(0).toUpperCase() + period.slice(1)}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Report Content */}
        {loading ? (
          <div className="bg-white rounded-lg shadow-md p-8 text-center">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-purple-500 mx-auto mb-4"></div>
            <p className="text-gray-600">Loading report data...</p>
          </div>
        ) : (
          <div>
            {selectedReport === 'overview' && renderOverview()}
            {selectedReport === 'borrowing' && renderBorrowingStats()}
            {selectedReport === 'inventory' && renderInventoryTrends()}
            {selectedReport === 'damaged' && renderDamagedReport()}
            {selectedReport === 'top-borrowed' && renderTopBorrowed()}
            {selectedReport === 'category' && renderCategoryReport()}
          </div>
        )}
      </div>
    </div>
  );
}

export default Reports;
