
import React, { useState } from 'react';
import { Icons } from '../constants';

const ServiceHub: React.FC = () => {
  const [searchQuery, setSearchQuery] = useState('');

  const services = [
    {
      title: 'Reparatur-Service',
      desc: 'Professionelle Instandsetzung und Generalüberholung Ihrer HAINBUCH Spannmittel für maximale Standzeiten.',
      icon: <Icons.Wrench />,
      color: 'bg-blue-50 text-blue-600 border-blue-100',
      tags: ['reparatur', 'instandsetzung', 'überholung', 'wartung']
    },
    {
      title: 'Hainbuch Academy',
      desc: 'Wissensvorsprung durch Experten-Schulungen. Optimieren Sie Ihre Handhabung und Sicherheit.',
      icon: <Icons.Book />,
      color: 'bg-hainbuch-red/5 text-hainbuch-red border-hainbuch-red/10',
      tags: ['schulung', 'academy', 'training', 'wissen', 'kurs']
    },
    {
      title: 'Rüstzeit-Optimierung',
      desc: 'Verbesserung Ihrer Rüstvorgänge um bis zu 80%. Potenzialanalyse direkt an Ihrer Maschine.',
      icon: <Icons.Target />,
      color: 'bg-green-50 text-green-600 border-green-100',
      tags: ['rüstzeit', 'optimierung', 'effizienz', 'verbesserung', 'schnelligkeit']
    },
    {
      title: 'Produktions-Check',
      desc: 'Gezielte Verbesserungen für Ihren Prozess. Wir finden versteckte Ineffizienzen in Ihrer Fertigung.',
      icon: <Icons.TrendingUp />,
      color: 'bg-purple-50 text-purple-600 border-purple-100',
      tags: ['verbesserung', 'check', 'audit', 'analyse', 'produktion']
    }
  ];

  const filteredServices = services.filter(service => 
    service.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
    service.desc.toLowerCase().includes(searchQuery.toLowerCase()) ||
    service.tags.some(tag => tag.toLowerCase().includes(searchQuery.toLowerCase()))
  );

  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div className="flex items-center gap-3">
          <div className="w-1.5 h-6 bg-hainbuch-red rounded-full"></div>
          <h3 className="text-sm font-black uppercase tracking-widest text-hainbuch-dark">Service & Optimierungen</h3>
        </div>
        
        <div className="relative w-full md:w-96">
          <div className="absolute inset-y-0 left-4 flex items-center pointer-events-none text-slate-400">
            <Icons.Search />
          </div>
          <input 
            type="text"
            placeholder="Nach Optimierungen & Verbesserungen suchen..."
            className="w-full bg-white border border-hainbuch-border rounded-2xl py-4 pl-12 pr-4 text-xs font-bold focus:outline-none focus:border-hainbuch-red focus:ring-4 focus:ring-hainbuch-red/5 transition-all shadow-sm"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
        </div>
      </div>
      
      {filteredServices.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {filteredServices.map((service, i) => (
            <div key={i} className={`group p-8 rounded-[2rem] border transition-all hover:shadow-xl cursor-pointer flex flex-col gap-4 bg-white border-hainbuch-border hover:border-hainbuch-red/30`}>
              <div className={`w-14 h-14 rounded-2xl flex items-center justify-center border transition-transform group-hover:rotate-3 ${service.color}`}>
                {service.icon}
              </div>
              <div>
                <h4 className="font-black text-hainbuch-dark text-base mb-1 tracking-tight">{service.title}</h4>
                <p className="text-xs text-slate-500 leading-relaxed font-medium">
                  {service.desc}
                </p>
              </div>
              <div className="mt-auto pt-4 flex items-center gap-2 text-[10px] font-black uppercase text-hainbuch-red opacity-0 group-hover:opacity-100 transition-opacity">
                Infos anfordern <Icons.Link />
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="bg-slate-50 border border-dashed border-hainbuch-border rounded-[2.5rem] p-16 text-center">
          <div className="w-16 h-16 bg-white border border-hainbuch-border rounded-full flex items-center justify-center mx-auto mb-6 text-slate-300">
            <Icons.Search />
          </div>
          <p className="text-slate-400 text-xs font-bold uppercase tracking-widest">Keine spezifischen Verbesserungen für "{searchQuery}" gefunden</p>
          <button 
            onClick={() => setSearchQuery('')}
            className="mt-6 px-6 py-3 bg-white border border-hainbuch-border rounded-xl text-[10px] font-black uppercase text-hainbuch-red hover:bg-hainbuch-red hover:text-white transition-all shadow-sm"
          >
            Alle Services anzeigen
          </button>
        </div>
      )}
    </div>
  );
};

export default ServiceHub;
