import React, { useState, useEffect } from 'react';
import api from '../api/api';
import toast from 'react-hot-toast';
import { UploadCloud, Trash2, Search, Users as UsersIcon, Info, MessageSquare, Clock, X, CheckCircle2, XCircle, RefreshCw } from 'lucide-react';

const Contacts = () => {
  const [contacts, setContacts] = useState([]);
  const [file, setFile] = useState(null);
  const [category, setCategory] = useState('');
  const [loading, setLoading] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedContact, setSelectedContact] = useState(null);
  const [contactMessages, setContactMessages] = useState([]);
  const [loadingMessages, setLoadingMessages] = useState(false);

  const fetchContacts = async () => {
    try {
      const res = await api.get('/contacts');
      setContacts(res.data);
    } catch (err) {
      toast.error('Failed to fetch contacts');
    }
  };

  useEffect(() => {
    fetchContacts();
  }, []);

  const handleUpload = async (e) => {
    e.preventDefault();
    if (!file) return toast.error('Please select a file');

    const formData = new FormData();
    formData.append('file', file);
    if (category) formData.append('category', category);

    setLoading(true);
    try {
      const res = await api.post('/contacts/upload', formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      toast.success(res.data.msg);
      setFile(null);
      setCategory('');
      fetchContacts();
    } catch (err) {
      toast.error(err.response?.data?.msg || 'Upload failed');
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Are you sure you want to delete this contact?')) return;
    try {
      await api.delete(`/contacts/${id}`);
      toast.success('Contact deleted');
      setContacts(contacts.filter(c => c._id !== id));
    } catch (err) {
      toast.error('Failed to delete contact');
    }
  };

  const fetchContactHistory = async (contact) => {
    setSelectedContact(contact);
    setLoadingMessages(true);
    try {
      const res = await api.get(`/campaigns/contact/${contact._id}`);
      setContactMessages(res.data);
    } catch (err) {
      toast.error('Failed to load contact history');
    } finally {
      setLoadingMessages(false);
    }
  };

  const filteredContacts = contacts.filter(c => 
    c.name.toLowerCase().includes(searchTerm.toLowerCase()) || 
    c.phone.includes(searchTerm)
  );

  return (
    <div className="max-w-6xl mx-auto space-y-10">
      <div className="flex justify-between items-end">
        <div>
          <h1 className="text-4xl font-black text-slate-900 tracking-tight">Contacts</h1>
          <p className="text-slate-500 font-medium mt-2">Manage your audience and import contacts in bulk.</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-10">
        {/* Upload Section */}
        <div className="glass-card p-8 h-fit sticky top-8">
          <div className="flex items-center space-x-3 mb-6">
            <div className="w-10 h-10 rounded-2xl bg-emerald-50 flex items-center justify-center text-emerald-600">
              <UploadCloud size={24} />
            </div>
            <h2 className="text-xl font-black text-slate-800 tracking-tight">Bulk Import</h2>
          </div>
          
          <form onSubmit={handleUpload} className="space-y-6">
            <div className="group relative border-2 border-dashed border-slate-200 rounded-3xl p-10 text-center hover:border-emerald-500 hover:bg-emerald-50/30 transition-all duration-300 cursor-pointer overflow-hidden">
              <input 
                type="file" 
                accept=".csv, application/vnd.openxmlformats-officedocument.spreadsheetml.sheet, application/vnd.ms-excel"
                onChange={(e) => setFile(e.target.files[0])}
                className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10"
              />
              <div className="relative z-0 flex flex-col items-center">
                <div className="w-16 h-16 bg-slate-50 rounded-2xl flex items-center justify-center text-slate-400 group-hover:bg-emerald-100 group-hover:text-emerald-600 transition-all duration-300 mb-4">
                  <UploadCloud size={32} />
                </div>
                <p className="text-sm font-bold text-slate-700 group-hover:text-emerald-700 transition-colors">
                  {file ? file.name : 'Drop your file here'}
                </p>
                <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest mt-2">Supports CSV & Excel</p>
              </div>
            </div>

            <div className="space-y-2">
              <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest px-1">Audience Category</label>
              <input
                type="text"
                placeholder="e.g. Premium Users"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="input-field"
              />
            </div>

            <button 
              type="submit" 
              disabled={loading || !file}
              className={`btn-primary w-full ${loading || !file ? 'opacity-50 cursor-not-allowed shadow-none grayscale' : ''}`}
            >
              {loading ? 'Uploading...' : 'Import Now'}
            </button>
          </form>

          <div className="mt-8 p-6 bg-slate-50/50 rounded-2xl border border-slate-100">
            <div className="flex items-start space-x-3">
              <Info size={16} className="text-emerald-500 mt-0.5 shrink-0" />
              <div>
                <p className="text-xs font-bold text-slate-700 mb-1">Import Tip</p>
                <p className="text-[10px] leading-relaxed text-slate-500 font-medium">
                  Ensure your file has <strong>name</strong> and <strong>phone</strong> columns. Custom columns will be saved as attributes.
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Contacts List */}
        <div className="lg:col-span-2 glass-card overflow-hidden flex flex-col">
          <div className="p-8 border-b border-slate-100 flex flex-col sm:flex-row justify-between items-start sm:items-center space-y-4 sm:space-y-0">
            <div className="flex items-center space-x-3">
              <div className="w-10 h-10 rounded-2xl bg-indigo-50 flex items-center justify-center text-indigo-600">
                <UsersIcon size={24} />
              </div>
              <div>
                <h2 className="text-xl font-black text-slate-800 tracking-tight">Active Contacts</h2>
                <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">{contacts.length} Total Users</p>
              </div>
            </div>
            
            <div className="relative w-full sm:w-72 group">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-emerald-500 transition-colors" size={18} />
              <input 
                type="text" 
                placeholder="Find a contact..." 
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-12 pr-4 py-3 bg-slate-50 border border-slate-100 rounded-2xl focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 outline-none transition-all duration-300 text-sm font-medium"
              />
            </div>
          </div>
          
          <div className="overflow-y-auto max-h-[650px]">
            <table className="w-full text-left">
              <thead className="bg-slate-50/50 sticky top-0 z-20">
                <tr>
                  <th className="px-8 py-4 text-[10px] font-black text-slate-400 uppercase tracking-widest">Name</th>
                  <th className="px-8 py-4 text-[10px] font-black text-slate-400 uppercase tracking-widest">Identifier</th>
                  <th className="px-8 py-4 text-[10px] font-black text-slate-400 uppercase tracking-widest">Group</th>
                  <th className="px-8 py-4 text-[10px] font-black text-slate-400 uppercase tracking-widest text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-50">
                {filteredContacts.length === 0 ? (
                  <tr>
                    <td colSpan="4" className="px-8 py-24 text-center">
                      <div className="flex flex-col items-center justify-center space-y-4">
                        <div className="w-20 h-20 bg-slate-50 rounded-full flex items-center justify-center text-slate-300">
                          <UsersIcon size={40} />
                        </div>
                        <p className="text-slate-400 font-bold uppercase tracking-widest text-xs">No contacts match your search</p>
                      </div>
                    </td>
                  </tr>
                ) : (
                  filteredContacts.map(contact => (
                    <tr key={contact._id} className="hover:bg-slate-50/30 transition-colors group">
                      <td className="px-8 py-5">
                        <p className="font-bold text-slate-800 group-hover:text-emerald-600 transition-colors">{contact.name}</p>
                      </td>
                      <td className="px-8 py-5">
                        <p className="text-sm font-medium text-slate-600">{contact.phone}</p>
                      </td>
                      <td className="px-8 py-5">
                        <span className="px-3 py-1 bg-white border border-slate-100 rounded-full text-[10px] font-black text-slate-500 uppercase tracking-widest">
                          {contact.category || 'General'}
                        </span>
                      </td>
                      <td className="px-8 py-5 text-right">
                        <div className="flex items-center justify-end space-x-2">
                          <button 
                            onClick={() => fetchContactHistory(contact)}
                            className="w-10 h-10 rounded-xl flex items-center justify-center text-slate-300 hover:text-emerald-500 hover:bg-emerald-50 opacity-0 group-hover:opacity-100 transition-all duration-300"
                            title="View History"
                          >
                            <MessageSquare size={18} />
                          </button>
                          <button 
                            onClick={() => handleDelete(contact._id)}
                            className="w-10 h-10 rounded-xl flex items-center justify-center text-slate-300 hover:text-rose-500 hover:bg-rose-50 opacity-0 group-hover:opacity-100 transition-all duration-300"
                            title="Delete Contact"
                          >
                            <Trash2 size={18} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* History Slide-over/Modal */}
      {selectedContact && (
        <div className="fixed inset-0 z-[100] flex items-center justify-end">
          <div className="absolute inset-0 bg-slate-900/20 backdrop-blur-sm" onClick={() => setSelectedContact(null)}></div>
          <div className="relative w-full max-w-lg h-full bg-white shadow-2xl flex flex-col animate-in slide-in-from-right duration-500">
            <div className="p-8 border-b border-slate-100 flex justify-between items-center bg-slate-50/50">
              <div>
                <h2 className="text-xl font-black text-slate-800 tracking-tight">{selectedContact.name}</h2>
                <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">{selectedContact.phone}</p>
              </div>
              <button 
                onClick={() => setSelectedContact(null)}
                className="w-10 h-10 rounded-xl flex items-center justify-center text-slate-400 hover:bg-slate-100 hover:text-slate-600 transition-all"
              >
                <X size={20} />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-8 space-y-6">
              {loadingMessages ? (
                <div className="h-64 flex flex-col items-center justify-center space-y-4">
                  <RefreshCw size={32} className="text-emerald-500 animate-spin" />
                  <p className="text-slate-400 font-bold uppercase tracking-widest text-[10px]">Retrieving History...</p>
                </div>
              ) : contactMessages.length === 0 ? (
                <div className="h-64 flex flex-col items-center justify-center space-y-4">
                  <div className="w-16 h-16 bg-slate-50 rounded-full flex items-center justify-center text-slate-200">
                    <MessageSquare size={32} />
                  </div>
                  <p className="text-slate-400 font-bold uppercase tracking-widest text-[10px]">No messages sent yet</p>
                </div>
              ) : (
                contactMessages.map((msg, idx) => (
                  <div key={idx} className="relative pl-8 border-l-2 border-slate-100 py-2">
                    <div className={`absolute left-[-9px] top-4 w-4 h-4 rounded-full border-2 border-white shadow-sm ${
                      msg.status === 'sent' ? 'bg-emerald-500' : 'bg-rose-500'
                    }`}></div>
                    <div className="bg-slate-50 rounded-2xl p-5 border border-slate-100">
                      <div className="flex justify-between items-start mb-2">
                        <span className={`text-[9px] font-black uppercase tracking-widest px-2 py-0.5 rounded ${
                          msg.status === 'sent' ? 'bg-emerald-100 text-emerald-700' : 'bg-rose-100 text-rose-700'
                        }`}>
                          {msg.status}
                        </span>
                        <span className="text-[10px] font-bold text-slate-400 flex items-center">
                          <Clock size={10} className="mr-1" />
                          {new Date(msg.sentAt).toLocaleString([], { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}
                        </span>
                      </div>
                      <p className="text-xs text-slate-600 leading-relaxed italic">"{msg.message}"</p>
                      {msg.error && <p className="mt-2 text-[9px] text-rose-500 font-bold bg-rose-50 p-2 rounded-lg border border-rose-100">{msg.error}</p>}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Contacts;
