import React, { useState, useEffect } from 'react';
import { store } from '../../lib/store';
import { Announcement } from '../../types';
import { Calendar, Bell } from 'lucide-react';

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
    <div className="max-w-6xl mx-auto px-4 py-12 space-y-8">
      <div className="text-center max-w-2xl mx-auto space-y-2">
        <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-widest text-[#0A5C36]">
          <Bell className="w-3.5 h-3.5" /> Official School Notice Board &amp; Campus Life
        </div>
        <h1 className="font-display text-3xl font-extrabold text-slate-900 tracking-tight">
          News &amp; Announcements
        </h1>
        <p className="text-sm text-slate-600">
          Stay updated with sports events, examination date sheets, and academic announcements from FG Public High School (Boys) Peshawar Cantt.
        </p>
      </div>

      {/* Category Filter */}
      <div className="flex flex-wrap items-center justify-center gap-2">
        {['ALL', 'Event', 'Exam', 'Holiday', 'Achievement', 'General'].map((cat) => (
          <button
            type="button"
            key={cat}
            onClick={() => setFilterCategory(cat)}
            className={`px-4 py-2 rounded-lg text-xs font-bold transition-all cursor-pointer ${
              filterCategory === cat
                ? 'bg-[#0A5C36] text-white shadow-sm'
                : 'bg-white border border-slate-200 text-slate-700 hover:border-[rgba(10,92,54,0.42)] hover:text-[#0A5C36]'
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      {/* News Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {filtered.map((item) => (
          <div
            key={item.id}
            className="bg-white border border-slate-200 rounded-xl overflow-hidden shadow-xs hover:shadow-md transition-all p-5 flex flex-col justify-between gap-4 hover:-translate-y-0.5"
          >
            <div className="space-y-3">
              {item.image && (
                <img
                  src={item.image}
                  alt={item.title}
                  className="w-full h-44 object-cover rounded-lg"
                  referrerPolicy="no-referrer"
                />
              )}
              <div className="flex items-center justify-between text-[11px] text-slate-500">
                <span className="font-bold text-[#0A5C36] uppercase tracking-wider">
                  {item.category}
                </span>
                <span className="flex items-center gap-1 font-mono">
                  <Calendar className="w-3 h-3 text-[#0A5C36]" /> {item.createdAt}
                </span>
              </div>
              <h3 className="font-bold text-slate-900 text-base leading-snug">{item.title}</h3>
              <p className="text-xs text-slate-600 leading-relaxed">{item.description}</p>
            </div>
            <div className="pt-3 border-t border-slate-100 text-[11px] text-slate-500 font-medium">
              Posted by: <span className="text-slate-800 font-semibold">{item.author}</span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
