import React, { useState, useEffect } from 'react';
import { 
  Settings, Save, Clock, Palette, CheckCircle, 
  AlertCircle, Loader2, LayoutGrid, RefreshCw 
} from 'lucide-react';
import axios from 'axios';

const SettingsPage = () => {
  const [loading, setLoading] = useState(false);
  const [fetching, setFetching] = useState(true);
  const [message, setMessage] = useState({ type: '', text: '' });

  // ৩টি শিফটের জন্য স্টেট
  const [shiftTiming, setShiftTiming] = useState({
    firstShift: {
      period1: { start: "08:00", end: "08:45" },
      period2: { start: "08:45", end: "09:30" }
    },
    secondShift: {
      period1: { start: "03:00", end: "03:45" },
      period2: { start: "03:45", end: "04:30" }
    },
    thirdShift: {
      period1: { start: "05:30", end: "06:15" },
      period2: { start: "06:15", end: "07:00" }
    }
  });

  // UI কালারের জন্য স্টেট
  const [uiConfig, setUiConfig] = useState({
    electronColor: "#E0FFFF",
    alphaColor: "#F0F8FF",
    offDayColor: "#FF0000"
  });

  // ডাটাবেজ থেকে বর্তমান সেটিংস লোড করা
  useEffect(() => {
    fetchSettings();
  }, []);

  const fetchSettings = async () => {
    setFetching(true);
    try {
      const shiftRes = await axios.get('http://localhost:5000/api/settings/shift_timing');
      const uiRes = await axios.get('http://localhost:5000/api/settings/ui_config');

      if (shiftRes.data.settings) setShiftTiming(shiftRes.data.settings.shiftTiming);
      if (uiRes.data.settings) setUiConfig(uiRes.data.settings.uiConfig);
    } catch (err) {
      console.error("Fetch error:", err);
    } finally {
      setFetching(false);
    }
  };

  // শিফট টাইম আপডেট হ্যান্ডলার
  const handleShiftChange = (shift, period, field, value) => {
    setShiftTiming(prev => ({
      ...prev,
      [shift]: {
        ...prev[shift],
        [period]: { ...prev[shift][period], [field]: value }
      }
    }));
  };

  // ডাটা সেভ করা
  const saveAllSettings = async () => {
    setLoading(true);
    setMessage({ type: '', text: '' });
    try {
      // ১. শিফট টাইম সেভ
      await axios.post('http://localhost:5000/api/settings/update-shifts', shiftTiming);
      
      // ২. UI কালার সেভ
      await axios.post('http://localhost:5000/api/settings/update-ui', uiConfig);

      setMessage({ type: 'success', text: 'Settings updated successfully!' });
    } catch (err) {
      setMessage({ type: 'error', text: 'Failed to update settings.' });
    } finally {
      setLoading(false);
    }
  };

  if (fetching) return (
    <div className="flex flex-col items-center justify-center min-h-[400px] text-slate-400">
      <RefreshCw className="animate-spin mb-2" />
      <p>Loading System Configuration...</p>
    </div>
  );

  return (
    <div className="max-w-6xl mx-auto p-6 text-white">
      <div className="flex flex-col md:flex-row md:items-center justify-between mb-8 gap-4">
        <div>
          <h1 className="text-3xl font-bold flex items-center gap-3">
            <Settings className="text-indigo-500" /> System Settings
          </h1>
          <p className="text-slate-400">Manage global shifts, timings, and UI themes</p>
        </div>
        <button 
          onClick={saveAllSettings}
          disabled={loading}
          className="bg-indigo-600 hover:bg-indigo-500 px-8 py-3 rounded-2xl font-bold flex items-center gap-2 shadow-lg shadow-indigo-500/20 transition-all active:scale-95 disabled:opacity-50"
        >
          {loading ? <Loader2 className="animate-spin" /> : <Save size={18} />}
          Save Changes
        </button>
      </div>

      {message.text && (
        <div className={`mb-6 p-4 rounded-2xl border flex items-center gap-3 animate-in fade-in zoom-in ${
          message.type === 'success' ? 'bg-emerald-500/10 border-emerald-500/50 text-emerald-500' : 'bg-red-500/10 border-red-500/50 text-red-500'
        }`}>
          {message.type === 'success' ? <CheckCircle size={20} /> : <AlertCircle size={20} />}
          {message.text}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        
        {/* শিফট ম্যানেজমেন্ট কার্ডস */}
        <div className="lg:col-span-2 space-y-6">
          <h3 className="text-xl font-semibold flex items-center gap-2 mb-2">
            <Clock className="text-indigo-400" /> Shift & Period Timings
          </h3>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {Object.keys(shiftTiming).map((shiftKey) => (
              <div key={shiftKey} className="bg-[#1e293b] p-6 rounded-3xl border border-slate-700 hover:border-indigo-500/50 transition-colors">
                <h4 className="text-lg font-bold capitalize mb-4 text-indigo-300 border-b border-slate-700 pb-2">
                  {shiftKey.replace('Shift', ' Shift')}
                </h4>
                
                {['period1', 'period2'].map((pKey) => (
                  <div key={pKey} className="mb-4 last:mb-0">
                    <p className="text-xs font-semibold text-slate-500 uppercase mb-2">{pKey.replace('period', 'Period ')}</p>
                    <div className="flex items-center gap-2">
                      <div className="flex-1">
                        <label className="text-[10px] text-slate-400">Start</label>
                        <input 
                          type="time" 
                          value={shiftTiming[shiftKey][pKey].start}
                          onChange={(e) => handleShiftChange(shiftKey, pKey, 'start', e.target.value)}
                          className="w-full bg-[#0f172a] border border-slate-700 p-2 rounded-xl focus:ring-1 focus:ring-indigo-500 outline-none text-sm"
                        />
                      </div>
                      <div className="flex-1">
                        <label className="text-[10px] text-slate-400">End</label>
                        <input 
                          type="time" 
                          value={shiftTiming[shiftKey][pKey].end}
                          onChange={(e) => handleShiftChange(shiftKey, pKey, 'end', e.target.value)}
                          className="w-full bg-[#0f172a] border border-slate-700 p-2 rounded-xl focus:ring-1 focus:ring-indigo-500 outline-none text-sm"
                        />
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            ))}
          </div>
        </div>

        {/* UI কনফিগ কার্ড */}
        <div className="space-y-6">
          <h3 className="text-xl font-semibold flex items-center gap-2 mb-2">
            <Palette className="text-emerald-400" /> UI Customization
          </h3>
          <div className="bg-[#1e293b] p-6 rounded-3xl border border-slate-700 space-y-6">
            <div>
              <label className="text-sm text-slate-400 block mb-2">Electron Batch Color</label>
              <div className="flex gap-3">
                <input 
                  type="color" 
                  value={uiConfig.electronColor}
                  onChange={(e) => setUiConfig({...uiConfig, electronColor: e.target.value})}
                  className="h-10 w-10 rounded-lg bg-transparent border-none cursor-pointer"
                />
                <input 
                  type="text" 
                  value={uiConfig.electronColor}
                  onChange={(e) => setUiConfig({...uiConfig, electronColor: e.target.value})}
                  className="flex-1 bg-[#0f172a] border border-slate-700 p-2 rounded-xl text-xs uppercase"
                />
              </div>
            </div>

            <div>
              <label className="text-sm text-slate-400 block mb-2">Alpha Batch Color</label>
              <div className="flex gap-3">
                <input 
                  type="color" 
                  value={uiConfig.alphaColor}
                  onChange={(e) => setUiConfig({...uiConfig, alphaColor: e.target.value})}
                  className="h-10 w-10 rounded-lg bg-transparent border-none cursor-pointer"
                />
                <input 
                  type="text" 
                  value={uiConfig.alphaColor}
                  onChange={(e) => setUiConfig({...uiConfig, alphaColor: e.target.value})}
                  className="flex-1 bg-[#0f172a] border border-slate-700 p-2 rounded-xl text-xs uppercase"
                />
              </div>
            </div>

            <div>
              <label className="text-sm text-slate-400 block mb-2">Off-Day Highlight</label>
              <div className="flex gap-3">
                <input 
                  type="color" 
                  value={uiConfig.offDayColor}
                  onChange={(e) => setUiConfig({...uiConfig, offDayColor: e.target.value})}
                  className="h-10 w-10 rounded-lg bg-transparent border-none cursor-pointer"
                />
                <input 
                  type="text" 
                  value={uiConfig.offDayColor}
                  onChange={(e) => setUiConfig({...uiConfig, offDayColor: e.target.value})}
                  className="flex-1 bg-[#0f172a] border border-slate-700 p-2 rounded-xl text-xs uppercase"
                />
              </div>
            </div>
          </div>

          <div className="bg-indigo-500/10 border border-indigo-500/20 p-4 rounded-2xl">
            <p className="text-[10px] text-indigo-300 leading-relaxed">
              * Note: These colors will be applied across the routine generator and teacher dashboards.
            </p>
          </div>
        </div>

      </div>
    </div>
  );
};

export default SettingsPage;