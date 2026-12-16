import React, { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import { store } from '../../lib/store';
import { formatErrorMessage } from '../../lib/firebase';
import { Announcement } from '../../types';
import { Bell, Plus, Trash2, Edit, CheckCircle2, X, ArrowLeft, Camera, Upload, ShieldAlert } from 'lucide-react';
import { uploadToCloudinary } from '../../lib/cloudinary';

interface NewsManagementProps {
  onBack?: () => void;
}

export const NewsManagement: React.FC<NewsManagementProps> = ({ onBack }) => {
  const { user } = useAuth();
  const [news, setNews] = useState<Announcement[]>([]);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<{ id: string; title: string } | null>(null);

  const [formData, setFormData] = useState({
    title: '',
    description: '',
    category: 'Event' as Announcement['category'],
    image: 'https://images.unsplash.com/photo-1577896851231-70ef18881754?w=800&auto=format&fit=crop&q=80',
    published: true
  });

  useEffect(() => {
    if (!user || user.role !== 'ADMIN') return;
    const refresh = () => setNews(store.getAnnouncements(false));
    refresh();
    return store.subscribe(refresh);
  }, [user]);

  if (!user || user.role !== 'ADMIN') {
    return null;
  }

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!e.target.files || e.target.files.length === 0) return;
    const file = e.target.files[0];
    setUploadingPhoto(true);
    setUploadError(null);
    try {
      const uploadedUrl = await uploadToCloudinary(file);
      setFormData((prev) => ({ ...prev, image: uploadedUrl }));
    } catch (err: unknown) {
      setUploadError("Image upload failed: " + formatErrorMessage(err));
    } finally {
      setUploadingPhoto(false);
    }
  };

  const handleCreateNews = async (e: React.FormEvent) => {
    e.preventDefault();
    setActionError(null);
    setSaving(true);
    try {
      await store.addAnnouncement(user, {
        ...formData,
        author: user?.name || 'School Principal'
      });
      setIsModalOpen(false);
      setFormData({
        title: '',
        description: '',
        category: 'Event',
        image: 'https://images.unsplash.com/photo-1577896851231-70ef18881754?w=800&auto=format&fit=crop&q=80',
        published: true
      });
    } catch (err: unknown) {
      setActionError(formatErrorMessage(err, 'Failed to publish announcement.'));
    } finally {
      setSaving(false);
    }
  };

  const handleTogglePublish = async (id: string) => {
    setActionError(null);
    try {
      await store.togglePublishAnnouncement(user, id);
    } catch (err: unknown) {
      setActionError(formatErrorMessage(err, 'Failed to update status.'));
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    setActionError(null);
    try {
      await store.deleteAnnouncement(user, deleteTarget.id);
      setDeleteTarget(null);
    } catch (err: unknown) {
      setActionError(formatErrorMessage(err, 'Failed to delete announcement.'));
      setDeleteTarget(null);
    }
  };

  return (
    <div className="space-y-6">
      {onBack && (
        <button
          onClick={onBack}
          className="group inline-flex items-center gap-1.5 text-xs font-bold text-slate-600 hover:text-[#0A5C36] transition-colors bg-white px-3.5 py-2 rounded-lg border border-slate-200 shadow-xs cursor-pointer"
        >
          <ArrowLeft className="w-3.5 h-3.5 transition-transform group-hover:-translate-x-0.5 text-[#0A5C36]" />
          Back to Admin Dashboard
        </button>
      )}

      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-[#0B2E22] text-white p-4 sm:p-6 rounded-2xl border border-[#174A38] shadow-md">
        <div>
          <h1 className="font-display text-xl sm:text-2xl font-extrabold text-white tracking-tight">News &amp; Announcements Management</h1>
          <p className="text-xs text-emerald-100 mt-0.5">
            Publish school events, FBISE examination date sheets, and official notices to the public portal.
          </p>
        </div>

        {user?.role === 'ADMIN' && (
          <button
            onClick={() => {
              setActionError(null);
              setIsModalOpen(true);
            }}
            className="w-full sm:w-auto min-h-[42px] px-4 py-2.5 bg-[#D4AF37] hover:bg-[#C29B27] text-[#072B1B] font-bold text-xs rounded-lg shadow-sm flex items-center justify-center gap-1.5 cursor-pointer transition-colors shrink-0"
          >
            <Plus className="w-4 h-4" /> Publish Announcement
          </button>
        )}
      </div>

      {actionError && !isModalOpen && (
        <div className="bg-rose-50 border border-rose-200 text-rose-800 px-4 py-3 rounded-xl text-xs font-medium">
          {actionError}
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 sm:gap-6">
        {news.map((item) => (
          <div key={item.id} className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm space-y-3 flex flex-col justify-between overflow-hidden">
            <div className="space-y-2">
              {item.image && (
                <img
                  src={item.image}
                  alt={item.title}
                  className="w-full h-36 object-cover rounded-xl mb-3 border border-slate-100"
                  referrerPolicy="no-referrer"
                />
              )}
              <div className="flex justify-between items-center text-xs">
                <span className="font-bold text-[#0A5C36] bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded uppercase">
                  {item.category}
                </span>
                <span className="text-slate-400 font-mono text-[11px]">{item.displayDate || item.createdAt}</span>
              </div>
              <h3 className="font-bold text-slate-900 text-sm leading-snug">{item.title}</h3>
              <p className="text-xs text-slate-600 leading-relaxed">{item.description}</p>
            </div>

            <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-xs">
              <button
                type="button"
                onClick={() => handleTogglePublish(item.id)}
                className={`px-2 py-0.5 rounded text-[10px] font-bold cursor-pointer transition-colors ${
                  item.published ? 'bg-emerald-100 text-emerald-800 hover:bg-emerald-200' : 'bg-slate-200 text-slate-600 hover:bg-slate-300'
                }`}
                title="Click to toggle Published / Draft"
              >
                {item.published ? 'PUBLISHED' : 'DRAFT'}
              </button>

              {user?.role === 'ADMIN' && (
                <button
                  onClick={() => setDeleteTarget({ id: item.id, title: item.title })}
                  className="text-rose-600 hover:bg-rose-50 p-1.5 rounded cursor-pointer"
                  title="Delete announcement"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>
        ))}
      </div>

      {isModalOpen && (
        <div className="fixed inset-0 z-50 bg-[rgba(15,23,42,0.62)] backdrop-blur-sm flex items-start sm:items-center justify-center p-3 sm:p-4 overflow-y-auto">
          <div className="my-auto bg-white rounded-2xl max-w-lg w-full p-5 sm:p-6 space-y-4 shadow-2xl overflow-y-auto max-h-[90vh]">
            <div className="flex justify-between items-center border-b border-slate-100 pb-3">
              <h3 className="font-bold text-slate-900 text-base">New School Announcement</h3>
              <button onClick={() => setIsModalOpen(false)} className="text-slate-400 cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>

            {actionError && (
              <div className="bg-rose-50 border border-rose-200 text-rose-800 px-3 py-2 rounded-xl text-xs">
                {actionError}
              </div>
            )}

            <form onSubmit={handleCreateNews} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Notice Title *</label>
                <input
                  type="text"
                  required
                  value={formData.title}
                  onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                  placeholder="e.g. Annual Sports Week 2026 Registration"
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs focus:bg-white"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Category</label>
                  <select
                    value={formData.category}
                    onChange={(e) => setFormData({ ...formData, category: e.target.value as Announcement['category'] })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs font-bold"
                  >
                    <option value="Event">Event</option>
                    <option value="Exam">Exam</option>
                    <option value="Holiday">Holiday</option>
                    <option value="Achievement">Achievement</option>
                    <option value="General">General</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Status</label>
                  <select
                    value={formData.published ? 'published' : 'draft'}
                    onChange={(e) => setFormData({ ...formData, published: e.target.value === 'published' })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs font-bold"
                  >
                    <option value="published">Published</option>
                    <option value="draft">Draft</option>
                  </select>
                </div>
              </div>

              {/* Photo Uploader Option */}
              <div className="space-y-2">
                <label className="block text-xs font-bold text-slate-700">Notice Banner Photo</label>
                <div className="flex items-center gap-4 p-3 bg-slate-50 border border-slate-200 rounded-2xl">
                  {formData.image ? (
                    <img
                      src={formData.image}
                      alt="Preview"
                      className="w-16 h-16 rounded-xl object-cover border-2 border-slate-300 shadow-sm shrink-0"
                      referrerPolicy="no-referrer"
                    />
                  ) : (
                    <div className="w-16 h-16 rounded-xl bg-slate-100 flex items-center justify-center border-2 border-dashed border-slate-300 shrink-0">
                      <Camera className="w-6 h-6 text-slate-400" />
                    </div>
                  )}

                  <div className="flex-1 space-y-1">
                    <label className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-white border border-slate-200 hover:border-slate-300 text-slate-700 text-xs font-bold rounded-lg cursor-pointer transition-all shadow-xs">
                      <Upload className="w-3.5 h-3.5 text-slate-500" />
                      {uploadingPhoto ? 'Uploading...' : 'Upload Image'}
                      <input
                        type="file"
                        accept="image/*"
                        onChange={handlePhotoUpload}
                        disabled={uploadingPhoto}
                        className="hidden"
                      />
                    </label>
                    <div className="text-[10px] text-slate-400 leading-tight">
                      Supported formats: PNG, JPG, JPEG, WebP. Automatically optimized.
                    </div>
                  </div>
                </div>

                {uploadError && (
                  <div className="text-[11px] text-rose-600 font-medium">{uploadError}</div>
                )}

                <div>
                  <span className="text-[10px] text-slate-500 font-semibold block mb-1">Or paste absolute Image URL:</span>
                  <input
                    type="url"
                    value={formData.image}
                    onChange={(e) => setFormData({ ...formData, image: e.target.value })}
                    placeholder="e.g. https://images.unsplash.com/..."
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs focus:bg-white"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Announcement Body *</label>
                <textarea
                  rows={4}
                  required
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  placeholder="Provide full description or notice content here..."
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs focus:bg-white"
                />
              </div>

              <div className="pt-2 flex justify-end gap-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-3.5 py-2 bg-slate-100 text-slate-700 text-xs font-bold rounded-xl hover:bg-slate-200 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={uploadingPhoto || saving}
                  className="px-4 py-2 bg-[#0A5C36] hover:bg-[#074227] disabled:opacity-50 text-white text-xs font-bold rounded-lg shadow-sm cursor-pointer flex items-center gap-1 transition-colors"
                >
                  {uploadingPhoto ? 'Uploading Photo...' : saving ? 'Publishing...' : 'Publish Announcement'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {deleteTarget && (
        <div className="fixed inset-0 z-50 bg-[rgba(15,23,42,0.62)] backdrop-blur-sm flex items-start sm:items-center justify-center p-3 sm:p-4 overflow-y-auto">
          <div className="my-auto bg-white border border-rose-200 rounded-2xl max-w-md w-full max-h-[90vh] overflow-y-auto p-5 sm:p-6 space-y-5 shadow-2xl">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-xl bg-rose-50 border border-rose-200 flex items-center justify-center text-rose-600 shrink-0">
                <ShieldAlert className="w-5 h-5" />
              </div>
              <div className="space-y-1">
                <h3 className="font-bold text-base text-slate-900">Delete Announcement?</h3>
                <p className="text-xs text-slate-600 leading-relaxed">
                  Are you sure you want to remove <strong>{deleteTarget.title}</strong> from the notice board?
                </p>
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="px-4 py-2 bg-slate-100 text-slate-700 font-bold text-xs rounded-xl hover:bg-slate-200 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={confirmDelete}
                className="px-4 py-2 bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs rounded-xl shadow cursor-pointer"
              >
                Delete Announcement
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
