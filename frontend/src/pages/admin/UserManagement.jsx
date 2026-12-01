import React, { useState, useEffect } from 'react';
import { api } from '../../api/client';
import { 
  Users, 
  UserPlus, 
  Search, 
  Shield, 
  ShieldAlert, 
  CheckCircle2, 
  AlertTriangle, 
  RefreshCw, 
  X, 
  Send,
  Lock
} from 'lucide-react';

export function UserManagement() {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [roleFilter, setRoleFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');

  // Create Staff Modal
  const [staffModalOpen, setStaffModalOpen] = useState(false);
  const [staffName, setStaffName] = useState('');
  const [staffEmail, setStaffEmail] = useState('');
  const [staffPassword, setStaffPassword] = useState('');
  const [staffRole, setStaffRole] = useState('coordinator');
  const [staffContact, setStaffContact] = useState('');
  const [submittingStaff, setSubmittingStaff] = useState(false);

  const loadUsers = async () => {
    try {
      setLoading(true);
      const data = await api.getUsersList({
        role: roleFilter,
        status: statusFilter,
        search: searchTerm
      });
      setUsers(data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const timer = setTimeout(() => {
      loadUsers();
    }, 200);
    return () => clearTimeout(timer);
  }, [searchTerm, roleFilter, statusFilter]);

  const handleUpdateStatus = async (userId, currentStatus) => {
    const nextStatus = currentStatus === 'active' ? 'suspended' : 'active';
    if (!window.confirm(`Are you sure you want to change this account status to "${nextStatus}"?`)) return;

    try {
      await api.updateUserStatus(userId, nextStatus);
      loadUsers();
    } catch (err) {
      alert('Status change failed: ' + err.message);
    }
  };

  const handleCreateStaff = async (e) => {
    e.preventDefault();
    try {
      setSubmittingStaff(true);
      await api.createStaffUser({
        full_name: staffName,
        email: staffEmail,
        password: staffPassword,
        role: staffRole,
        contact_number: staffContact
      });
      setStaffModalOpen(false);
      setStaffName('');
      setStaffEmail('');
      loadUsers();
    } catch (err) {
      alert('Failed to create staff account: ' + err.message);
    } finally {
      setSubmittingStaff(false);
    }
  };

  return (
    <div className="space-y-6">
      
      {/* Header */}
      <div className="bg-white rounded-2xl p-6 border border-slate-200/80 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-900">Student & Staff Account Management</h1>
          <p className="text-xs text-slate-500">
            Audit registered student volunteers, oversee activity coordinator privileges, and manage security account states.
          </p>
        </div>

        <button
          onClick={() => setStaffModalOpen(true)}
          className="px-4 py-2.5 bg-ua-blue hover:bg-blue-900 text-white font-bold text-xs rounded-xl shadow transition flex items-center gap-2 shrink-0"
        >
          <UserPlus className="w-4 h-4 text-amber-300" />
          <span>Create Staff User</span>
        </button>
      </div>

      {/* Table Container */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm overflow-hidden">
        
        {/* Controls */}
        <div className="p-4 border-b border-slate-100 grid grid-cols-1 sm:grid-cols-4 gap-3">
          <div className="relative sm:col-span-2">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3.5" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search by name, student ID, email..."
              className="w-full pl-10 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:ring-2 focus:ring-ua-navy focus:bg-white transition"
            />
          </div>

          <div>
            <select
              value={roleFilter}
              onChange={(e) => setRoleFilter(e.target.value)}
              className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-700"
            >
              <option value="">All User Roles</option>
              <option value="student">Students</option>
              <option value="coordinator">Coordinators</option>
              <option value="admin">Administrators</option>
            </select>
          </div>

          <div>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-700"
            >
              <option value="">All Account Statuses</option>
              <option value="active">Active</option>
              <option value="suspended">Suspended</option>
              <option value="inactive">Inactive</option>
            </select>
          </div>
        </div>

        {/* Users Table */}
        {loading ? (
          <div className="py-20 flex flex-col items-center justify-center space-y-3">
            <RefreshCw className="w-8 h-8 text-blue-600 animate-spin" />
            <p className="text-xs text-slate-500 font-medium">Loading user accounts...</p>
          </div>
        ) : users.length === 0 ? (
          <div className="py-16 text-center space-y-2">
            <Users className="w-10 h-10 text-slate-300 mx-auto" />
            <p className="text-xs font-bold text-slate-700">No accounts matched your filters</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50/80 text-slate-400 uppercase font-bold text-[10px] tracking-wider border-b border-slate-100">
                <tr>
                  <th className="py-3 px-4">Name & ID</th>
                  <th className="py-3 px-4">Role</th>
                  <th className="py-3 px-4">Course / Department</th>
                  <th className="py-3 px-4">Email & Contact</th>
                  <th className="py-3 px-4">Account Status</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {users.map((u) => (
                  <tr key={u.id} className="hover:bg-slate-50/60 transition">
                    <td className="py-3.5 px-4">
                      <div className="font-bold text-slate-900">{u.full_name}</div>
                      <div className="font-mono text-[11px] text-blue-700">
                        {u.student_id || 'UA-STAFF'}
                      </div>
                    </td>

                    <td className="py-3.5 px-4">
                      <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase ${
                        u.role === 'admin'
                          ? 'bg-purple-100 text-purple-800'
                          : u.role === 'coordinator'
                          ? 'bg-blue-100 text-blue-800'
                          : 'bg-emerald-100 text-emerald-800'
                      }`}>
                        {u.role}
                      </span>
                    </td>

                    <td className="py-3.5 px-4 text-slate-600">
                      {u.course_section || 'CEVSO Administration'}
                    </td>

                    <td className="py-3.5 px-4 text-slate-600">
                      <div>{u.email}</div>
                      {u.contact_number && (
                        <div className="text-[11px] text-slate-400 font-mono">{u.contact_number}</div>
                      )}
                    </td>

                    <td className="py-3.5 px-4">
                      <span className={`px-2 py-0.5 rounded-full font-bold text-[10px] ${
                        u.account_status === 'active'
                          ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                          : 'bg-red-50 text-red-700 border border-red-200'
                      }`}>
                        {u.account_status}
                      </span>
                    </td>

                    <td className="py-3.5 px-4 text-right">
                      {u.role !== 'admin' && (
                        <button
                          onClick={() => handleUpdateStatus(u.id, u.account_status)}
                          className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition ${
                            u.account_status === 'active'
                              ? 'bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-300'
                              : 'bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-300'
                          }`}
                        >
                          {u.account_status === 'active' ? 'Suspend' : 'Activate'}
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

      </div>

      {/* Create Staff Modal */}
      {staffModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4 animate-in fade-in duration-150">
          <div className="bg-white rounded-2xl max-w-md w-full shadow-2xl border border-slate-200 overflow-hidden">
            
            <div className="bg-ua-blue text-white p-5 flex items-center justify-between">
              <div>
                <h3 className="font-bold text-base">Create University Staff Account</h3>
                <p className="text-xs text-blue-200">CEVSO Coordinator or Administrator</p>
              </div>
              <button 
                onClick={() => setStaffModalOpen(false)}
                className="text-blue-200 hover:text-white p-1 rounded-lg hover:bg-blue-900"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateStaff} className="p-6 space-y-4 text-xs">
              
              <div className="space-y-1">
                <label className="block font-bold text-slate-700">Full Name</label>
                <input
                  type="text"
                  value={staffName}
                  onChange={(e) => setStaffName(e.target.value)}
                  placeholder="e.g. Prof. Juan Dela Cruz"
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-ua-navy focus:bg-white"
                  required
                />
              </div>

              <div className="space-y-1">
                <label className="block font-bold text-slate-700">Email Address (@ua.edu.ph)</label>
                <input
                  type="email"
                  value={staffEmail}
                  onChange={(e) => setStaffEmail(e.target.value)}
                  placeholder="name@ua.edu.ph"
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-ua-navy focus:bg-white"
                  required
                />
              </div>

              <div className="space-y-1">
                <label className="block font-bold text-slate-700">Role Privilege Level</label>
                <select
                  value={staffRole}
                  onChange={(e) => setStaffRole(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-ua-navy focus:bg-white font-semibold"
                >
                  <option value="coordinator">Coordinator (Attendance Scanning, Review & Evaluations)</option>
                  <option value="admin">Administrator (Full System & Security Privileges)</option>
                </select>
              </div>

              <div className="space-y-1">
                <label className="block font-bold text-slate-700">Initial Password</label>
                <input
                  type="password"
                  value={staffPassword}
                  onChange={(e) => setStaffPassword(e.target.value)}
                  placeholder="Min 6 characters"
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-ua-navy focus:bg-white"
                  required
                />
              </div>

              <div className="space-y-1">
                <label className="block font-bold text-slate-700">Contact Number</label>
                <input
                  type="text"
                  value={staffContact}
                  onChange={(e) => setStaffContact(e.target.value)}
                  placeholder="09XX-XXX-XXXX"
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-ua-navy focus:bg-white"
                />
              </div>

              <div className="pt-3 border-t border-slate-100 flex justify-end space-x-3">
                <button
                  type="button"
                  onClick={() => setStaffModalOpen(false)}
                  className="px-4 py-2 text-slate-600 bg-slate-100 rounded-xl hover:bg-slate-200 font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submittingStaff}
                  className="px-5 py-2 bg-ua-blue hover:bg-blue-900 text-white font-bold rounded-xl shadow transition disabled:opacity-50 flex items-center gap-2"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>{submittingStaff ? 'Creating...' : 'Create Staff User'}</span>
                </button>
              </div>

            </form>

          </div>
        </div>
      )}

    </div>
  );
}
