import React, { useState, useEffect } from 'react';
import axios from 'axios';
import Sidebar from './Sidebar.jsx';

function InventoryManagement() {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [categories, setCategories] = useState([]);
  const [locations, setLocations] = useState([]);
  const [conditions, setConditions] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('');
  const [selectedStatus, setSelectedStatus] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [pagination, setPagination] = useState({
    totalPages: 1,
    totalItems: 0,
    itemsPerPage: 10,
    hasNextPage: false,
    hasPreviousPage: false
  });
  const [showAddModal, setShowAddModal] = useState(false);
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    category_id: '',
    location_id: '',
    unit_price: '',
    acquisition_date: new Date().toLocaleDateString('en-US')
  });

  useEffect(() => {
    fetchInventoryItems();
    fetchCategories();
    fetchLocations();
    fetchConditions();
  }, []);

  useEffect(() => {
    fetchInventoryItems();
  }, [currentPage, searchTerm, selectedCategory, selectedStatus]);

  const fetchCategories = async () => {
    try {
      const response = await axios.get('http://localhost:5000/api/inventory/categories');
      if (response.data.success) {
        setCategories(response.data.data);
      }
    } catch (error) {
      console.error('Error fetching categories:', error);
    }
  };

  const fetchLocations = async () => {
    try {
      const response = await axios.get('http://localhost:5000/api/inventory/locations');
      if (response.data.success) {
        setLocations(response.data.data);
      }
    } catch (error) {
      console.error('Error fetching locations:', error);
    }
  };

  const fetchConditions = async () => {
    try {
      const response = await axios.get('http://localhost:5000/api/inventory/conditions');
      if (response.data.success) {
        setConditions(response.data.data);
      }
    } catch (error) {
      console.error('Error fetching conditions:', error);
    }
  };

  const fetchInventoryItems = async () => {
    try {
      setLoading(true);
      const params = new URLSearchParams({
        page: currentPage,
        limit: 10
      });

      if (searchTerm) params.append('search', searchTerm);
      if (selectedCategory) params.append('category', selectedCategory);
      if (selectedStatus) params.append('status', selectedStatus);

      const response = await axios.get(`http://localhost:5000/api/inventory/items?${params}`);
      if (response.data.success) {
        setItems(response.data.data);
        setPagination(response.data.pagination);
      }
    } catch (error) {
      console.error('Error fetching inventory items:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSearch = (e) => {
    setSearchTerm(e.target.value);
    setCurrentPage(1); // Reset to page 1 when searching
  };

  const handleCategoryChange = (e) => {
    setSelectedCategory(e.target.value);
    setCurrentPage(1);
  };

  const handleStatusChange = (e) => {
    setSelectedStatus(e.target.value);
    setCurrentPage(1);
  };

  const handlePageChange = (newPage) => {
    setCurrentPage(newPage);
  };

  const toggleSidebar = () => {
    setSidebarOpen(!sidebarOpen);
  };

  const openAddModal = () => {
    setShowAddModal(true);
  };

  const closeAddModal = () => {
    setShowAddModal(false);
    setFormData({
      name: '',
      description: '',
      category_id: '',
      location_id: '',
      unit_price: '',
      acquisition_date: new Date().toLocaleDateString('en-US')
    });
  };

  const handleFormChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const handleSubmitItem = async (e) => {
    e.preventDefault();
    
    try {
      const response = await axios.post('http://localhost:5000/api/inventory/items', formData);
      
      if (response.data.success) {
        alert('Item added successfully!');
        closeAddModal();
        fetchInventoryItems();
        setCurrentPage(1);
      }
    } catch (error) {
      if (error.response?.data?.message) {
        alert(error.response.data.message);
      } else {
        alert('Error adding item. Please try again.');
      }
      console.error('Error adding item:', error);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-200">
      <Sidebar isOpen={sidebarOpen} onClose={() => setSidebarOpen(false)} />

      {/* Add Item Modal */}
      {showAddModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4" onClick={closeAddModal}>
          <div className="bg-white rounded-lg shadow-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto" onClick={(e) => e.stopPropagation()}>
            <div className="bg-gradient-to-r from-purple-500 to-purple-700 text-white p-4 flex justify-between items-center rounded-t-lg sticky top-0 z-10">
              <h3 className="text-xl font-bold">➕ Add New Item</h3>
              <button className="text-white hover:bg-white hover:bg-opacity-20 rounded-full w-8 h-8 flex items-center justify-center" onClick={closeAddModal}>✕</button>
            </div>

            <form onSubmit={handleSubmitItem} className="p-6">
              <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-4">
                <p><strong>Note:</strong> Item code, condition (Excellent), and status (Available) will be automatically assigned.</p>
              </div>

              <div className="mb-4">
                <label className="block text-gray-700 font-semibold mb-2">Item Name *</label>
                <input
                  type="text"
                  name="name"
                  value={formData.name}
                  onChange={handleFormChange}
                  required
                  placeholder="e.g., Desktop Computer"
                  className="w-full px-4 py-2 border-2 border-gray-300 rounded-lg focus:outline-none focus:border-purple-500"
                />
              </div>

              <div className="mb-4">
                <label className="block text-gray-700 font-semibold mb-2">Description</label>
                <textarea
                  name="description"
                  value={formData.description}
                  onChange={handleFormChange}
                  placeholder="Item description (optional)"
                  rows="3"
                  className="w-full px-4 py-2 border-2 border-gray-300 rounded-lg focus:outline-none focus:border-purple-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-4 mb-4">
                <div>
                  <label className="block text-gray-700 font-semibold mb-2">Category *</label>
                  <select
                    name="category_id"
                    value={formData.category_id}
                    onChange={handleFormChange}
                    required
                    className="w-full px-4 py-2 border-2 border-gray-300 rounded-lg focus:outline-none focus:border-purple-500 bg-white"
                  >
                    <option value="">Select Category</option>
                    {categories.map((cat) => (
                      <option key={cat.id} value={cat.id}>
                        {cat.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-gray-700 font-semibold mb-2">Location *</label>
                  <select
                    name="location_id"
                    value={formData.location_id}
                    onChange={handleFormChange}
                    required
                    className="w-full px-4 py-2 border-2 border-gray-300 rounded-lg focus:outline-none focus:border-purple-500 bg-white"
                  >
                    <option value="">Select Location</option>
                    {locations.map((loc) => (
                      <option key={loc.id} value={loc.id}>
                        {loc.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="mb-4">
                <label className="block text-gray-700 font-semibold mb-2">Unit Price *</label>
                <input
                  type="number"
                  name="unit_price"
                  value={formData.unit_price}
                  onChange={handleFormChange}
                  required
                  min="0"
                  step="0.01"
                  placeholder="0.00"
                  className="w-full px-4 py-2 border-2 border-gray-300 rounded-lg focus:outline-none focus:border-purple-500"
                />
              </div>

              <div className="mb-4">
                <label className="block text-gray-700 font-semibold mb-2">Acquisition Date (MM/DD/YYYY)</label>
                <input
                  type="text"
                  name="acquisition_date"
                  value={formData.acquisition_date}
                  onChange={handleFormChange}
                  placeholder="MM/DD/YYYY"
                  className="w-full px-4 py-2 border-2 border-gray-300 rounded-lg focus:outline-none focus:border-purple-500"
                />
              </div>

              <div className="flex gap-3 justify-end">
                <button type="submit" className="px-6 py-2 bg-gradient-to-r from-green-500 to-green-600 text-white rounded-lg font-semibold hover:shadow-lg transition-all">
                  ✓ Add Item
                </button>
                <button type="button" onClick={closeAddModal} className="px-6 py-2 bg-gray-300 text-gray-700 rounded-lg font-semibold hover:bg-gray-400 transition-colors">
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <div className="bg-white shadow-md p-4 mb-6">
        <button 
          className="flex flex-col gap-1 w-8 h-8 cursor-pointer border-none bg-transparent hover:opacity-70"
          onClick={toggleSidebar}
        >
          <span className="block w-full h-0.5 bg-gradient-to-r from-purple-500 to-purple-700"></span>
          <span className="block w-full h-0.5 bg-gradient-to-r from-purple-500 to-purple-700"></span>
          <span className="block w-full h-0.5 bg-gradient-to-r from-purple-500 to-purple-700"></span>
        </button>
        <h1 className="text-3xl font-bold text-gray-800 mt-2">📦 Inventory Management</h1>
      </div>

      <div className="max-w-7xl mx-auto p-6">
        <div className="flex justify-between items-center mb-8">
          <h2 className="text-3xl font-bold text-gray-800">📦 Inventory Items</h2>
          <button className="bg-gradient-to-r from-purple-500 to-purple-700 text-white px-6 py-3 rounded-lg font-semibold text-base hover:-translate-y-0.5 hover:shadow-xl transition-all duration-300 shadow-lg" onClick={openAddModal}>
            ➕ Add New Item
          </button>
        </div>

        {/* Filters Section */}
        <div className="flex gap-4 mb-6">
          <div className="flex-1">
            <input
              type="text"
              placeholder="🔍 Search by code, name, or description..."
              value={searchTerm}
              onChange={handleSearch}
              className="w-full px-4 py-3 border-2 border-gray-300 rounded-lg focus:outline-none focus:border-purple-500 transition-colors"
            />
          </div>
          
          <div className="flex gap-4">
            <select 
              value={selectedCategory} 
              onChange={handleCategoryChange}
              className="px-4 py-3 border-2 border-gray-300 rounded-lg focus:outline-none focus:border-purple-500 bg-white min-w-[200px] transition-colors"
            >
              <option value="">All Categories</option>
              {categories.map((cat) => (
                <option key={cat.id} value={cat.name}>
                  {cat.name}
                </option>
              ))}
            </select>

            <select 
              value={selectedStatus} 
              onChange={handleStatusChange}
              className="px-4 py-3 border-2 border-gray-300 rounded-lg focus:outline-none focus:border-purple-500 bg-white min-w-[200px] transition-colors"
            >
              <option value="">All Status</option>
              <option value="Available">Available</option>
              <option value="In-Use">In-Use</option>
              <option value="Maintenance">Maintenance</option>
              <option value="Retired">Retired</option>
            </select>
          </div>
        </div>

        {/* Pagination Info */}
        <div className="text-gray-600 mb-4 text-sm">
          Showing {items.length > 0 ? ((currentPage - 1) * pagination.itemsPerPage + 1) : 0} - {Math.min(currentPage * pagination.itemsPerPage, pagination.totalItems)} of {pagination.totalItems} items
        </div>

        <div className="bg-white rounded-lg shadow-md overflow-hidden">
          <table className="w-full border-collapse">
            <thead className="bg-gradient-to-r from-purple-500 to-purple-700 text-white">
              <tr>
                <th className="p-4 text-left font-semibold w-36">Item Code</th>
                <th className="p-4 text-left font-semibold">Item Name</th>
                <th className="p-4 text-left font-semibold">Category</th>
                <th className="p-4 text-left font-semibold">Location</th>
                <th className="p-4 text-left font-semibold">Condition</th>
                <th className="p-4 text-left font-semibold">Stocks</th>
                <th className="p-4 text-left font-semibold">Unit Price</th>
                <th className="p-4 text-left font-semibold">Status</th>
                <th className="p-4 text-left font-semibold">Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan="9" className="p-8 text-center text-gray-500">
                    Loading inventory items...
                  </td>
                </tr>
              ) : items.length === 0 ? (
                <tr>
                  <td colSpan="9" className="p-8 text-center text-gray-500">
                    No items found. Click "Add New Item" to get started.
                  </td>
                </tr>
              ) : (
                items.map((item) => (
                  <tr key={item.id} className="border-b border-gray-200 hover:bg-gray-50">
                    <td className="p-4 w-36">{item.item_code}</td>
                    <td className="p-4">{item.name}</td>
                    <td className="p-4">{item.category}</td>
                    <td className="p-4">{item.location}</td>
                    <td className="p-4">
                      <span className={`inline-block px-3 py-1 rounded-full text-xs font-semibold ${
                        item.condition?.toLowerCase() === 'excellent' ? 'bg-green-100 text-green-800' :
                        item.condition?.toLowerCase() === 'good' ? 'bg-blue-100 text-blue-800' :
                        item.condition?.toLowerCase() === 'fair' ? 'bg-yellow-100 text-yellow-800' :
                        item.condition?.toLowerCase() === 'poor' ? 'bg-red-100 text-red-800' :
                        'bg-gray-100 text-gray-800'
                      }`}>
                        {item.condition}
                      </span>
                    </td>
                    <td className="p-4">{item.quantity}</td>
                    <td className="p-4">₱{parseFloat(item.unit_price).toLocaleString('en-PH', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
                    <td className="p-4">
                      <span className={`inline-block px-3 py-1 rounded-full text-xs font-semibold ${
                        item.status?.toLowerCase() === 'available' ? 'bg-green-100 text-green-800' :
                        item.status?.toLowerCase() === 'in-use' ? 'bg-blue-100 text-blue-800' :
                        item.status?.toLowerCase() === 'maintenance' ? 'bg-yellow-100 text-yellow-800' :
                        item.status?.toLowerCase() === 'retired' ? 'bg-gray-100 text-gray-800' :
                        'bg-gray-100 text-gray-800'
                      }`}>
                        {item.status}
                      </span>
                    </td>
                    <td className="p-4">
                      <div className="flex gap-2">
                        <button className="px-3 py-1 bg-blue-500 text-white rounded hover:bg-blue-600 transition-colors" title="Edit">
                          ✏️
                        </button>
                        <button className="px-3 py-1 bg-red-500 text-white rounded hover:bg-red-600 transition-colors" title="Delete">
                          🗑️
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination Controls */}
        {pagination.totalPages > 1 && (
          <div className="flex items-center justify-center gap-2 mt-6">
            <button
              onClick={() => handlePageChange(currentPage - 1)}
              disabled={!pagination.hasPreviousPage}
              className="px-4 py-2 bg-white border-2 border-gray-300 rounded-lg font-semibold text-gray-700 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              ← Previous
            </button>

            <div className="flex gap-1">
              {[...Array(pagination.totalPages)].map((_, index) => {
                const pageNum = index + 1;
                // Show first page, last page, current page, and pages around current
                if (
                  pageNum === 1 ||
                  pageNum === pagination.totalPages ||
                  (pageNum >= currentPage - 1 && pageNum <= currentPage + 1)
                ) {
                  return (
                    <button
                      key={pageNum}
                      onClick={() => handlePageChange(pageNum)}
                      className={`min-w-[40px] h-10 px-3 rounded-lg font-semibold transition-colors ${
                        currentPage === pageNum
                          ? 'bg-gradient-to-r from-purple-500 to-purple-700 text-white'
                          : 'bg-white border-2 border-gray-300 text-gray-700 hover:bg-gray-50'
                      }`}
                    >
                      {pageNum}
                    </button>
                  );
                } else if (
                  pageNum === currentPage - 2 ||
                  pageNum === currentPage + 2
                ) {
                  return <span key={pageNum} className="flex items-center px-2 text-gray-400">...</span>;
                }
                return null;
              })}
            </div>

            <button
              onClick={() => handlePageChange(currentPage + 1)}
              disabled={!pagination.hasNextPage}
              className="px-4 py-2 bg-white border-2 border-gray-300 rounded-lg font-semibold text-gray-700 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              Next →
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

export default InventoryManagement;
