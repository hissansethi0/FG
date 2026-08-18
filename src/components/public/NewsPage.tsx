import React, { useState, useEffect } from 'react';
import { store } from '../../lib/store';
import { Announcement } from '../../types';
import { Calendar, Tag, Bell, Search } from 'lucide-react';

export const NewsPage: React.FC = () => {
  const [newsList, setNewsList] = useState<Announcement[]>([]);
  const [filterCategory, setFilterCategory] = useState<string>('ALL');

  useEffect(() => {
    setNewsList(store.getAnnouncements(true));
    return store.subscribe(() => {
      setNewsList(store.getAnnouncements(true));
    });
  }, []);

  const filtered = filterCategory === 'ALL'
    ? newsList
    : newsList.filter((n) => n.category === filterCategory);

  return (
    <div className="max-w-6xl mx-auto px-4 py-10 space-y-8">
      <div className="text-center max-w-2xl mx-auto space-y-2">
        <div className="inline-flex items-center gap-1.5 px-3.5 py-1 bg-blue-500/10 text-blue-700 rounded-full text-xs font-bold uppercase border border-blue-500/20 backdrop-blur-md">
          <Bell className="w-3.5 h-3.5" /> Official School Notice Board
        </div>
        <h1 className="text-3xl font-black text-slate-900 tracking-tight">News & Announcements</h1>
        <p className="text-sm text-slate-600">
          Stay updated with sports events, examination date sheets, and academic announcements from FG Public (Boys) School Peshawar Cantt.
        </p>
      </div>

      {/* Category Filter */}
      <div className="flex flex-wrap items-center justify-center gap-2">
        {['ALL', 'Event', 'Exam', 'Holiday', 'Achievement', 'General'].map((cat) => (
          <button
            key={cat}
            onClick={() => setFilterCategory(cat)}
            className={`px-4 py-2 rounded-full text-xs font-bold transition-all ${
              filterCategory === cat
                ? 'bg-blue-600 text-white shadow-md shadow-blue-500/30'
                : 'bg-white/70 backdrop-blur-md border border-white/60 text-slate-700 hover:bg-white/90 shadow-xs'
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      {/* News Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {filtered.map((item) => (
          <div key={item.id} className="bg-white/70 backdrop-blur-xl border border-white/60 rounded-3xl overflow-hidden shadow-lg hover:shadow-xl transition-all space-y-3 p-5 flex flex-col justify-between hover:-translate-y-1">
            <div className="space-y-3">
              {item.image && (
                <img src={item.image} alt={item.title} className="w-full h-44 object-cover rounded-2xl shadow-xs" referrerPolicy="no-referrer" />
              )}
              <div className="flex items-center justify-between text-[11px] text-slate-500">
                <span className="font-bold text-blue-700 uppercase bg-blue-50/80 px-2.5 py-0.5 rounded-full border border-blue-200">
                  {item.category}
                </span>
                <span className="flex items-center gap-1 font-mono">
                  <Calendar className="w-3 h-3" /> {item.createdAt}
                </span>
              </div>
              <h3 className="font-bold text-slate-900 text-base leading-snug">{item.title}</h3>
              <p className="text-xs text-slate-600 leading-relaxed">{item.description}</p>
            </div>
            <div className="pt-3 border-t border-slate-200/60 text-[11px] text-slate-400 font-medium">
              Posted by: <span className="text-slate-700 font-semibold">{item.author}</span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
