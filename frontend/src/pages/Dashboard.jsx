import React, { useState, useEffect } from 'react';
import api from '../api/api';
import { Activity, Users, CheckCircle, XCircle, TrendingUp, Calendar } from 'lucide-react';

const StatCard = ({ title, value, icon, gradient, textColor }) => (
  <div className="stat-card-gradient group">
    <div className="flex items-start justify-between">
      <div>
        <p className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-1">{title}</p>
        <h3 className="text-3xl font-black text-slate-800 tracking-tight">{value}</h3>
      </div>
      <div className={`w-12 h-12 rounded-2xl flex items-center justify-center shadow-lg transition-transform duration-300 group-hover:scale-110 ${gradient}`}>
        {React.cloneElement(icon, { className: "text-white", size: 24 })}
      </div>
    </div>
    <div className="mt-4 flex items-center text-[10px] font-bold text-emerald-500 uppercase tracking-tighter">
      <TrendingUp size={12} className="mr-1" />
      <span>+12% from last month</span>
    </div>
  </div>
);

const Dashboard = () => {
  const [stats, setStats] = useState({
    totalCampaigns: 0,
    totalContacts: 0,
    messagesSent: 0,
    messagesFailed: 0,
  });

  const [recentCampaigns, setRecentCampaigns] = useState([]);

  useEffect(() => {
    const fetchDashboardData = async () => {
      try {
        const [campaignsRes, contactsRes] = await Promise.all([
          api.get('/campaigns/logs'),
          api.get('/contacts')
        ]);

        const campaigns = campaignsRes.data;
        const contacts = contactsRes.data;

        let sent = 0;
        let failed = 0;
        campaigns.forEach(c => {
          sent += c.sentCount;
          failed += c.failedCount;
        });

        setStats({
          totalCampaigns: campaigns.length,
          totalContacts: contacts.length,
          messagesSent: sent,
          messagesFailed: failed,
        });

        setRecentCampaigns(campaigns.slice(0, 5));
      } catch (err) {
        console.error('Error fetching dashboard data', err);
      }
    };

    fetchDashboardData();
  }, []);

  return (
    <div className="max-w-6xl mx-auto space-y-10">
      <div className="flex justify-between items-end">
        <div>
          <h1 className="text-4xl font-black text-slate-900 tracking-tight">Dashboard</h1>
          <p className="text-slate-500 font-medium mt-2">Welcome back! Here's what's happening today.</p>
        </div>
        <div className="bg-white px-4 py-2 rounded-2xl border border-slate-100 shadow-sm flex items-center space-x-2 text-slate-600 font-bold text-xs uppercase tracking-widest">
          <Calendar size={16} className="text-emerald-500" />
          <span>{new Date().toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })}</span>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <StatCard 
          title="Campaigns" 
          value={stats.totalCampaigns} 
          icon={<Activity />} 
          gradient="bg-gradient-to-br from-blue-500 to-indigo-600"
        />
        <StatCard 
          title="Contacts" 
          value={stats.totalContacts} 
          icon={<Users />} 
          gradient="bg-gradient-to-br from-emerald-500 to-teal-600"
        />
        <StatCard 
          title="Sent" 
          value={stats.messagesSent} 
          icon={<CheckCircle />} 
          gradient="bg-gradient-to-br from-amber-400 to-orange-500"
        />
        <StatCard 
          title="Failed" 
          value={stats.messagesFailed} 
          icon={<XCircle />} 
          gradient="bg-gradient-to-br from-rose-500 to-pink-600"
        />
      </div>

      <div className="glass-card overflow-hidden">
        <div className="px-8 py-6 border-b border-slate-100 flex justify-between items-center">
          <h2 className="text-xl font-black text-slate-800 tracking-tight">Recent Activity</h2>
          <button className="text-xs font-bold text-emerald-600 uppercase tracking-widest hover:text-emerald-700 transition-colors">
            View All Campaigns
          </button>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead>
              <tr className="bg-slate-50/50">
                <th className="px-8 py-4 text-[10px] font-black text-slate-400 uppercase tracking-widest">Campaign</th>
                <th className="px-8 py-4 text-[10px] font-black text-slate-400 uppercase tracking-widest">Status</th>
                <th className="px-8 py-4 text-[10px] font-black text-slate-400 uppercase tracking-widest text-center">Audience</th>
                <th className="px-8 py-4 text-[10px] font-black text-slate-400 uppercase tracking-widest text-right">Performance</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-50">
              {recentCampaigns.length === 0 ? (
                <tr>
                  <td colSpan="4" className="px-8 py-20 text-center">
                    <div className="flex flex-col items-center justify-center space-y-3">
                      <div className="w-16 h-16 bg-slate-50 rounded-full flex items-center justify-center text-slate-300">
                        <Activity size={32} />
                      </div>
                      <p className="text-slate-400 font-bold uppercase tracking-widest text-xs">No activity yet</p>
                    </div>
                  </td>
                </tr>
              ) : (
                recentCampaigns.map(camp => (
                  <tr key={camp._id} className="hover:bg-slate-50/50 transition-colors group">
                    <td className="px-8 py-5">
                      <p className="font-bold text-slate-800 group-hover:text-emerald-600 transition-colors">{camp.name}</p>
                      <p className="text-[10px] text-slate-400 font-bold uppercase mt-0.5">
                        {new Date(camp.createdAt).toLocaleDateString()}
                      </p>
                    </td>
                    <td className="px-8 py-5">
                      <span className={`px-3 py-1 rounded-lg text-[10px] font-black uppercase tracking-widest ${
                        camp.status === 'completed' ? 'bg-emerald-100 text-emerald-700' :
                        camp.status === 'running' ? 'bg-blue-100 text-blue-700 animate-pulse' :
                        'bg-slate-100 text-slate-600'
                      }`}>
                        {camp.status}
                      </span>
                    </td>
                    <td className="px-8 py-5 text-center font-bold text-slate-600">{camp.totalContacts}</td>
                    <td className="px-8 py-5 text-right">
                      <div className="flex items-center justify-end space-x-4">
                        <div>
                          <p className="text-[10px] font-black text-emerald-500 uppercase tracking-tighter">Sent</p>
                          <p className="text-sm font-black text-slate-800">{camp.sentCount}</p>
                        </div>
                        <div className="w-px h-6 bg-slate-100"></div>
                        <div>
                          <p className="text-[10px] font-black text-rose-500 uppercase tracking-tighter">Fail</p>
                          <p className="text-sm font-black text-slate-800">{camp.failedCount}</p>
                        </div>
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
  );
};

export default Dashboard;
