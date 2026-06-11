import React from 'react';
import { 
  Users, 
  CalendarCheck, 
  Wallet, 
  ArrowUpRight,
  UserCheck,
  CircleDollarSign
} from 'lucide-react';

const Dashboard = () => {
  // Stats overview based on your Coaching Management system
  const stats = [
    { title: 'Total Students', value: '124', icon: <Users />, color: 'bg-blue-500' },
    { title: 'Active Teachers', value: '12', icon: <UserCheck />, color: 'bg-purple-500' },
    { title: 'Today\'s Classes', value: '8', icon: <CalendarCheck />, color: 'bg-emerald-500' },
    { title: 'Pending Payments', value: '$1,200', icon: <Wallet />, color: 'bg-amber-500' },
  ];

  // Placeholder for your 14-day routine cycle
  const todayRoutine = [
    { time: '09:00 AM', subject: 'Mathematics', teacher: 'John Doe', room: '101' },
    { time: '10:30 AM', subject: 'English', teacher: 'Jane Smith', room: '102' },
    { time: '12:00 PM', subject: 'Physics', teacher: 'Robert Wilson', room: '101' },
  ];

  // Recent payment activities for reporting
  const recentPayments = [
    { id: '1', student: 'Alice Brown', amount: '$50', status: 'Paid', date: '2026-04-30' },
    { id: '2', student: 'Charlie Davis', amount: '$45', status: 'Pending', date: '2026-04-29' },
    { id: '3', student: 'Eve Wilson', amount: '$60', status: 'Paid', date: '2026-04-28' },
  ];

  return (
    <div className="space-y-8 max-w-[1600px] mx-auto">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-white">Dashboard Overview</h1>
        <p className="text-slate-400">Monitoring routine and payment status for today.</p>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {stats.map((stat, index) => (
          <div key={index} className="bg-[#1e293b] p-6 rounded-2xl border border-slate-700 shadow-sm">
            <div className="flex items-center justify-between mb-4">
              <div className={`${stat.color} p-3 rounded-xl text-white`}>
                {stat.icon}
              </div>
              <ArrowUpRight size={18} className="text-slate-500" />
            </div>
            <h3 className="text-slate-400 text-sm font-medium">{stat.title}</h3>
            <p className="text-2xl font-bold text-white mt-1">{stat.value}</p>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        
        {/* Today's Routine Table */}
        <div className="bg-[#1e293b] rounded-2xl border border-slate-700 overflow-hidden">
          <div className="p-6 border-b border-slate-700 flex justify-between items-center">
            <h2 className="text-lg font-bold text-white">Today's Schedule</h2>
            <span className="text-indigo-400 text-xs font-bold uppercase tracking-wider">Live View</span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead className="bg-slate-800/50">
                <tr>
                  <th className="p-4 text-slate-400 text-xs uppercase font-bold">Time</th>
                  <th className="p-4 text-slate-400 text-xs uppercase font-bold">Subject</th>
                  <th className="p-4 text-slate-400 text-xs uppercase font-bold">Teacher</th>
                  <th className="p-4 text-slate-400 text-xs uppercase font-bold">Room</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-700/50">
                {todayRoutine.map((item, idx) => (
                  <tr key={idx} className="hover:bg-slate-800/30 transition-colors">
                    <td className="p-4 text-white text-sm font-medium">{item.time}</td>
                    <td className="p-4 text-slate-300 text-sm">{item.subject}</td>
                    <td className="p-4 text-slate-300 text-sm">{item.teacher}</td>
                    <td className="p-4 text-slate-300 text-sm">{item.room}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Payment History List */}
        <div className="bg-[#1e293b] rounded-2xl border border-slate-700 flex flex-col">
          <div className="p-6 border-b border-slate-700 flex justify-between items-center">
            <h2 className="text-lg font-bold text-white">Recent Payments</h2>
            <CircleDollarSign className="text-indigo-400" size={20} />
          </div>
          <div className="p-6 space-y-4">
            {recentPayments.map((payment) => (
              <div key={payment.id} className="flex items-center justify-between p-4 bg-slate-800/40 rounded-xl border border-slate-700/50">
                <div className="flex items-center gap-4">
                  <div className="w-10 h-10 rounded-full bg-slate-700 flex items-center justify-center text-white font-bold">
                    {payment.student[0]}
                  </div>
                  <div>
                    <h4 className="text-white text-sm font-bold">{payment.student}</h4>
                    <p className="text-slate-500 text-xs">{payment.date}</p>
                  </div>
                </div>
                <div className="text-right">
                  <p className="text-white text-sm font-bold">{payment.amount}</p>
                  <span className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded-full ${
                    payment.status === 'Paid' ? 'bg-emerald-500/10 text-emerald-500' : 'bg-amber-500/10 text-amber-500'
                  }`}>
                    {payment.status}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>

      </div>
    </div>
  );
};

export default Dashboard;