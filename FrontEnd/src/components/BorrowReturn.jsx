import React, { useState, useEffect } from 'react';
import axios from 'axios';
import Sidebar from './Sidebar.jsx';
import authService from '../services/authService';

function BorrowReturn() {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [transactions, setTransactions] = useState([]);
  const [borrowers, setBorrowers] = useState([]);
  const [availableItems, setAvailableItems] = useState([]);
  const [conditions, setConditions] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedStatus, setSelectedStatus] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [pagination, setPagination] = useState({
    currentPage: 1,
    totalPages: 1,
    totalItems: 0,
    itemsPerPage: 10
  });

  // Modal states
  const [showRequestModal, setShowRequestModal] = useState(false);
  const [showReturnModal, setShowReturnModal] = useState(false);
  const [showOverdueModal, setShowOverdueModal] = useState(false);
  const [showAddBorrowerModal, setShowAddBorrowerModal] = useState(false);
  const [showNotesModal, setShowNotesModal] = useState(false);
  const [selectedTransaction, setSelectedTransaction] = useState(null);
  const [selectedNote, setSelectedNote] = useState('');
  const [returnNotes, setReturnNotes] = useState('');
  const [returnCondition, setReturnCondition] = useState('1');
  const [overdueTransactions, setOverdueTransactions] = useState([]);

  // Form data
  const [requestFormData, setRequestFormData] = useState({
    borrower_id: '',
    item_id: '',
    quantity: '',
    expected_return_date: '',
    condition_on_borrow: '1',
    notes: ''
  });

  const [borrowerFormData, setBorrowerFormData] = useState({
    first_name: '',
    last_name: '',
    phone: '',
    email: '',
    department: '',
    borrower_type: 'Student'
  });

  useEffect(() => {
    fetchBorrowTransactions();
    fetchBorrowers();
    fetchAvailableItems();
    fetchConditions();
  }, [currentPage, searchTerm, selectedStatus]);

  const fetchBorrowTransactions = async () => {
    try {
      const params = new URLSearchParams({
        page: currentPage,
        limit: 10,
        search: searchTerm,
        status: selectedStatus
      });

      const response = await axios.get(`http://localhost:5000/api/borrow/transactions?${params}`);
      setTransactions(response.data.transactions);
      setPagination(response.data.pagination);
    } catch (error) {
      console.error('Error fetching transactions:', error);
      alert('Failed to fetch borrow transactions');
    }
  };

  const fetchBorrowers = async () => {
    try {
      const response = await axios.get('http://localhost:5000/api/borrow/borrowers');
      setBorrowers(response.data);
    } catch (error) {
      console.error('Error fetching borrowers:', error);
    }
  };

  const fetchAvailableItems = async () => {
    try {
      const response = await axios.get('http://localhost:5000/api/borrow/available-items');
      setAvailableItems(response.data);
    } catch (error) {
      console.error('Error fetching available items:', error);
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

  const fetchOverdueTransactions = async () => {
    try {
      const response = await axios.get('http://localhost:5000/api/borrow/overdue');
      setOverdueTransactions(response.data.overdueTransactions);
      setShowOverdueModal(true);
    } catch (error) {
      console.error('Error fetching overdue transactions:', error);
      alert('Failed to fetch overdue transactions');
    }
  };

  const handleRequestSubmit = async (e) => {
    e.preventDefault();
    try {
      const token = authService.getToken();
      
      await axios.post('http://localhost:5000/api/borrow/request', {
        ...requestFormData
      }, {
        headers: { Authorization: `Bearer ${token}` }
      });
      
      alert('Item borrowed successfully!');
      closeRequestModal();
      fetchBorrowTransactions();
      fetchAvailableItems();
    } catch (error) {
      console.error('Error creating borrow request:', error);
      alert(error.response?.data?.error || 'Failed to borrow item');
    }
  };

  const handleReturn = async () => {
    try {
      const token = authService.getToken();
      
      await axios.put(
        `http://localhost:5000/api/borrow/return/${selectedTransaction.id}`,
        { 
          condition_on_return: parseInt(returnCondition),
          return_notes: returnNotes
        },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      
      alert('Item returned successfully!');
      closeReturnModal();
      fetchBorrowTransactions();
      fetchAvailableItems();
    } catch (error) {
      console.error('Error returning item:', error);
      alert(error.response?.data?.error || 'Failed to return item');
    }
  };

  const handleAddBorrower = async (e) => {
    e.preventDefault();
    try {
      const token = authService.getToken();
      await axios.post('http://localhost:5000/api/borrow/borrowers', borrowerFormData, {
        headers: { Authorization: `Bearer ${token}` }
      });
      
      alert('Borrower added successfully!');
      closeAddBorrowerModal();
      fetchBorrowers();
    } catch (error) {
      console.error('Error adding borrower:', error);
      alert(error.response?.data?.error || 'Failed to add borrower');
    }
  };

  const closeRequestModal = () => {
    setShowRequestModal(false);
    setRequestFormData({
      borrower_id: '',
      item_id: '',
      quantity: '',
      expected_return_date: '',
      condition_on_borrow: '1',
      notes: ''
    });
  };

  const closeReturnModal = () => {
    setShowReturnModal(false);
    setSelectedTransaction(null);
    setReturnNotes('');
    setReturnCondition('1');
  };

  const closeAddBorrowerModal = () => {
    setShowAddBorrowerModal(false);
    setBorrowerFormData({
      first_name: '',
      last_name: '',
      phone: '',
      email: '',
      department: '',
      borrower_type: 'Student'
    });
  };

  const toggleSidebar = () => {
    setSidebarOpen(!sidebarOpen);
  };

  const handlePageChange = (page) => {
    setCurrentPage(page);
  };

  const formatDate = (dateString) => {
    if (!dateString) return 'N/A';
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US');
  };

  const getStatusBadge = (status) => {
    const badges = {
      'Borrowed': 'badge-status-approved',
      'Returned': 'badge-status-returned',
      'Overdue': 'badge-status-overdue',
      'Lost': 'badge-status-overdue',
      'Damaged': 'badge-status-overdue'
    };
    return badges[status] || 'badge-status';
  };

  const isOverdue = (transaction) => {
    return transaction.status === 'Overdue';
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
        <h1 className="text-3xl font-bold text-gray-800 mt-2">🔄 Borrow / Return System</h1>
      </div>

      <div className="max-w-7xl mx-auto p-6">
        <div className="flex justify-between items-center mb-8">
          <h2 className="text-3xl font-bold text-gray-800">🔄 Borrow Transactions</h2>
          <div className="flex gap-4">
            <button 
              className="bg-gradient-to-r from-purple-500 to-purple-700 text-white px-6 py-3 rounded-lg font-semibold text-base hover:-translate-y-0.5 hover:shadow-xl transition-all duration-300 shadow-lg"
              onClick={() => setShowRequestModal(true)}
            >
              ➕ Borrow Item
            </button>
            <button 
              className="bg-gradient-to-r from-blue-400 to-cyan-400 text-white px-6 py-3 rounded-lg font-semibold text-base hover:-translate-y-0.5 hover:shadow-xl transition-all duration-300 shadow-lg"
              onClick={() => setShowAddBorrowerModal(true)}
            >
              👤 Add Borrower
            </button>
            <button 
              className="bg-gradient-to-r from-pink-400 to-red-400 text-white px-6 py-3 rounded-lg font-semibold text-base hover:-translate-y-0.5 hover:shadow-xl transition-all duration-300 shadow-lg"
              onClick={fetchOverdueTransactions}
            >
              ⚠️ Check Overdue Items
            </button>
          </div>
        </div>

        {/* Filters Section */}
        <div className="flex gap-4 mb-6">
          <div className="flex-1">
            <input
              type="text"
              placeholder="🔍 Search by borrower, item, or transaction code..."
              value={searchTerm}
              onChange={(e) => {
                setSearchTerm(e.target.value);
                setCurrentPage(1);
              }}
              className="w-full px-4 py-3 border-2 border-gray-300 rounded-lg focus:outline-none focus:border-purple-500 transition-colors"
            />
          </div>
          
          <div>
            <select 
              value={selectedStatus} 
              onChange={(e) => {
                setSelectedStatus(e.target.value);
                setCurrentPage(1);
              }}
              className="px-4 py-3 border-2 border-gray-300 rounded-lg focus:outline-none focus:border-purple-500 bg-white min-w-[200px] transition-colors"
            >
              <option value="">All Status</option>
              <option value="Borrowed">Borrowed</option>
              <option value="Overdue">Overdue</option>
              <option value="Returned">Returned</option>
            </select>
          </div>
        </div>

        {/* Pagination Info */}
        <div className="text-gray-600 mb-4 text-sm">
          Showing {transactions.length > 0 ? ((currentPage - 1) * pagination.itemsPerPage + 1) : 0} - {Math.min(currentPage * pagination.itemsPerPage, pagination.totalItems)} of {pagination.totalItems} transactions
        </div>

        <div className="bg-white rounded-lg shadow-md overflow-x-auto">
          <table className="w-full border-collapse">
          <thead className="bg-gradient-to-r from-purple-500 to-purple-700 text-white">
            <tr>
              <th className="p-4 text-left font-semibold whitespace-nowrap">Transaction Code</th>
              <th className="p-4 text-left font-semibold whitespace-nowrap">Borrower</th>
              <th className="p-4 text-left font-semibold whitespace-nowrap">Phone</th>
              <th className="p-4 text-left font-semibold whitespace-nowrap">Item Code</th>
              <th className="p-4 text-left font-semibold whitespace-nowrap">Item Name</th>
              <th className="p-4 text-center font-semibold whitespace-nowrap">Quantity</th>
              <th className="p-4 text-left font-semibold whitespace-nowrap">Borrow Date</th>
              <th className="p-4 text-left font-semibold whitespace-nowrap">Expected Return</th>
              <th className="p-4 text-left font-semibold whitespace-nowrap">Actual Return</th>
              <th className="p-4 text-left font-semibold whitespace-nowrap">Status</th>
              <th className="p-4 text-center font-semibold whitespace-nowrap">Notes</th>
              <th className="p-4 text-left font-semibold whitespace-nowrap">Actions</th>
            </tr>
          </thead>
          <tbody>
            {transactions.length === 0 ? (
              <tr>
                <td colSpan="12" className="p-8 text-center text-gray-500">
                  No borrow transactions found.
                </td>
              </tr>
            ) : (
              transactions.map((transaction) => (
                <tr key={transaction.id} className={`border-b border-gray-200 hover:bg-gray-50 ${
                  transaction.status === 'Overdue' ? 'bg-red-50' : ''
                }`}>
                  <td className="p-4 font-mono text-sm">{transaction.transaction_code}</td>
                  <td className="p-4 font-semibold">{`${transaction.first_name} ${transaction.last_name}`}</td>
                  <td className="p-4 text-gray-600">{transaction.phone || 'N/A'}</td>
                  <td className="p-4 font-mono text-sm text-gray-600">{transaction.item_code}</td>
                  <td className="p-4">{transaction.item_name}</td>
                  <td className="p-4 text-center font-semibold">{transaction.quantity}</td>
                  <td className="p-4 text-sm">{formatDate(transaction.borrow_date)}</td>
                  <td className="p-4 text-sm">{formatDate(transaction.expected_return_date)}</td>
                  <td className="p-4 text-sm">{formatDate(transaction.actual_return_date)}</td>
                  <td className="p-4">
                    <span className={`inline-block px-3 py-1 rounded-full text-xs font-semibold whitespace-nowrap ${
                      transaction.status === 'Overdue' ? 'bg-red-100 text-red-800 animate-pulse' :
                      transaction.status === 'Borrowed' ? 'bg-green-100 text-green-800' :
                      transaction.status === 'Returned' ? 'bg-blue-100 text-blue-800' :
                      transaction.status === 'Lost' ? 'bg-gray-800 text-white' :
                      transaction.status === 'Damaged' ? 'bg-yellow-100 text-yellow-800' :
                      'bg-gray-100 text-gray-800'
                    }`}>
                      {transaction.status === 'Overdue' && '🔴 '}
                      {transaction.status}
                    </span>
                  </td>
                  <td className="p-4 text-center">
                    {(transaction.notes?.trim() || transaction.return_notes?.trim()) ? (
                      <button 
                        className="text-2xl hover:scale-125 transition-transform inline-block" 
                        onClick={() => {
                          setSelectedTransaction(transaction);
                          setShowNotesModal(true);
                        }}
                        title={`View notes: ${transaction.notes ? 'Borrow' : ''}${transaction.notes && transaction.return_notes ? ' & ' : ''}${transaction.return_notes ? 'Return' : ''}`}
                      >
                        📋
                      </button>
                    ) : (
                      <span className="text-gray-300">—</span>
                    )}
                  </td>
                  <td className="p-4">
                    <div className="flex gap-2 items-center">
                      {(transaction.status === 'Borrowed' || transaction.status === 'Overdue') && (
                        <button 
                          className="px-4 py-2 bg-gradient-to-r from-blue-500 to-blue-600 text-white rounded-lg hover:shadow-lg transition-all font-semibold flex items-center gap-1" 
                          onClick={() => {
                            setSelectedTransaction(transaction);
                            setShowReturnModal(true);
                          }}
                          title="Return Item"
                        >
                          <span>↩️</span>
                          <span>Return</span>
                        </button>
                      )}
                      {transaction.status === 'Returned' && (
                        <span className="px-4 py-2 bg-gray-100 text-gray-500 rounded-lg font-semibold">✓ Completed</span>
                      )}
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
              disabled={currentPage === 1}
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
              disabled={currentPage === pagination.totalPages}
              className="px-4 py-2 bg-white border-2 border-gray-300 rounded-lg font-semibold text-gray-700 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              Next →
            </button>
          </div>
        )}
      </div>

      {/* Borrow Item Modal */}
      {showRequestModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4" onClick={closeRequestModal}>
          <div className="bg-white rounded-lg shadow-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto" onClick={(e) => e.stopPropagation()}>
            <div className="bg-gradient-to-r from-purple-500 to-purple-700 text-white p-4 flex justify-between items-center rounded-t-lg sticky top-0 z-10">
              <h3 className="text-xl font-bold">➕ Borrow Item</h3>
              <button className="text-white hover:bg-white hover:bg-opacity-20 rounded-full w-8 h-8 flex items-center justify-center" onClick={closeRequestModal}>✕</button>
            </div>
            <form onSubmit={handleRequestSubmit} className="p-6">
              <div className="mb-4">
                <label className="block text-gray-700 font-semibold mb-2">Borrower*</label>
                <select
                  value={requestFormData.borrower_id}
                  onChange={(e) => setRequestFormData({...requestFormData, borrower_id: e.target.value})}
                  required
                  className="w-full px-4 py-2 border-2 border-gray-300 rounded-lg focus:outline-none focus:border-purple-500"
                >
                  <option value="">Select Borrower</option>
                  {borrowers.map(borrower => (
                    <option key={borrower.id} value={borrower.id}>
                      {`${borrower.borrower_code} - ${borrower.first_name} ${borrower.last_name} (${borrower.department || 'N/A'})`}
                    </option>
                  ))}
                </select>
              </div>

              <div className="mb-4">
                <label className="block text-gray-700 font-semibold mb-2">Item*</label>
                <select
                  value={requestFormData.item_id}
                  onChange={(e) => setRequestFormData({...requestFormData, item_id: e.target.value})}
                  required
                  className="w-full px-4 py-2 border-2 border-gray-300 rounded-lg focus:outline-none focus:border-purple-500"
                >
                  <option value="">Select Item</option>
                  {availableItems.map(item => (
                    <option key={item.id} value={item.id}>
                      {`${item.item_code} - ${item.name} (Available: ${item.quantity})`}
                    </option>
                  ))}
                </select>
              </div>

              <div className="mb-4">
                <label className="block text-gray-700 font-semibold mb-2">Quantity to Borrow*</label>
                <input
                  type="number"
                  min="1"
                  value={requestFormData.quantity}
                  onChange={(e) => setRequestFormData({...requestFormData, quantity: e.target.value})}
                  required
                  className="w-full px-4 py-2 border-2 border-gray-300 rounded-lg focus:outline-none focus:border-purple-500"
                />
              </div>

              <div className="mb-4">
                <label className="block text-gray-700 font-semibold mb-2">Expected Return Date*</label>
                <input
                  type="date"
                  value={requestFormData.expected_return_date}
                  onChange={(e) => setRequestFormData({...requestFormData, expected_return_date: e.target.value})}
                  required
                  className="w-full px-4 py-2 border-2 border-gray-300 rounded-lg focus:outline-none focus:border-purple-500"
                />
              </div>

              <div className="mb-4">
                <label className="block text-gray-700 font-semibold mb-2">Item Condition on Borrow*</label>
                <select
                  value={requestFormData.condition_on_borrow}
                  onChange={(e) => setRequestFormData({...requestFormData, condition_on_borrow: e.target.value})}
                  required
                  className="w-full px-4 py-2 border-2 border-gray-300 rounded-lg focus:outline-none focus:border-purple-500 bg-white"
                >
                  {conditions.map(condition => (
                    <option key={condition.id} value={condition.id}>
                      {condition.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="mb-4">
                <label className="block text-gray-700 font-semibold mb-2">Notes</label>
                <textarea
                  value={requestFormData.notes}
                  onChange={(e) => setRequestFormData({...requestFormData, notes: e.target.value})}
                  rows="3"
                  placeholder="Additional notes or purpose of borrowing..."
                  className="w-full px-4 py-2 border-2 border-gray-300 rounded-lg focus:outline-none focus:border-purple-500"
                />
              </div>

              <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-4">
                <p><strong>Note:</strong> Transaction code will be auto-generated. Item quantity will be deducted immediately.</p>
              </div>

              <div className="flex gap-3 justify-end">
                <button type="submit" className="px-6 py-2 bg-gradient-to-r from-green-500 to-green-600 text-white rounded-lg font-semibold hover:shadow-lg transition-all">
                  ✓ Borrow Item
                </button>
                <button type="button" onClick={closeRequestModal} className="px-6 py-2 bg-gray-300 text-gray-700 rounded-lg font-semibold hover:bg-gray-400 transition-colors">
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Return Modal */}
      {showReturnModal && selectedTransaction && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4" onClick={closeReturnModal}>
          <div className="bg-white rounded-lg shadow-2xl max-w-lg w-full" onClick={(e) => e.stopPropagation()}>
            <div className="bg-gradient-to-r from-purple-500 to-purple-700 text-white p-4 flex justify-between items-center rounded-t-lg">
              <h3 className="text-xl font-bold">↩️ Return Item</h3>
              <button className="text-white hover:bg-white hover:bg-opacity-20 rounded-full w-8 h-8 flex items-center justify-center" onClick={closeReturnModal}>✕</button>
            </div>
            <div className="p-6">
              <p className="mb-2"><strong>Transaction:</strong> {selectedTransaction.transaction_code}</p>
              <p className="mb-2"><strong>Borrower:</strong> {`${selectedTransaction.first_name} ${selectedTransaction.last_name}`}</p>
              <p className="mb-2"><strong>Item:</strong> {selectedTransaction.item_name}</p>
              <p className="mb-2"><strong>Quantity:</strong> {selectedTransaction.quantity}</p>
              <p className="mb-2"><strong>Borrow Date:</strong> {formatDate(selectedTransaction.borrow_date)}</p>
              <p className="mb-4"><strong>Expected Return:</strong> {formatDate(selectedTransaction.expected_return_date)}</p>
              {selectedTransaction.status === 'Overdue' && (
                <p className="bg-red-100 border border-red-400 text-red-700 px-4 py-2 rounded mb-4">⚠️ This item is OVERDUE!</p>
              )}
              <p className="bg-green-50 border border-green-200 text-green-700 px-4 py-2 rounded mb-4">✅ Returning this item will add {selectedTransaction.quantity} unit(s) back to inventory.</p>
              
              <div className="mb-4">
                <label className="block text-gray-700 font-semibold mb-2">Item Condition on Return*</label>
                <select
                  value={returnCondition}
                  onChange={(e) => setReturnCondition(e.target.value)}
                  required
                  className="w-full px-4 py-2 border-2 border-gray-300 rounded-lg focus:outline-none focus:border-purple-500 bg-white"
                >
                  {conditions.map(condition => (
                    <option key={condition.id} value={condition.id}>
                      {condition.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="mb-4">
                <label className="block text-gray-700 font-semibold mb-2">Return Notes (Optional)</label>
                <textarea
                  value={returnNotes}
                  onChange={(e) => setReturnNotes(e.target.value)}
                  placeholder="Add any notes about the return condition or comments..."
                  rows="3"
                  className="w-full px-4 py-2 border-2 border-gray-300 rounded-lg focus:outline-none focus:border-purple-500 resize-vertical"
                />
              </div>
            </div>
            <div className="flex gap-3 justify-end p-6 pt-0">
              <button onClick={handleReturn} className="px-6 py-2 bg-gradient-to-r from-green-500 to-green-600 text-white rounded-lg font-semibold hover:shadow-lg transition-all">
                ✓ Confirm Return
              </button>
              <button onClick={closeReturnModal} className="px-6 py-2 bg-gray-300 text-gray-700 rounded-lg font-semibold hover:bg-gray-400 transition-colors">
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Overdue Modal */}
      {showOverdueModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4" onClick={() => setShowOverdueModal(false)}>
          <div className="bg-white rounded-lg shadow-2xl max-w-5xl w-full max-h-[90vh] overflow-y-auto" onClick={(e) => e.stopPropagation()}>
            <div className="bg-gradient-to-r from-purple-500 to-purple-700 text-white p-4 flex justify-between items-center rounded-t-lg sticky top-0 z-10">
              <h3 className="text-xl font-bold">⚠️ Overdue Items</h3>
              <button className="text-white hover:bg-white hover:bg-opacity-20 rounded-full w-8 h-8 flex items-center justify-center" onClick={() => setShowOverdueModal(false)}>✕</button>
            </div>
            <div className="p-6">
              {overdueTransactions.length === 0 ? (
                <p className="bg-green-50 border border-green-200 text-green-700 p-4 rounded text-center">✅ No overdue items! All items are returned on time.</p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full border-collapse">
                    <thead className="bg-gradient-to-r from-purple-500 to-purple-700 text-white">
                      <tr>
                        <th className="p-3 text-left">Transaction Code</th>
                        <th className="p-3 text-left">Borrower</th>
                        <th className="p-3 text-left">Phone</th>
                        <th className="p-3 text-left">Item</th>
                        <th className="p-3 text-left">Quantity</th>
                        <th className="p-3 text-left">Expected Return</th>
                        <th className="p-3 text-left">Days Overdue</th>
                      </tr>
                    </thead>
                    <tbody>
                      {overdueTransactions.map((transaction) => (
                        <tr key={transaction.id} className="border-b border-gray-200 hover:bg-gray-50">
                          <td className="p-3">{transaction.transaction_code}</td>
                          <td className="p-3">{`${transaction.first_name} ${transaction.last_name}`}</td>
                          <td className="p-3">{transaction.phone || 'N/A'}</td>
                          <td className="p-3">{transaction.item_name}</td>
                          <td className="p-3">{transaction.quantity}</td>
                          <td className="p-3">{formatDate(transaction.expected_return_date)}</td>
                          <td className="p-3 text-red-600 font-bold">{transaction.days_overdue} days</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
            <div className="flex justify-end p-6 pt-0">
              <button onClick={() => setShowOverdueModal(false)} className="px-6 py-2 bg-gradient-to-r from-green-500 to-green-600 text-white rounded-lg font-semibold hover:shadow-lg transition-all">
                ✓ Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Add Borrower Modal */}
      {showAddBorrowerModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4" onClick={closeAddBorrowerModal}>
          <div className="bg-white rounded-lg shadow-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto" onClick={(e) => e.stopPropagation()}>
            <div className="bg-gradient-to-r from-purple-500 to-purple-700 text-white p-4 flex justify-between items-center rounded-t-lg sticky top-0 z-10">
              <h3 className="text-xl font-bold">👤 Add New Borrower</h3>
              <button className="text-white hover:bg-white hover:bg-opacity-20 rounded-full w-8 h-8 flex items-center justify-center" onClick={closeAddBorrowerModal}>✕</button>
            </div>
            <form onSubmit={handleAddBorrower} className="p-6">
              <div className="grid grid-cols-2 gap-4 mb-4">
                <div>
                  <label className="block text-gray-700 font-semibold mb-2">First Name*</label>
                  <input
                    type="text"
                    value={borrowerFormData.first_name}
                    onChange={(e) => setBorrowerFormData({...borrowerFormData, first_name: e.target.value})}
                    required
                    className="w-full px-4 py-2 border-2 border-gray-300 rounded-lg focus:outline-none focus:border-purple-500"
                  />
                </div>

                <div>
                  <label className="block text-gray-700 font-semibold mb-2">Last Name*</label>
                  <input
                    type="text"
                    value={borrowerFormData.last_name}
                    onChange={(e) => setBorrowerFormData({...borrowerFormData, last_name: e.target.value})}
                    required
                    className="w-full px-4 py-2 border-2 border-gray-300 rounded-lg focus:outline-none focus:border-purple-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4 mb-4">
                <div>
                  <label className="block text-gray-700 font-semibold mb-2">Phone</label>
                  <input
                    type="text"
                    value={borrowerFormData.phone}
                    onChange={(e) => setBorrowerFormData({...borrowerFormData, phone: e.target.value})}
                    className="w-full px-4 py-2 border-2 border-gray-300 rounded-lg focus:outline-none focus:border-purple-500"
                  />
                </div>

                <div>
                  <label className="block text-gray-700 font-semibold mb-2">Email</label>
                  <input
                    type="email"
                    value={borrowerFormData.email}
                    onChange={(e) => setBorrowerFormData({...borrowerFormData, email: e.target.value})}
                    className="w-full px-4 py-2 border-2 border-gray-300 rounded-lg focus:outline-none focus:border-purple-500"
                  />
                </div>
              </div>

              <div className="mb-4">
                <label className="block text-gray-700 font-semibold mb-2">Department</label>
                <input
                  type="text"
                  value={borrowerFormData.department}
                  onChange={(e) => setBorrowerFormData({...borrowerFormData, department: e.target.value})}
                  placeholder="e.g., Engineering, Science, Arts"
                  className="w-full px-4 py-2 border-2 border-gray-300 rounded-lg focus:outline-none focus:border-purple-500"
                />
              </div>

              <div className="mb-4">
                <label className="block text-gray-700 font-semibold mb-2">Borrower Type*</label>
                <select
                  value={borrowerFormData.borrower_type}
                  onChange={(e) => setBorrowerFormData({...borrowerFormData, borrower_type: e.target.value})}
                  required
                  className="w-full px-4 py-2 border-2 border-gray-300 rounded-lg focus:outline-none focus:border-purple-500 bg-white"
                >
                  <option value="Student">Student</option>
                  <option value="Faculty">Faculty</option>
                  <option value="Staff">Staff</option>
                  <option value="External">External</option>
                </select>
              </div>

              <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-4">
                <p><strong>Note:</strong> Borrower code will be auto-generated (e.g., BR-20260207-001)</p>
              </div>

              <div className="flex gap-3 justify-end">
                <button type="submit" className="px-6 py-2 bg-gradient-to-r from-green-500 to-green-600 text-white rounded-lg font-semibold hover:shadow-lg transition-all">
                  ✓ Add Borrower
                </button>
                <button type="button" onClick={closeAddBorrowerModal} className="px-6 py-2 bg-gray-300 text-gray-700 rounded-lg font-semibold hover:bg-gray-400 transition-colors">
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Notes Modal */}
      {showNotesModal && selectedTransaction && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg">
            <div className="bg-gradient-to-r from-purple-500 to-purple-700 p-6 rounded-t-2xl flex justify-between items-center">
              <h3 className="text-white text-2xl font-bold">📝 Transaction Notes</h3>
              <button 
                onClick={() => {
                  setShowNotesModal(false);
                  setSelectedTransaction(null);
                }} 
                className="text-white hover:bg-white hover:bg-opacity-20 rounded-full w-8 h-8 flex items-center justify-center transition-all"
              >
                ✕
              </button>
            </div>
            <div className="p-6">
              {/* Header Row */}
              <div className="grid grid-cols-2 gap-4 mb-2">
                <div className="text-center">
                  <p className="text-sm font-semibold text-gray-700">When Borrowed</p>
                </div>
                <div className="text-center">
                  <p className="text-sm font-semibold text-gray-700">When Returned</p>
                </div>
              </div>

              {/* Condition Row */}
              <div className="grid grid-cols-2 gap-4 mb-4 pb-4 border-b border-gray-200">
                <div className="bg-blue-50 border border-blue-200 rounded-lg p-3 text-center">
                  <p className="text-xs text-gray-500 mb-1">Condition</p>
                  <p className="text-base font-semibold text-gray-800">{selectedTransaction.condition_on_borrow || 'N/A'}</p>
                </div>
                <div className="bg-green-50 border border-green-200 rounded-lg p-3 text-center">
                  <p className="text-xs text-gray-500 mb-1">Condition</p>
                  <p className="text-base font-semibold text-gray-800">{selectedTransaction.condition_on_return || 'N/A'}</p>
                </div>
              </div>

              {/* Notes Row */}
              <div className="grid grid-cols-2 gap-4 mb-4">
                <div>
                  <p className="text-xs text-gray-500 mb-2">Note</p>
                  <div className="bg-blue-50 border border-blue-200 rounded-lg p-3 min-h-[80px]">
                    <p className="text-sm text-gray-700 leading-relaxed whitespace-pre-wrap">
                      {selectedTransaction.notes || 'No notes'}
                    </p>
                  </div>
                </div>
                <div>
                  <p className="text-xs text-gray-500 mb-2">Note</p>
                  <div className="bg-green-50 border border-green-200 rounded-lg p-3 min-h-[80px]">
                    <p className="text-sm text-gray-700 leading-relaxed whitespace-pre-wrap">
                      {selectedTransaction.return_notes || 'No notes'}
                    </p>
                  </div>
                </div>
              </div>
              
              <div className="flex justify-end mt-4">
                <button 
                  onClick={() => {
                    setShowNotesModal(false);
                    setSelectedTransaction(null);
                  }} 
                  className="px-6 py-2 bg-gray-300 text-gray-700 rounded-lg font-semibold hover:bg-gray-400 transition-colors"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default BorrowReturn;
