
import React from 'react';
import { Icons } from '../constants';

const ServiceCalendar: React.FC = () => {
  const days = ['Mo', 'Di', 'Mi', 'Do', 'Fr'];
  const dates = [12, 13, 14, 15, 16];
  const appointments = [
    { time: '09:00', title: 'Beratung TOPLUS', client: 'Maschinenbau AG', type: 'Sales' },
    { time: '11:00', title: 'iQ Sensorik Test', client: 'Precision GmbH', type: 'Service' },
    { time: '14:30', title: 'MANDO Schulung', client: 'TechCore Ltd', type: 'Academy' },
  ];

  return (
    <div className="bg-white rounded-[2.5rem] p-8 flex flex-col gap-6 shadow-[0_20px_40px_rgba(0,0,0,0.04)] border border-hainbuch-border h-full overflow-hidden">
      <div className="flex items-center justify-between mb-2">
        <div className="flex items-center gap-3">
          <div className="p-2 rounded-lg bg-hainbuch-red/5 text-hainbuch-red">
            <Icons.Calendar />
          </div>
          <h3 className="text-hainbuch-dark font-black text-xs uppercase tracking-[0.2em]">Service Termine</h3>
        </div>
        <button className="text-[10px] font-bold text-slate-400 uppercase">
          März 2024
        </button>
      </div>

      <div className="grid grid-cols-5 gap-2 mb-4">
        {days.map((day, i) => (
          <div key={day} className="text-center">
            <div className="text-[9px] font-black text-slate-400 uppercase mb-2">{day}</div>
            <div className={`w-full py-4 rounded-xl border text-xs font-bold transition-all ${dates[i] === 14 ? 'bg-hainbuch-red text-white border-hainbuch-red' : 'bg-slate-50 border-hainbuch-border text-slate-400'}`}>
              {dates[i]}
            </div>
          </div>
        ))}
      </div>

      <div className="flex-1 overflow-y-auto space-y-3 custom-scrollbar pr-2">
        {appointments.map((app, i) => (
          <div key={i} className="group p-5 rounded-2xl bg-slate-50 border border-transparent hover:border-hainbuch-red/20 transition-all flex flex-col gap-1 cursor-pointer">
            <div className="flex items-center justify-between mb-1">
              <span className="text-[10px] font-black text-hainbuch-red uppercase">{app.time}</span>
              <span className="text-[8px] px-2 py-0.5 rounded bg-white text-slate-400 font-black uppercase border border-hainbuch-border">{app.type}</span>
            </div>
            <div className="text-xs font-bold text-hainbuch-dark group-hover:text-hainbuch-red transition-colors">{app.title}</div>
            <div className="text-[10px] text-slate-400">{app.client}</div>
          </div>
        ))}
        
        <button className="w-full mt-4 py-5 rounded-2xl border-2 border-dashed border-slate-100 text-[10px] font-black text-slate-400 uppercase hover:text-hainbuch-red hover:border-hainbuch-red/30 transition-all">
          + Termin buchen
        </button>
      </div>
    </div>
  );
};

export default ServiceCalendar;
