import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import Login from './components/Login.jsx';
import Register from './components/Register.jsx';
import Dashboard from './components/Dashboard.jsx';
import InventoryManagement from './components/InventoryManagement.jsx';
import SupplyMonitoring from './components/SupplyMonitoring.jsx';
import BorrowReturn from './components/BorrowReturn.jsx';
import Reports from './components/Reports.jsx';
import UserManagement from './components/UserManagement.jsx';

function App() {
  return (
    <Router>
      <div className="App">
        <Routes>
          <Route path="/" element={<Navigate to="/login" />} />
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route path="/dashboard" element={<Dashboard />} />
          <Route path="/inventory" element={<InventoryManagement />} />
          <Route path="/supply" element={<SupplyMonitoring />} />
          <Route path="/borrow" element={<BorrowReturn />} />
          <Route path="/reports" element={<Reports />} />
          <Route path="/users" element={<UserManagement />} />
        </Routes>
      </div>
    </Router>
  );
}

export default App;
