import React, { useState, useEffect } from 'react';
import api from '../api/api';
import toast from 'react-hot-toast';
import { Send, Users, AlertCircle, RefreshCw, Image as ImageIcon, Sparkles, FileText, CheckCircle2, XCircle, Eye, ChevronRight, X, Clock, UploadCloud, Check, CheckCheck } from 'lucide-react';

const Campaigns = () => {
  const [contacts, setContacts] = useState([]);
  const [campaigns, setCampaigns] = useState([]);
  const [metaTemplates, setMetaTemplates] = useState([]);
  const [selectedMetaTemplate, setSelectedMetaTemplate] = useState(null);
  const [parameterMappings, setParameterMappings] = useState([]);
  const [isTemplateCampaign, setIsTemplateCampaign] = useState(false);
  const [formData, setFormData] = useState({
    name: '',
    messageTemplate: '',
    category: '',
    contactIds: [],
    media: null,
    mediaUrl: ''
  });
  const [audienceType, setAudienceType] = useState('category');
  const [audienceFile, setAudienceFile] = useState(null);
  const [uploadingAudience, setUploadingAudience] = useState(false);
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [selectedCampaign, setSelectedCampaign] = useState(null);
  const [campaignMessages, setCampaignMessages] = useState([]);
  const [loadingMessages, setLoadingMessages] = useState(false);

  const fetchInitialData = async () => {
    try {
      const [campRes, contRes] = await Promise.all([
        api.get('/campaigns/logs'),
        api.get('/contacts')
      ]);
      setCampaigns(campRes.data);
      setContacts(contRes.data);

      try {
        const tempRes = await api.get('/campaigns/templates');
        setMetaTemplates(tempRes.data || []);
      } catch (err) {
        console.warn('Failed to load Meta templates, fallback to text-only mode', err);
      }
    } catch (err) {
      toast.error('Failed to load data');
    }
  };

  useEffect(() => {
    fetchInitialData();
  }, []);

  const handleRefresh = async () => {
    setRefreshing(true);
    await fetchInitialData();
    setRefreshing(false);
  };

  const handleViewDetails = async (campaign) => {
    setSelectedCampaign(campaign);
    setLoadingMessages(true);
    try {
      const res = await api.get(`/campaigns/${campaign._id}/messages`);
      setCampaignMessages(res.data);
    } catch (err) {
      toast.error('Failed to load transmission details');
    } finally {
      setLoadingMessages(false);
    }
  };

  const uniqueCategories = [...new Set(contacts.map(c => c.category || 'General'))];

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    let finalCategory = formData.category;
    let finalContactIds = formData.contactIds;

    if (audienceType === 'category' && !finalCategory) {
      return toast.error('Please select an audience category');
    }
    if (audienceType === 'individuals' && finalContactIds.length === 0) {
      return toast.error('Please select at least one contact');
    }
    
    setLoading(true);
    try {
      if (audienceType === 'file') {
        if (!audienceFile) {
          setLoading(false);
          return toast.error('Please upload an audience file');
        }
        setUploadingAudience(true);
        const uploadData = new FormData();
        uploadData.append('file', audienceFile);
        const tempCategory = `Campaign File - ${new Date().getTime()}`;
        uploadData.append('category', tempCategory);
        
        await api.post('/contacts/upload', uploadData, {
          headers: { 'Content-Type': 'multipart/form-data' }
        });
        
        finalCategory = tempCategory;
        finalContactIds = [];
        setUploadingAudience(false);
      }

      const submitData = new FormData();
      submitData.append('name', formData.name);
      
      if (isTemplateCampaign && selectedMetaTemplate) {
        submitData.append('templateName', selectedMetaTemplate.name);
        submitData.append('languageCode', selectedMetaTemplate.language);
        submitData.append('parameterMappings', JSON.stringify(parameterMappings));
        const bodyComp = selectedMetaTemplate.components.find(c => c.type === 'BODY');
        submitData.append('messageTemplate', bodyComp ? bodyComp.text : '');
      } else {
        submitData.append('messageTemplate', formData.messageTemplate);
      }
      
      if (audienceType === 'category' || audienceType === 'file') {
        submitData.append('category', finalCategory);
      } else {
        submitData.append('contactIds', JSON.stringify(finalContactIds));
      }
      
      if (formData.media) {
        submitData.append('media', formData.media);
      } else if (formData.mediaUrl) {
        submitData.append('mediaUrl', formData.mediaUrl);
      }

      const res = await api.post('/campaigns/trigger', submitData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      toast.success(res.data.msg);
      setFormData({ name: '', messageTemplate: '', category: '', contactIds: [], media: null, mediaUrl: '' });
      setSelectedMetaTemplate(null);
      setParameterMappings([]);
      setIsTemplateCampaign(false);
      setAudienceFile(null);
      fetchInitialData();
    } catch (err) {
      toast.error(err.response?.data?.msg || 'Failed to start campaign');
      setUploadingAudience(false);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-6xl mx-auto space-y-10">
      <div className="flex justify-between items-end">
        <div>
          <h1 className="text-4xl font-black text-slate-900 tracking-tight">Campaigns</h1>
          <p className="text-slate-500 font-medium mt-2">Automate your outreach with personalized WhatsApp campaigns.</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-10">
        {/* Campaign Builder */}
        <div className="glass-card p-8">
          <div className="flex items-center space-x-3 mb-8">
            <div className="w-10 h-10 rounded-2xl bg-emerald-50 flex items-center justify-center text-emerald-600">
              <Sparkles size={24} />
            </div>
            <h2 className="text-xl font-black text-slate-800 tracking-tight">Campaign Builder</h2>
          </div>

          <form onSubmit={handleSubmit} className="space-y-6">
            <div className="space-y-2">
              <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest px-1">Campaign Name</label>
              <input
                type="text"
                required
                className="input-field"
                placeholder="e.g. Q4 Growth Program"
                value={formData.name}
                onChange={e => setFormData({ ...formData, name: e.target.value })}
              />
            </div>

            {/* Campaign Type Selector */}
            <div className="space-y-2">
              <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest px-1">Campaign Type</label>
              <div className="flex bg-slate-100 p-1 rounded-xl">
                <button 
                  type="button" 
                  onClick={() => {
                    setIsTemplateCampaign(false);
                    setSelectedMetaTemplate(null);
                    setParameterMappings([]);
                    setFormData({ ...formData, messageTemplate: '' });
                  }}
                  className={`flex-1 py-2 text-xs font-bold rounded-lg transition-all ${!isTemplateCampaign ? 'bg-white text-emerald-600 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}
                >
                  Custom Text Message
                </button>
                <button 
                  type="button" 
                  onClick={() => setIsTemplateCampaign(true)}
                  className={`flex-1 py-2 text-xs font-bold rounded-lg transition-all ${isTemplateCampaign ? 'bg-white text-emerald-600 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}
                >
                  Meta Approved Template
                </button>
              </div>
            </div>

            <div className="space-y-3">
              <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest px-1">Target Audience</label>
              
              <div className="flex bg-slate-100 p-1 rounded-xl">
                <button 
                  type="button" 
                  onClick={() => setAudienceType('category')}
                  className={`flex-1 py-2 text-xs font-bold rounded-lg transition-all ${audienceType === 'category' ? 'bg-white text-emerald-600 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}
                >
                  By Category
                </button>
                <button 
                  type="button" 
                  onClick={() => setAudienceType('individuals')}
                  className={`flex-1 py-2 text-xs font-bold rounded-lg transition-all ${audienceType === 'individuals' ? 'bg-white text-emerald-600 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}
                >
                  Individuals
                </button>
                <button 
                  type="button" 
                  onClick={() => setAudienceType('file')}
                  className={`flex-1 py-2 text-xs font-bold rounded-lg transition-all ${audienceType === 'file' ? 'bg-white text-emerald-600 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}
                >
                  Upload File
                </button>
              </div>

              {audienceType === 'category' && (
                <select
                  required
                  className="input-field appearance-none"
                  value={formData.category}
                  onChange={e => setFormData({ ...formData, category: e.target.value, contactIds: [] })}
                >
                  <option value="">-- Choose a Category --</option>
                  {uniqueCategories.map(cat => (
                    <option key={cat} value={cat}>{cat} ({contacts.filter(c => (c.category || 'General') === cat).length} users)</option>
                  ))}
                </select>
              )}

              {audienceType === 'individuals' && (
                <div className="border border-slate-200 rounded-xl max-h-48 overflow-y-auto bg-slate-50/50 p-2 space-y-1">
                  {contacts.length === 0 ? (
                    <p className="text-xs text-slate-400 text-center py-4">No contacts available</p>
                  ) : (
                    contacts.map(contact => (
                      <label key={contact._id} className="flex items-center space-x-3 p-2 hover:bg-white rounded-lg cursor-pointer transition-colors border border-transparent hover:border-slate-100">
                        <input
                          type="checkbox"
                          className="rounded border-slate-300 text-emerald-500 focus:ring-emerald-500"
                          checked={formData.contactIds.includes(contact._id)}
                          onChange={(e) => {
                            const newIds = e.target.checked 
                              ? [...formData.contactIds, contact._id]
                              : formData.contactIds.filter(id => id !== contact._id);
                            setFormData({ ...formData, contactIds: newIds, category: '' });
                          }}
                        />
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-bold text-slate-700 truncate">{contact.name}</p>
                          <p className="text-[10px] text-slate-500">{contact.phone} • {contact.category || 'General'}</p>
                        </div>
                      </label>
                    ))
                  )}
                </div>
              )}

              {audienceType === 'file' && (
                <div className="relative group border-2 border-dashed border-slate-200 rounded-xl p-6 text-center hover:border-emerald-500 hover:bg-emerald-50/30 transition-all duration-300 cursor-pointer overflow-hidden">
                  <input 
                    type="file" 
                    accept=".csv, application/vnd.openxmlformats-officedocument.spreadsheetml.sheet, application/vnd.ms-excel"
                    onChange={(e) => setAudienceFile(e.target.files[0])}
                    className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10"
                  />
                  <div className="relative z-0 flex flex-col items-center">
                    <div className="w-10 h-10 bg-slate-50 rounded-xl flex items-center justify-center text-slate-400 group-hover:bg-emerald-100 group-hover:text-emerald-600 transition-all duration-300 mb-2">
                      <UploadCloud size={20} />
                    </div>
                    <p className="text-xs font-bold text-slate-700 group-hover:text-emerald-700 transition-colors">
                      {audienceFile ? audienceFile.name : 'Upload Audience File (CSV/Excel)'}
                    </p>
                  </div>
                </div>
              )}
            </div>

            {/* Campaign Text vs Template Form Render */}
            {!isTemplateCampaign ? (
              <div className="space-y-2">
                <div className="flex justify-between items-center px-1">
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Message Template</label>
                  <div className="flex items-center space-x-1 text-[9px] font-bold text-emerald-600 uppercase tracking-widest">
                    <AlertCircle size={10} />
                    <span>Dynamic Tags Supported</span>
                  </div>
                </div>
                <textarea
                  required
                  rows="5"
                  className="input-field resize-none"
                  placeholder="Hi {{name}}, exclusive update for you..."
                  value={formData.messageTemplate}
                  onChange={e => setFormData({ ...formData, messageTemplate: e.target.value })}
                />
                <p className="text-[9px] text-slate-400 font-medium px-1">
                  Use <code className="bg-slate-100 px-1.5 py-0.5 rounded font-black text-emerald-600">{"{{name}}"}</code> to inject recipient names.
                </p>
              </div>
            ) : (
              <div className="space-y-4">
                <div className="space-y-2">
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest px-1">Select Meta Template</label>
                  {metaTemplates.length === 0 ? (
                    <div className="p-4 bg-slate-50 border border-slate-200 rounded-2xl text-center">
                      <AlertCircle className="mx-auto mb-2 text-slate-400 animate-pulse" size={20} />
                      <p className="text-xs text-slate-500 font-medium">No templates available. Please configure your Meta credentials or wait for approval.</p>
                    </div>
                  ) : (
                    <select
                      required
                      className="input-field appearance-none"
                      value={selectedMetaTemplate ? selectedMetaTemplate.name : ''}
                      onChange={(e) => {
                        const selectedName = e.target.value;
                        const template = metaTemplates.find(t => t.name === selectedName);
                        setSelectedMetaTemplate(template);
                        if (template) {
                          const bodyComponent = template.components.find(c => c.type === 'BODY');
                          const bodyText = bodyComponent ? bodyComponent.text : '';
                          const matches = bodyText.match(/\{\{\d+\}\}/g) || [];
                          const placeholdersCount = matches.length;
                          const initialMappings = Array(placeholdersCount).fill('name');
                          setParameterMappings(initialMappings);
                        } else {
                          setSelectedMetaTemplate(null);
                          setParameterMappings([]);
                        }
                      }}
                    >
                      <option value="">-- Choose a Meta Approved Template --</option>
                      {metaTemplates.map(t => (
                        <option key={t.name} value={t.name}>{t.name} ({t.language})</option>
                      ))}
                    </select>
                  )}
                </div>

                {selectedMetaTemplate && (
                  <div className="space-y-4 p-5 bg-slate-50 border border-slate-200/50 rounded-3xl animate-in fade-in slide-in-from-top-2 duration-300">
                    <div className="flex items-center justify-between mb-2">
                      <h4 className="text-xs font-black text-slate-700 uppercase tracking-wider">Template Variable Mappings</h4>
                      <span className="text-[9px] font-black bg-emerald-100 text-emerald-800 px-2.5 py-1 rounded-lg uppercase tracking-wider">
                        {selectedMetaTemplate.category}
                      </span>
                    </div>
                    
                    <div className="bg-white p-4 border border-slate-100 rounded-2xl mb-4 shadow-sm">
                      <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-2">Message Body Preview</p>
                      <p className="text-xs text-slate-600 font-medium bg-slate-50/50 p-3 rounded-xl border border-slate-100/60 leading-relaxed italic">
                        "{selectedMetaTemplate.components.find(c => c.type === 'BODY')?.text}"
                      </p>
                    </div>

                    {parameterMappings.map((mapping, idx) => {
                      const allCustomKeys = Array.from(new Set(
                        contacts.flatMap(c => c.customAttributes ? Object.keys(c.customAttributes) : [])
                      ));

                      return (
                        <div key={idx} className="grid grid-cols-12 gap-3 items-center">
                          <div className="col-span-4">
                            <span className="text-xs font-bold text-slate-500">Placeholder {"{{" + (idx + 1) + "}}"}</span>
                          </div>
                          <div className="col-span-8">
                            <select
                              className="input-field text-xs py-2 h-auto"
                              value={mapping}
                              onChange={(e) => {
                                const newMappings = [...parameterMappings];
                                newMappings[idx] = e.target.value;
                                setParameterMappings(newMappings);
                              }}
                            >
                              <optgroup label="Contact Base Fields">
                                <option value="name">Contact Name</option>
                                <option value="phone">Contact Phone Number</option>
                                <option value="category">Contact Category</option>
                              </optgroup>
                              {allCustomKeys.length > 0 && (
                                <optgroup label="Custom Columns (Excel/CSV)">
                                  {allCustomKeys.map(key => (
                                    <option key={key} value={`customAttributes.${key}`}>{key}</option>
                                  ))}
                                </optgroup>
                              )}
                            </select>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}

            <div className="space-y-4">
              <div className="space-y-2">
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest px-1">Media Attachment</label>
                
                {/* Image URL Input */}
                <input
                  type="text"
                  className="input-field mb-2"
                  placeholder="Paste public Image URL here (e.g. https://...)"
                  value={formData.mediaUrl}
                  onChange={e => setFormData({...formData, mediaUrl: e.target.value, media: null})}
                />

                <div className="text-center py-1">
                  <span className="text-[10px] font-black text-slate-300 uppercase tracking-widest">OR</span>
                </div>

                {/* File Upload */}
                <div className="relative group">
                  <input
                    type="file"
                    accept="image/*"
                    className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10"
                    onChange={e => setFormData({ ...formData, media: e.target.files[0], mediaUrl: '' })}
                  />
                  <div className="flex items-center space-x-4 p-4 bg-slate-50 border border-slate-100 rounded-2xl group-hover:border-emerald-500 transition-colors duration-300">
                    <div className="w-10 h-10 rounded-xl bg-white border border-slate-100 flex items-center justify-center text-slate-400 group-hover:text-emerald-500 transition-colors">
                      <ImageIcon size={20} />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-xs font-bold text-slate-700 truncate">
                        {formData.media ? formData.media.name : 'Upload Marketing Visual'}
                      </p>
                      <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest">PNG, JPG or JPEG</p>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className={`btn-primary w-full flex justify-center items-center space-x-2 ${loading ? 'opacity-50 grayscale cursor-not-allowed shadow-none' : ''}`}
            >
              <Send size={18} />
              <span>{uploadingAudience ? 'Parsing Audience File...' : loading ? 'Initiating Pipeline...' : 'Launch Campaign'}</span>
            </button>
          </form>
        </div>

        {/* Campaign History */}
        <div className="glass-card flex flex-col overflow-hidden h-[720px]">
          <div className="p-8 border-b border-slate-100 flex justify-between items-center bg-slate-50/30">
            <div className="flex items-center space-x-3">
              <div className="w-10 h-10 rounded-2xl bg-blue-50 flex items-center justify-center text-blue-600">
                <FileText size={24} />
              </div>
              <h2 className="text-xl font-black text-slate-800 tracking-tight">Transmission Logs</h2>
            </div>
            <button
              onClick={handleRefresh}
              className={`w-10 h-10 rounded-xl flex items-center justify-center text-slate-400 hover:text-slate-600 transition-all ${refreshing ? 'animate-spin' : ''}`}
            >
              <RefreshCw size={20} />
            </button>
          </div>

          <div className="flex-1 overflow-y-auto p-8 space-y-6">
            {campaigns.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center space-y-4">
                <div className="w-20 h-20 bg-slate-50 rounded-full flex items-center justify-center text-slate-300">
                  <Send size={40} />
                </div>
                <p className="text-slate-400 font-bold uppercase tracking-widest text-xs">No logs recorded</p>
              </div>
            ) : (
              campaigns.map(camp => (
                <div key={camp._id} className="group border border-slate-100 rounded-3xl p-6 hover:bg-slate-50/50 hover:border-emerald-100 transition-all duration-300">
                  <div className="flex justify-between items-start mb-6">
                    <div>
                      <h3 className="font-black text-slate-800 flex items-center gap-2 group-hover:text-emerald-600 transition-colors">
                        {camp.name}
                        {camp.mediaUrl && <ImageIcon size={14} className="text-slate-300" />}
                      </h3>
                      <p className="text-[10px] text-slate-400 font-bold uppercase mt-1">
                        Triggered on {new Date(camp.createdAt).toLocaleDateString()}
                      </p>
                    </div>
                    <span className={`px-3 py-1 rounded-lg text-[10px] font-black uppercase tracking-widest ${camp.status === 'completed' ? 'bg-emerald-100 text-emerald-700' :
                      camp.status === 'running' ? 'bg-blue-100 text-blue-700 animate-pulse' :
                        'bg-slate-100 text-slate-600'
                      }`}>
                      {camp.status}
                    </span>
                  </div>

                  <div className="grid grid-cols-3 gap-6">
                    <div className="p-4 bg-white rounded-2xl border border-slate-100 shadow-sm">
                      <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-1">Audience</p>
                      <p className="text-lg font-black text-slate-800 leading-none">{camp.totalContacts}</p>
                    </div>
                    <div className="p-4 bg-white rounded-2xl border border-slate-100 shadow-sm">
                      <p className="text-[9px] font-black text-emerald-500 uppercase tracking-widest mb-1 flex items-center">
                        <CheckCircle2 size={10} className="mr-1" /> Delivered
                      </p>
                      <p className="text-lg font-black text-slate-800 leading-none">{camp.sentCount}</p>
                    </div>
                    <div className="p-4 bg-white rounded-2xl border border-slate-100 shadow-sm">
                      <p className="text-[9px] font-black text-rose-500 uppercase tracking-widest mb-1 flex items-center">
                        <XCircle size={10} className="mr-1" /> Dropped
                      </p>
                      <p className="text-lg font-black text-slate-800 leading-none">{camp.failedCount}</p>
                    </div>
                  </div>

                  <button 
                    onClick={() => handleViewDetails(camp)}
                    className="mt-6 w-full py-3 bg-slate-50 hover:bg-emerald-50 text-slate-500 hover:text-emerald-600 rounded-2xl text-[10px] font-black uppercase tracking-widest flex items-center justify-center gap-2 transition-all duration-300 border border-slate-100 hover:border-emerald-200"
                  >
                    <Eye size={14} />
                    View Detailed History
                  </button>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {/* Detailed View Modal */}
      {selectedCampaign && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm" onClick={() => setSelectedCampaign(null)}></div>
          <div className="relative w-full max-w-4xl bg-white rounded-[40px] shadow-2xl overflow-hidden flex flex-col max-h-[90vh] animate-in fade-in zoom-in duration-300">
            <div className="p-8 border-b border-slate-100 flex justify-between items-center bg-slate-50/50">
              <div className="flex items-center space-x-4">
                <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-emerald-500 to-teal-600 flex items-center justify-center text-white shadow-lg shadow-emerald-200">
                  <FileText size={24} />
                </div>
                <div>
                  <h2 className="text-2xl font-black text-slate-800 tracking-tight">{selectedCampaign.name}</h2>
                  <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Detailed Transmission Logs</p>
                </div>
              </div>
              <button 
                onClick={() => setSelectedCampaign(null)}
                className="w-12 h-12 rounded-2xl flex items-center justify-center text-slate-400 hover:bg-slate-100 hover:text-slate-600 transition-all"
              >
                <X size={24} />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-8">
              {loadingMessages ? (
                <div className="h-64 flex flex-col items-center justify-center space-y-4">
                  <RefreshCw size={40} className="text-emerald-500 animate-spin" />
                  <p className="text-slate-400 font-bold uppercase tracking-widest text-xs">Analyzing Logs...</p>
                </div>
              ) : campaignMessages.length === 0 ? (
                <div className="h-64 flex flex-col items-center justify-center space-y-4">
                  <div className="w-20 h-20 bg-slate-50 rounded-full flex items-center justify-center text-slate-200">
                    <Clock size={40} />
                  </div>
                  <p className="text-slate-400 font-bold uppercase tracking-widest text-xs">Waiting for transmission to start...</p>
                </div>
              ) : (
                <div className="space-y-4">
                  <div className="grid grid-cols-12 gap-4 px-6 text-[10px] font-black text-slate-400 uppercase tracking-widest mb-4">
                    <div className="col-span-4">Recipient</div>
                    <div className="col-span-5">Message Snippet</div>
                    <div className="col-span-2">Status</div>
                    <div className="col-span-1 text-right">Time</div>
                  </div>
                  {campaignMessages.map((msg, idx) => (
                    <div key={idx} className="grid grid-cols-12 gap-4 items-center p-6 bg-slate-50/50 border border-slate-100 rounded-3xl hover:border-emerald-200 transition-all group">
                      <div className="col-span-4 flex items-center space-x-3">
                        <div className="w-10 h-10 rounded-full bg-white border border-slate-100 flex items-center justify-center text-slate-400 font-bold text-xs">
                          {msg.contactId?.name?.charAt(0)}
                        </div>
                        <div className="min-w-0">
                          <p className="font-bold text-slate-800 truncate">{msg.contactId?.name || 'Unknown'}</p>
                          <p className="text-[10px] text-slate-400 font-medium">{msg.contactId?.phone}</p>
                        </div>
                      </div>
                      <div className="col-span-5">
                        <p className="text-xs text-slate-600 line-clamp-2 italic">"{msg.message}"</p>
                      </div>
                      <div className="col-span-2">
                        <span className={`px-3 py-1 rounded-lg text-[10px] font-black uppercase tracking-widest flex items-center justify-center w-fit gap-1.5 ${
                          msg.status === 'read' ? 'bg-blue-100 text-blue-700 border border-blue-200' :
                          msg.status === 'delivered' ? 'bg-teal-100 text-teal-700 border border-teal-200' :
                          msg.status === 'sent' ? 'bg-emerald-100 text-emerald-700 border border-emerald-200' : 
                          msg.status === 'failed' ? 'bg-rose-100 text-rose-700 border border-rose-200' : 
                          'bg-slate-100 text-slate-600 border border-slate-200'
                        }`}>
                          {msg.status === 'read' ? <CheckCheck size={12} className="text-blue-500" /> :
                           msg.status === 'delivered' ? <CheckCheck size={12} className="text-teal-500" /> :
                           msg.status === 'sent' ? <Check size={12} className="text-emerald-500" /> : 
                           <XCircle size={10} />}
                          {msg.status}
                        </span>
                        {msg.error && <p className="text-[9px] text-rose-500 font-bold mt-1.5 line-clamp-1">{msg.error}</p>}
                      </div>
                      <div className="col-span-1 text-right">
                        <p className="text-[10px] font-bold text-slate-400">
                          {new Date(msg.sentAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Campaigns;
