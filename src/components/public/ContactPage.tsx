import React, { useState } from 'react';
import { MapPin, Phone, Mail, Clock, Send, CheckCircle2 } from 'lucide-react';

export const ContactPage: React.FC = () => {
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitted(true);
  };

  return (
    <div className="max-w-5xl mx-auto px-4 py-10 space-y-10">
      <div className="text-center max-w-2xl mx-auto space-y-2">
        <h1 className="text-3xl font-black text-slate-900 tracking-tight">Contact School Administration</h1>
        <p className="text-sm text-slate-600">
          Reach out to FG Public (Boys) School Peshawar Cantt for admissions, student records, or general queries.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-12 gap-8">
        <div className="md:col-span-5 bg-slate-950 text-slate-200 rounded-3xl p-6 sm:p-8 space-y-6 shadow-2xl border border-slate-800">
          <h2 className="text-lg font-bold border-b border-slate-800 pb-3 text-white">School Address</h2>
          
          <div className="space-y-4 text-xs">
            <div className="flex items-start gap-3">
              <MapPin className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" />
              <div>
                <strong className="block text-white text-sm">FG Public (Boys) School</strong>
                <span className="text-slate-300">Khyber Road, Opposite Army Stadium, Peshawar Cantt, Khyber Pakhtunkhwa, Pakistan</span>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <Phone className="w-5 h-5 text-blue-400 shrink-0" />
              <div>
                <strong className="block text-white">Telephone / UAN</strong>
                <span className="text-slate-300">+92 (091) 921-2472 / 921-2235</span>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <Mail className="w-5 h-5 text-emerald-400 shrink-0" />
              <div>
                <strong className="block text-white">Official Email</strong>
                <span className="text-slate-300 font-semibold text-blue-300">info@fgps-peshawar.edu.pk</span>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <Clock className="w-5 h-5 text-purple-400 shrink-0" />
              <div>
                <strong className="block text-white">Office Hours</strong>
                <span className="text-slate-300">Monday – Saturday: 07:30 AM to 02:00 PM</span>
              </div>
            </div>
          </div>
        </div>

        <div className="md:col-span-7 bg-white/70 backdrop-blur-xl border border-white/60 rounded-3xl p-6 sm:p-8 shadow-xl">
          {submitted ? (
            <div className="text-center py-12 space-y-3">
              <CheckCircle2 className="w-12 h-12 text-emerald-500 mx-auto" />
              <h3 className="text-xl font-bold text-slate-900">Inquiry Received</h3>
              <p className="text-xs text-slate-600">
                Your message has been logged for the school administrative officer. We will get back to you shortly.
              </p>
              <button
                onClick={() => setSubmitted(false)}
                className="mt-4 px-4 py-2 bg-blue-600 text-white rounded-full text-xs font-bold hover:bg-blue-500 transition-all shadow-md shadow-blue-500/20"
              >
                Send another message
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <h2 className="text-lg font-bold text-slate-900 mb-2">Send an Official Message</h2>
              
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Your Name *</label>
                  <input
                    type="text"
                    required
                    placeholder="Full name"
                    className="w-full px-3.5 py-2.5 bg-white/80 border border-slate-200/80 rounded-2xl text-xs focus:bg-white focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500 transition-all"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Phone Number *</label>
                  <input
                    type="tel"
                    required
                    placeholder="+92 300 0000000"
                    className="w-full px-3.5 py-2.5 bg-white/80 border border-slate-200/80 rounded-2xl text-xs focus:bg-white focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500 transition-all"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Student ID (If Applicable)</label>
                <input
                  type="text"
                  placeholder="e.g. 950123"
                  className="w-full px-3.5 py-2.5 bg-white/80 border border-slate-200/80 rounded-2xl text-xs font-mono uppercase focus:bg-white focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500 transition-all"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Subject / Message *</label>
                <textarea
                  rows={4}
                  required
                  placeholder="Type your message regarding admissions, fee slips, or result verification..."
                  className="w-full px-3.5 py-2.5 bg-white/80 border border-slate-200/80 rounded-2xl text-xs focus:bg-white focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500 transition-all"
                />
              </div>

              <button
                type="submit"
                className="w-full py-3.5 bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs rounded-full shadow-lg transition-all flex items-center justify-center gap-2"
              >
                <Send className="w-4 h-4" /> Submit Inquiry
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};
