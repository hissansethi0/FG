import React, { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import { store } from '../../lib/store';
import { formatErrorMessage } from '../../lib/firebase';
import { uploadSitePhoto, SitePhotoOptions } from '../../lib/cloudinary';
import {
  CampusPhotoCategory,
  CampusPhotoItem,
  PhotoFitMode,
  SiteMediaSettings,
} from '../../types';
import {
  ArrowLeft,
  Image as ImageIcon,
  Upload,
  Trash2,
  Link2,
  CheckCircle2,
  AlertCircle,
  Plus,
  Edit,
  X,
  UserCircle2,
  Building2,
  ShieldCheck,
  Copy,
  Save,
  ShieldAlert,
  Maximize2,
  Minimize2,
} from 'lucide-react';

interface SchoolPhotosManagementProps {
  onBack?: () => void;
}

const CATEGORIES: CampusPhotoCategory[] = [
  'Campus',
  'Classrooms',
  'Labs',
  'Sports',
  'Events',
  'Other',
];

type SlotKey = 'logoUrl' | 'heroBannerUrl' | 'campusTourUrl' | 'principalPhotoUrl';

interface SlotConfig {
  key: SlotKey;
  title: string;
  subtitle: string;
  hint: string;
  aspectClass: string;
  objectClass: string;
  fitKey?: 'heroBannerFit' | 'campusTourFit' | 'principalPhotoFit';
  uploadOptions: SitePhotoOptions;
}

const BRANDING_SLOTS: SlotConfig[] = [
  {
    key: 'logoUrl',
    title: 'School Logo / FGEI Crest',
    subtitle: 'Header, Footer, Fee Challans, Results & Login',
    hint: 'Transparent PNG recommended (square). Replaces the default crest across all pages.',
    aspectClass: 'aspect-square max-h-52 mx-auto',
    objectClass: 'object-contain p-3',
    uploadOptions: { maxDimension: 384, maxChars: 240000, preserveTransparency: true },
  },
  {
    key: 'heroBannerUrl',
    title: 'School Building / Hero Banner',
    subtitle: 'Main Front Page Background Banner',
    hint: 'Automatically adjusts to show the full building photo without cutting edges.',
    aspectClass: 'aspect-video',
    objectClass: 'object-cover',
    fitKey: 'heroBannerFit',
    uploadOptions: { maxDimension: 1280, maxChars: 360000 },
  },
  {
    key: 'campusTourUrl',
    title: 'Campus Tour Photo',
    subtitle: 'Home Page Campus Tour & About Page Banner',
    hint: 'Upload a separate building/courtyard photo, or reuse the Hero Banner photo.',
    aspectClass: 'aspect-video',
    objectClass: 'object-cover',
    fitKey: 'campusTourFit',
    uploadOptions: { maxDimension: 1280, maxChars: 360000 },
  },
];

const PRINCIPAL_UPLOAD_OPTIONS: SitePhotoOptions = {
  maxDimension: 720,
  maxChars: 240000,
};

const GALLERY_UPLOAD_OPTIONS: SitePhotoOptions = {
  maxDimension: 1080,
  maxChars: 320000,
};

function isValidImageUrl(val: string): boolean {
  const clean = val.trim();
  return clean.startsWith('https://') || clean.startsWith('http://');
}

export const SchoolPhotosManagement: React.FC<SchoolPhotosManagementProps> = ({ onBack }) => {
  const { user } = useAuth();
  const [media, setMedia] = useState<SiteMediaSettings>(() => store.getSiteMedia());
  const [uploadingSlot, setUploadingSlot] = useState<SlotKey | null>(null);
  const [urlOpenSlot, setUrlOpenSlot] = useState<SlotKey | null>(null);
  const [urlDrafts, setUrlDrafts] = useState<Record<SlotKey, string>>({
    logoUrl: '',
    heroBannerUrl: '',
    campusTourUrl: '',
    principalPhotoUrl: '',
  });
  const [savingSlot, setSavingSlot] = useState<SlotKey | null>(null);

  // Principal details form
  const [principalName, setPrincipalName] = useState('');
  const [principalTitle, setPrincipalTitle] = useState('');
  const [principalMessage, setPrincipalMessage] = useState('');
  const [principalDirty, setPrincipalDirty] = useState(false);
  const [savingPrincipal, setSavingPrincipal] = useState(false);

  // Gallery state
  const [categoryFilter, setCategoryFilter] = useState<'All' | CampusPhotoCategory>('All');
  const [galleryModalOpen, setGalleryModalOpen] = useState(false);
  const [editingPhoto, setEditingPhoto] = useState<CampusPhotoItem | null>(null);
  const [galleryTitle, setGalleryTitle] = useState('');
  const [galleryCategory, setGalleryCategory] = useState<CampusPhotoCategory>('Campus');
  const [galleryCaption, setGalleryCaption] = useState('');
  const [galleryImageUrl, setGalleryImageUrl] = useState('');
  const [galleryFitMode, setGalleryFitMode] = useState<PhotoFitMode>('contain');
  const [galleryUploading, setGalleryUploading] = useState(false);
  const [gallerySaving, setGallerySaving] = useState(false);
  const [galleryModalError, setGalleryModalError] = useState<string | null>(null);

  // Delete confirmation modal
  const [deleteTarget, setDeleteTarget] = useState<
    | { kind: 'slot'; key: SlotKey; label: string }
    | { kind: 'gallery'; photo: CampusPhotoItem }
    | null
  >(null);
  const [deleting, setDeleting] = useState(false);

  // Status banner
  const [statusMsg, setStatusMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(
    null
  );

  useEffect(() => {
    const sync = () => {
      const latest = store.getSiteMedia();
      setMedia(latest);
      if (!principalDirty) {
        setPrincipalName(latest.principalName || '');
        setPrincipalTitle(latest.principalTitle || '');
        setPrincipalMessage(latest.principalMessage || '');
      }
    };
    sync();
    return store.subscribe(sync);
  }, [principalDirty]);

  if (!user || user.role !== 'ADMIN') {
    return null;
  }

  const showSuccess = (text: string) => {
    setStatusMsg({ type: 'success', text });
    setTimeout(() => {
      setStatusMsg((prev) => (prev?.text === text ? null : prev));
    }, 5000);
  };

  const showError = (err: unknown, fallback: string) => {
    const formatted = formatErrorMessage(err, fallback);
    const needsRulesHint = formatted.toLowerCase().includes('permission');
    setStatusMsg({
      type: 'error',
      text: needsRulesHint
        ? `${formatted} Make sure your Firebase Realtime Database Rules allow public read and Admin write on the "siteMedia" path.`
        : formatted,
    });
  };

  const getSlotFitKey = (
    key: SlotKey
  ): 'heroBannerFit' | 'campusTourFit' | 'principalPhotoFit' | undefined => {
    if (key === 'heroBannerUrl') return 'heroBannerFit';
    if (key === 'campusTourUrl') return 'campusTourFit';
    if (key === 'principalPhotoUrl') return 'principalPhotoFit';
    return undefined;
  };

  const handleSlotFileUpload = async (
    key: SlotKey,
    options: SitePhotoOptions,
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setUploadingSlot(key);
    setStatusMsg(null);
    try {
      const dataUrl = await uploadSitePhoto(file, options);
      const patch: Partial<Omit<SiteMediaSettings, 'gallery' | 'updatedAt' | 'updatedBy'>> = {
        [key]: dataUrl,
      };
      const fitKey = getSlotFitKey(key);
      if (fitKey) {
        patch[fitKey] = 'contain';
      }
      await store.updateSiteMedia(user, patch);
      setUrlOpenSlot(null);
      setUrlDrafts((prev) => ({ ...prev, [key]: '' }));
      showSuccess('Photo uploaded in Full Picture mode and published live.');
    } catch (err) {
      showError(err, 'Failed to upload photo.');
    } finally {
      setUploadingSlot(null);
    }
  };

  const handleToggleSlotFit = async (
    fitKey: 'heroBannerFit' | 'campusTourFit' | 'principalPhotoFit',
    nextFit: PhotoFitMode
  ) => {
    setStatusMsg(null);
    try {
      await store.updateSiteMedia(user, { [fitKey]: nextFit });
      showSuccess(
        nextFit === 'contain'
          ? 'Switched to Full Picture mode — entire photo is visible.'
          : 'Switched to Fill Frame mode.'
      );
    } catch (err) {
      showError(err, 'Failed to update photo display mode.');
    }
  };

  const handleToggleGalleryFit = async (photo: CampusPhotoItem, nextFit: PhotoFitMode) => {
    setStatusMsg(null);
    try {
      await store.updateCampusPhoto(user, photo.id, { fitMode: nextFit });
      showSuccess(
        nextFit === 'contain'
          ? `"${photo.title}" set to Full Picture mode.`
          : `"${photo.title}" set to Fill Frame mode.`
      );
    } catch (err) {
      showError(err, 'Failed to update gallery photo fit mode.');
    }
  };

  const handleSlotUrlSave = async (key: SlotKey) => {
    const raw = urlDrafts[key].trim();
    if (!isValidImageUrl(raw)) {
      setStatusMsg({
        type: 'error',
        text: 'Please paste a valid image URL starting with https:// or http://',
      });
      return;
    }
    setSavingSlot(key);
    setStatusMsg(null);
    try {
      await store.updateSiteMedia(user, { [key]: raw });
      setUrlOpenSlot(null);
      setUrlDrafts((prev) => ({ ...prev, [key]: '' }));
      showSuccess('Image URL saved and published live across the website.');
    } catch (err) {
      showError(err, 'Failed to save image URL.');
    } finally {
      setSavingSlot(null);
    }
  };

  const handleReuseHeroForCampusTour = async () => {
    if (!media.heroBannerUrl) return;
    setSavingSlot('campusTourUrl');
    setStatusMsg(null);
    try {
      await store.updateSiteMedia(user, { campusTourUrl: media.heroBannerUrl });
      showSuccess('Campus Tour photo updated to match your Hero Banner photo.');
    } catch (err) {
      showError(err, 'Failed to copy Hero Banner photo.');
    } finally {
      setSavingSlot(null);
    }
  };

  const handleSavePrincipalDetails = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingPrincipal(true);
    setStatusMsg(null);
    try {
      await store.updateSiteMedia(user, {
        principalName: principalName.trim(),
        principalTitle: principalTitle.trim(),
        principalMessage: principalMessage.trim(),
      });
      setPrincipalDirty(false);
      showSuccess('Principal name, title, and message saved live.');
    } catch (err) {
      showError(err, 'Failed to save Principal details.');
    } finally {
      setSavingPrincipal(false);
    }
  };

  const openAddGalleryModal = () => {
    setEditingPhoto(null);
    setGalleryTitle('');
    setGalleryCategory('Campus');
    setGalleryCaption('');
    setGalleryImageUrl('');
    setGalleryFitMode('contain');
    setGalleryModalError(null);
    setGalleryModalOpen(true);
  };

  const openEditGalleryModal = (photo: CampusPhotoItem) => {
    setEditingPhoto(photo);
    setGalleryTitle(photo.title);
    setGalleryCategory(photo.category);
    setGalleryCaption(photo.caption || '');
    setGalleryImageUrl(photo.imageUrl);
    setGalleryFitMode(photo.fitMode || 'contain');
    setGalleryModalError(null);
    setGalleryModalOpen(true);
  };

  const handleGalleryFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setGalleryUploading(true);
    setGalleryModalError(null);
    try {
      const dataUrl = await uploadSitePhoto(file, GALLERY_UPLOAD_OPTIONS);
      setGalleryImageUrl(dataUrl);
      setGalleryFitMode('contain');
    } catch (err) {
      setGalleryModalError(formatErrorMessage(err, 'Image upload failed.'));
    } finally {
      setGalleryUploading(false);
    }
  };

  const handleSaveGalleryPhoto = async (e: React.FormEvent) => {
    e.preventDefault();
    setGalleryModalError(null);

    if (!galleryTitle.trim()) {
      setGalleryModalError('Please enter a title for the photo.');
      return;
    }
    if (!galleryImageUrl.trim()) {
      setGalleryModalError('Please upload an image file or paste an https:// image link.');
      return;
    }

    setGallerySaving(true);
    try {
      if (editingPhoto) {
        await store.updateCampusPhoto(user, editingPhoto.id, {
          title: galleryTitle.trim(),
          category: galleryCategory,
          caption: galleryCaption.trim(),
          imageUrl: galleryImageUrl.trim(),
          fitMode: galleryFitMode,
        });
        showSuccess('Gallery photo updated.');
      } else {
        await store.addCampusPhoto(user, {
          title: galleryTitle.trim(),
          category: galleryCategory,
          caption: galleryCaption.trim() || undefined,
          imageUrl: galleryImageUrl.trim(),
          fitMode: galleryFitMode,
        });
        showSuccess('New photo added to the Campus Photo Gallery.');
      }
      setGalleryModalOpen(false);
    } catch (err) {
      const formatted = formatErrorMessage(err, 'Failed to save gallery photo.');
      setGalleryModalError(
        formatted.toLowerCase().includes('permission')
          ? `${formatted} Check Firebase Realtime Database Rules for "siteMedia".`
          : formatted
      );
    } finally {
      setGallerySaving(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    setStatusMsg(null);
    try {
      if (deleteTarget.kind === 'slot') {
        await store.updateSiteMedia(user, { [deleteTarget.key]: '' });
        showSuccess(`${deleteTarget.label} removed.`);
      } else {
        await store.deleteCampusPhoto(user, deleteTarget.photo.id);
        showSuccess(`Removed "${deleteTarget.photo.title}" from the gallery.`);
      }
      setDeleteTarget(null);
    } catch (err) {
      showError(err, 'Failed to remove photo.');
      setDeleteTarget(null);
    } finally {
      setDeleting(false);
    }
  };

  const slotsFilled = [
    media.logoUrl,
    media.heroBannerUrl,
    media.campusTourUrl,
    media.principalPhotoUrl,
  ].filter(Boolean).length;

  const gallery = media.gallery || [];
  const filteredGallery =
    categoryFilter === 'All'
      ? gallery
      : gallery.filter((item) => item.category === categoryFilter);

  const renderSlotControls = (
    key: SlotKey,
    label: string,
    options: SitePhotoOptions,
    hasValue: boolean
  ) => {
    const isBusy = uploadingSlot === key || savingSlot === key;
    const isUrlOpen = urlOpenSlot === key;

    return (
      <div className="space-y-2.5">
        <div className="flex flex-wrap gap-2">
          <label
            className={`flex-1 min-w-[130px] min-h-[40px] px-3 py-2 bg-[#0A5C36] hover:bg-[#074227] text-white text-xs font-bold rounded-lg flex items-center justify-center gap-1.5 cursor-pointer transition-colors ${
              isBusy ? 'opacity-60 pointer-events-none' : ''
            }`}
          >
            <Upload className="w-3.5 h-3.5 shrink-0" />
            <span>
              {uploadingSlot === key ? 'Uploading...' : hasValue ? 'Change Photo' : 'Upload Photo'}
            </span>
            <input
              type="file"
              accept="image/*"
              disabled={isBusy}
              onChange={(e) => void handleSlotFileUpload(key, options, e)}
              className="hidden"
            />
          </label>

          <button
            type="button"
            disabled={isBusy}
            onClick={() => {
              setUrlOpenSlot(isUrlOpen ? null : key);
              setUrlDrafts((prev) => ({
                ...prev,
                [key]: prev[key] || (media[key]?.startsWith('http') ? media[key] || '' : ''),
              }));
            }}
            className="min-h-[40px] px-3 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold rounded-lg inline-flex items-center justify-center gap-1.5 cursor-pointer border border-slate-200 transition-colors"
            title="Paste Image URL"
          >
            <Link2 className="w-3.5 h-3.5 shrink-0" />
            <span>URL</span>
          </button>

          {hasValue && (
            <button
              type="button"
              disabled={isBusy}
              onClick={() => setDeleteTarget({ kind: 'slot', key, label })}
              className="min-h-[40px] px-3 py-2 bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-bold rounded-lg inline-flex items-center justify-center gap-1 cursor-pointer border border-rose-200 transition-colors"
              title={`Remove ${label}`}
            >
              <Trash2 className="w-3.5 h-3.5 shrink-0" />
            </button>
          )}
        </div>

        {(() => {
          const fitKey = getSlotFitKey(key);
          if (!hasValue || !fitKey) return null;
          const activeFit: PhotoFitMode = media[fitKey] === 'contain' ? 'contain' : 'cover';
          return (
            <div className="flex items-center gap-1.5 p-1 bg-slate-100 rounded-lg border border-slate-200">
              <button
                type="button"
                onClick={() => void handleToggleSlotFit(fitKey, 'contain')}
                className={`flex-1 min-h-[32px] px-2 py-1 rounded text-[11px] font-bold flex items-center justify-center gap-1 cursor-pointer transition-colors ${
                  activeFit === 'contain'
                    ? 'bg-[#0A5C36] text-white shadow-xs'
                    : 'text-slate-600 hover:bg-white'
                }`}
              >
                <Maximize2 className="w-3 h-3 shrink-0" />
                <span>Full Pic</span>
              </button>
              <button
                type="button"
                onClick={() => void handleToggleSlotFit(fitKey, 'cover')}
                className={`flex-1 min-h-[32px] px-2 py-1 rounded text-[11px] font-bold flex items-center justify-center gap-1 cursor-pointer transition-colors ${
                  activeFit === 'cover'
                    ? 'bg-[#0A5C36] text-white shadow-xs'
                    : 'text-slate-600 hover:bg-white'
                }`}
              >
                <Minimize2 className="w-3 h-3 shrink-0" />
                <span>Fill Frame</span>
              </button>
            </div>
          );
        })()}

        {isUrlOpen && (
          <div className="flex flex-col sm:flex-row gap-2 p-2.5 bg-slate-50 border border-slate-200 rounded-xl">
            <input
              type="url"
              value={urlDrafts[key]}
              onChange={(e) => setUrlDrafts((prev) => ({ ...prev, [key]: e.target.value }))}
              placeholder="https://example.com/photo.jpg"
              className="flex-1 min-w-0 px-3 py-2 bg-white border border-slate-300 rounded-lg text-xs text-slate-900 focus:outline-none focus:border-[#0A5C36]"
            />
            <button
              type="button"
              disabled={isBusy}
              onClick={() => void handleSlotUrlSave(key)}
              className="min-h-[38px] px-3.5 py-2 bg-[#0A5C36] hover:bg-[#074227] disabled:opacity-50 text-white text-xs font-bold rounded-lg cursor-pointer shrink-0"
            >
              {savingSlot === key ? 'Saving...' : 'Save URL'}
            </button>
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="space-y-6">
      {onBack && (
        <button
          type="button"
          onClick={onBack}
          className="group inline-flex items-center gap-1.5 text-xs font-bold text-slate-600 hover:text-[#0A5C36] transition-colors bg-white px-3.5 py-2 min-h-[40px] rounded-lg border border-slate-200 shadow-xs cursor-pointer"
        >
          <ArrowLeft className="w-3.5 h-3.5 transition-transform group-hover:-translate-x-0.5 text-[#0A5C36]" />
          Back to Admin Dashboard
        </button>
      )}

      {/* Header Banner */}
      <div className="bg-[#0B2E22] text-white p-5 sm:p-6 rounded-2xl border border-[#174A38] shadow-md flex flex-col lg:flex-row justify-between items-start lg:items-center gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-[#D4AF37] text-xs font-bold uppercase tracking-wider">
            <ImageIcon className="w-4 h-4" /> Dynamic School Media Manager
          </div>
          <h1 className="font-display text-xl sm:text-2xl font-extrabold text-white tracking-tight">
            School Photos &amp; Media Management
          </h1>
          <p className="text-xs text-emerald-100 leading-relaxed max-w-2xl">
            Upload, replace, or remove your School Logo, Building Photo, Principal Portrait, and Campus Gallery photos here. All photos are saved dynamically in the database — nothing is stored in code.
          </p>
        </div>

        <div className="grid grid-cols-3 gap-2.5 w-full lg:w-auto shrink-0">
          <div className="bg-[rgba(255,255,255,0.10)] border border-[rgba(255,255,255,0.18)] rounded-xl px-3 py-2.5 text-center">
            <div className="text-lg font-mono font-black text-[#D4AF37] tabular-nums">
              {slotsFilled}/4
            </div>
            <div className="text-[10px] text-emerald-100 font-semibold uppercase tracking-wide">
              Main Slots
            </div>
          </div>
          <div className="bg-[rgba(255,255,255,0.10)] border border-[rgba(255,255,255,0.18)] rounded-xl px-3 py-2.5 text-center">
            <div className="text-lg font-mono font-black text-white tabular-nums">
              {gallery.length}
            </div>
            <div className="text-[10px] text-emerald-100 font-semibold uppercase tracking-wide">
              Gallery
            </div>
          </div>
          <div className="bg-[rgba(255,255,255,0.10)] border border-[rgba(255,255,255,0.18)] rounded-xl px-3 py-2.5 text-center">
            <div className="text-xs font-mono font-bold text-emerald-50 mt-1 truncate">
              {media.updatedAt || 'Ready'}
            </div>
            <div className="text-[10px] text-emerald-100 font-semibold uppercase tracking-wide mt-0.5">
              Updated
            </div>
          </div>
        </div>
      </div>

      {/* Status Message */}
      {statusMsg && (
        <div
          className={`flex items-start gap-2.5 px-4 py-3 rounded-xl border text-xs font-semibold ${
            statusMsg.type === 'success'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
              : 'bg-rose-50 border-rose-200 text-rose-900'
          }`}
        >
          {statusMsg.type === 'success' ? (
            <CheckCircle2 className="w-4 h-4 text-[#0A5C36] shrink-0 mt-0.5" />
          ) : (
            <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
          )}
          <span className="flex-1 leading-relaxed">{statusMsg.text}</span>
          <button
            type="button"
            onClick={() => setStatusMsg(null)}
            className="text-slate-500 hover:text-slate-800 cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Primary Branding Photo Slots */}
      <section className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
          <div>
            <h2 className="font-display text-lg font-extrabold text-slate-900 flex items-center gap-2">
              <Building2 className="w-5 h-5 text-[#0A5C36]" />
              Official Branding &amp; School Building Photos
            </h2>
            <p className="text-xs text-slate-600">
              Upload once and changes appear automatically for all visitors on mobile and desktop.
            </p>
          </div>
          <span className="inline-flex items-center gap-1.5 text-[11px] font-bold text-[#0A5C36] bg-emerald-50 border border-emerald-200 px-2.5 py-1 rounded-lg self-start sm:self-auto">
            <ShieldCheck className="w-3.5 h-3.5" /> Stored in Database Only
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4 sm:gap-6">
          {BRANDING_SLOTS.map((slot) => {
            const currentUrl = media[slot.key];
            return (
              <div
                key={slot.key}
                className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 shadow-xs flex flex-col justify-between gap-4"
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <h3 className="font-bold text-slate-900 text-sm">{slot.title}</h3>
                      <p className="text-[11px] text-[#0A5C36] font-semibold mt-0.5">
                        {slot.subtitle}
                      </p>
                    </div>
                    <span
                      className={`px-2 py-0.5 rounded text-[10px] font-bold shrink-0 ${
                        currentUrl
                          ? 'bg-emerald-100 text-[#0A5C36]'
                          : 'bg-slate-100 text-slate-600'
                      }`}
                    >
                      {currentUrl ? 'UPLOADED' : 'DEFAULT'}
                    </span>
                  </div>

                  <div
                    className={`w-full rounded-xl border border-slate-200 overflow-hidden flex items-center justify-center min-h-[168px] ${
                      slot.fitKey && media[slot.fitKey] === 'contain'
                        ? 'bg-[#072B1B]'
                        : 'bg-slate-50'
                    }`}
                  >
                    {currentUrl ? (
                      <img
                        src={currentUrl}
                        alt={slot.title}
                        className={`w-full ${slot.aspectClass} ${
                          slot.fitKey && media[slot.fitKey] === 'contain'
                            ? 'object-contain'
                            : slot.objectClass
                        }`}
                        referrerPolicy="no-referrer"
                      />
                    ) : (
                      <div className="p-6 text-center space-y-2">
                        <ImageIcon className="w-8 h-8 text-slate-300 mx-auto" />
                        <div className="text-xs font-semibold text-slate-500">
                          No custom photo uploaded yet
                        </div>
                        <div className="text-[11px] text-slate-400">
                          {slot.key === 'logoUrl'
                            ? 'Using built-in crest badge until uploaded.'
                            : slot.key === 'campusTourUrl' && media.heroBannerUrl
                            ? 'Currently reusing your Hero Banner photo.'
                            : 'Using default placeholder.'}
                        </div>
                      </div>
                    )}
                  </div>

                  <p className="text-[11px] text-slate-500 leading-relaxed">{slot.hint}</p>
                </div>

                <div className="space-y-2 pt-3 border-t border-slate-100">
                  {renderSlotControls(slot.key, slot.title, slot.uploadOptions, Boolean(currentUrl))}

                  {slot.key === 'heroBannerUrl' && currentUrl && (
                    <button
                      type="button"
                      disabled={savingSlot === 'campusTourUrl'}
                      onClick={() => void handleReuseHeroForCampusTour()}
                      className="w-full min-h-[38px] px-3 py-2 bg-emerald-50 hover:bg-emerald-100 text-[#0A5C36] border border-emerald-200 text-[11px] font-bold rounded-lg inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
                    >
                      <Copy className="w-3.5 h-3.5 shrink-0" />
                      <span>Use Same Photo for Campus Tour</span>
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Principal Portrait & Message Section */}
      <section className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-6 shadow-xs space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 pb-3">
          <div>
            <h2 className="font-display text-lg font-extrabold text-slate-900 flex items-center gap-2">
              <UserCircle2 className="w-5 h-5 text-[#0A5C36]" />
              Principal Portrait &amp; Message
            </h2>
            <p className="text-xs text-slate-600">
              Displayed live on the Home Page (when uploaded) and on the About Us page.
            </p>
          </div>
          <span
            className={`px-2.5 py-0.5 rounded text-[10px] font-bold self-start sm:self-auto ${
              media.principalPhotoUrl
                ? 'bg-emerald-100 text-[#0A5C36]'
                : 'bg-slate-100 text-slate-600'
            }`}
          >
            {media.principalPhotoUrl ? 'PORTRAIT UPLOADED' : 'NO PORTRAIT YET'}
          </span>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Portrait Slot */}
          <div className="lg:col-span-5 space-y-3">
            <div
              className={`w-full rounded-xl border border-slate-200 overflow-hidden flex items-center justify-center aspect-[4/3] ${
                media.principalPhotoFit === 'contain' ? 'bg-[#072B1B]' : 'bg-slate-50'
              }`}
            >
              {media.principalPhotoUrl ? (
                <img
                  src={media.principalPhotoUrl}
                  alt="Principal Portrait"
                  className={`w-full h-full ${
                    media.principalPhotoFit === 'contain'
                      ? 'object-contain'
                      : 'object-cover object-top'
                  }`}
                  referrerPolicy="no-referrer"
                />
              ) : (
                <div className="p-6 text-center space-y-2">
                  <UserCircle2 className="w-12 h-12 text-slate-300 mx-auto" />
                  <div className="text-xs font-semibold text-slate-500">
                    Upload Principal photo here
                  </div>
                  <div className="text-[11px] text-slate-400">
                    Best cropped to portrait or 4:3 framing.
                  </div>
                </div>
              )}
            </div>

            {renderSlotControls(
              'principalPhotoUrl',
              'Principal Portrait',
              PRINCIPAL_UPLOAD_OPTIONS,
              Boolean(media.principalPhotoUrl)
            )}
          </div>

          {/* Principal Text Details Form */}
          <form onSubmit={handleSavePrincipalDetails} className="lg:col-span-7 space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Principal Name
                </label>
                <input
                  type="text"
                  value={principalName}
                  onChange={(e) => {
                    setPrincipalName(e.target.value);
                    setPrincipalDirty(true);
                  }}
                  placeholder="Enter Principal's full name"
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs sm:text-sm text-slate-900 focus:bg-white focus:outline-none focus:border-[#0A5C36]"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Title / Designation
                </label>
                <input
                  type="text"
                  value={principalTitle}
                  onChange={(e) => {
                    setPrincipalTitle(e.target.value);
                    setPrincipalDirty(true);
                  }}
                  placeholder="e.g. Principal"
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs sm:text-sm text-slate-900 focus:bg-white focus:outline-none focus:border-[#0A5C36]"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Principal&apos;s Message
              </label>
              <textarea
                rows={5}
                value={principalMessage}
                onChange={(e) => {
                  setPrincipalMessage(e.target.value);
                  setPrincipalDirty(true);
                }}
                placeholder="Write a welcome message from the Principal (leave blank to use the default message on About Us)."
                className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs sm:text-sm text-slate-900 leading-relaxed focus:bg-white focus:outline-none focus:border-[#0A5C36]"
              />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
              <span className="text-[11px] text-slate-500">
                {principalDirty ? 'You have unsaved changes.' : 'Changes appear live once saved.'}
              </span>
              <button
                type="submit"
                disabled={savingPrincipal}
                className="min-h-[42px] px-5 py-2.5 bg-[#0A5C36] hover:bg-[#074227] disabled:opacity-50 text-white text-xs font-bold rounded-lg inline-flex items-center gap-1.5 cursor-pointer transition-colors"
              >
                <Save className="w-4 h-4" />
                <span>{savingPrincipal ? 'Saving...' : 'Save Principal Details'}</span>
              </button>
            </div>
          </form>
        </div>
      </section>

      {/* Campus Photo Gallery */}
      <section className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-6 shadow-xs space-y-5">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 border-b border-slate-100 pb-4">
          <div>
            <h2 className="font-display text-lg font-extrabold text-slate-900 flex items-center gap-2">
              <ImageIcon className="w-5 h-5 text-[#0A5C36]" />
              Campus Photo Gallery
            </h2>
            <p className="text-xs text-slate-600">
              Add multiple campus, lab, classroom, sports, or event photos to showcase on the Home and About pages.
            </p>
          </div>
          <button
            type="button"
            onClick={openAddGalleryModal}
            className="w-full sm:w-auto min-h-[42px] px-4 py-2.5 bg-[#D4AF37] hover:bg-[#C29B27] text-[#072B1B] font-extrabold text-xs rounded-lg shadow-xs inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors shrink-0"
          >
            <Plus className="w-4 h-4 stroke-[2.5]" />
            <span>Add Gallery Photo</span>
          </button>
        </div>

        {/* Category Filters */}
        {gallery.length > 0 && (
          <div className="flex flex-wrap gap-2">
            {(['All', ...CATEGORIES] as Array<'All' | CampusPhotoCategory>).map((cat) => {
              const count =
                cat === 'All'
                  ? gallery.length
                  : gallery.filter((g) => g.category === cat).length;
              const isActive = categoryFilter === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCategoryFilter(cat)}
                  className={`min-h-[36px] px-3 py-1.5 rounded-lg text-xs font-bold border transition-colors cursor-pointer ${
                    isActive
                      ? 'bg-[#0A5C36] text-white border-[#0A5C36]'
                      : 'bg-slate-50 text-slate-700 border-slate-200 hover:border-[#0A5C36]'
                  }`}
                >
                  {cat} ({count})
                </button>
              );
            })}
          </div>
        )}

        {filteredGallery.length === 0 ? (
          <div className="border-2 border-dashed border-slate-200 rounded-2xl p-8 sm:p-10 text-center space-y-3 bg-slate-50">
            <ImageIcon className="w-10 h-10 text-slate-300 mx-auto" />
            <div className="space-y-1">
              <h3 className="font-bold text-slate-700 text-sm">
                {gallery.length === 0
                  ? 'No gallery photos uploaded yet'
                  : `No photos in "${categoryFilter}"`}
              </h3>
              <p className="text-xs text-slate-500 max-w-md mx-auto">
                Click &ldquo;Add Gallery Photo&rdquo; to upload school photos directly from your phone or computer, or paste an image link.
              </p>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
            {filteredGallery.map((photo) => (
              <div
                key={photo.id}
                className="bg-white border border-slate-200 rounded-xl overflow-hidden shadow-xs flex flex-col justify-between"
              >
                <div>
                  <div
                    className={`aspect-video overflow-hidden ${
                      photo.fitMode === 'contain' ? 'bg-[#072B1B]' : 'bg-slate-100'
                    }`}
                  >
                    <img
                      src={photo.imageUrl}
                      alt={photo.title}
                      className={`w-full h-full ${
                        photo.fitMode === 'contain' ? 'object-contain' : 'object-cover'
                      }`}
                      referrerPolicy="no-referrer"
                    />
                  </div>
                  <div className="p-3.5 space-y-1.5">
                    <div className="flex items-center justify-between gap-2 text-[10px]">
                      <span className="font-bold uppercase tracking-wider text-[#0A5C36] bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded">
                        {photo.category}
                      </span>
                      <span className="font-mono text-slate-400">{photo.uploadedAt}</span>
                    </div>
                    <h3 className="font-bold text-slate-900 text-sm line-clamp-1">{photo.title}</h3>
                    {photo.caption && (
                      <p className="text-xs text-slate-600 line-clamp-2 leading-relaxed">
                        {photo.caption}
                      </p>
                    )}
                  </div>
                </div>
                <div className="px-3.5 py-2.5 border-t border-slate-100 flex flex-wrap items-center justify-end gap-1.5">
                  <button
                    type="button"
                    onClick={() =>
                      void handleToggleGalleryFit(
                        photo,
                        photo.fitMode === 'contain' ? 'cover' : 'contain'
                      )
                    }
                    className="min-h-[36px] px-2.5 py-1.5 bg-emerald-50 hover:bg-emerald-100 text-[#0A5C36] border border-emerald-200 text-xs font-bold rounded-lg inline-flex items-center gap-1 cursor-pointer"
                  >
                    {photo.fitMode === 'contain' ? (
                      <>
                        <Minimize2 className="w-3.5 h-3.5" /> Fill Frame
                      </>
                    ) : (
                      <>
                        <Maximize2 className="w-3.5 h-3.5" /> Full Pic
                      </>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => openEditGalleryModal(photo)}
                    className="min-h-[36px] px-2.5 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold rounded-lg inline-flex items-center gap-1 cursor-pointer"
                  >
                    <Edit className="w-3.5 h-3.5" /> Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeleteTarget({ kind: 'gallery', photo })}
                    className="min-h-[36px] px-2.5 py-1.5 bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-bold rounded-lg inline-flex items-center gap-1 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Add / Edit Gallery Photo Modal */}
      {galleryModalOpen && (
        <div className="fixed inset-0 z-50 bg-[rgba(15,23,42,0.62)] backdrop-blur-sm flex items-start sm:items-center justify-center p-3 sm:p-4 overflow-y-auto">
          <div className="my-auto bg-white rounded-2xl max-w-lg w-full max-h-[90vh] overflow-y-auto p-5 sm:p-6 space-y-4 shadow-2xl">
            <div className="flex justify-between items-center border-b border-slate-100 pb-3">
              <h3 className="font-bold text-slate-900 text-base">
                {editingPhoto ? 'Edit Gallery Photo' : 'Add Campus Gallery Photo'}
              </h3>
              <button
                type="button"
                onClick={() => setGalleryModalOpen(false)}
                className="text-slate-400 hover:text-slate-700 cursor-pointer p-1"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {galleryModalError && (
              <div className="bg-rose-50 border border-rose-200 text-rose-800 px-3 py-2 rounded-xl text-xs font-medium">
                {galleryModalError}
              </div>
            )}

            <form onSubmit={handleSaveGalleryPhoto} className="space-y-4">
              <div className="space-y-2">
                <label className="block text-xs font-bold text-slate-700">Photo *</label>
                <div
                  className={`aspect-video w-full rounded-xl border border-slate-200 overflow-hidden flex items-center justify-center ${
                    galleryFitMode === 'contain' ? 'bg-[#072B1B]' : 'bg-slate-50'
                  }`}
                >
                  {galleryImageUrl ? (
                    <img
                      src={galleryImageUrl}
                      alt="Preview"
                      className={`w-full h-full ${
                        galleryFitMode === 'contain' ? 'object-contain' : 'object-cover'
                      }`}
                      referrerPolicy="no-referrer"
                    />
                  ) : (
                    <div className="text-center p-4 space-y-1">
                      <ImageIcon className="w-8 h-8 text-slate-300 mx-auto" />
                      <div className="text-xs text-slate-500">Preview will appear here</div>
                    </div>
                  )}
                </div>

                <label
                  className={`w-full min-h-[42px] px-4 py-2 bg-[#0A5C36] hover:bg-[#074227] text-white text-xs font-bold rounded-lg flex items-center justify-center gap-1.5 cursor-pointer transition-colors ${
                    galleryUploading ? 'opacity-60 pointer-events-none' : ''
                  }`}
                >
                  <Upload className="w-4 h-4" />
                  <span>{galleryUploading ? 'Uploading...' : 'Upload Photo File'}</span>
                  <input
                    type="file"
                    accept="image/*"
                    disabled={galleryUploading}
                    onChange={(e) => void handleGalleryFileUpload(e)}
                    className="hidden"
                  />
                </label>

                {galleryImageUrl && (
                  <div className="flex items-center gap-1.5 p-1 bg-slate-100 rounded-lg border border-slate-200">
                    <button
                      type="button"
                      onClick={() => setGalleryFitMode('contain')}
                      className={`flex-1 min-h-[34px] px-2 py-1 rounded text-[11px] font-bold flex items-center justify-center gap-1 cursor-pointer ${
                        galleryFitMode === 'contain'
                          ? 'bg-[#0A5C36] text-white shadow-xs'
                          : 'text-slate-600 hover:bg-white'
                      }`}
                    >
                      <Maximize2 className="w-3 h-3" />
                      <span>Auto Adjust Full Pic</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setGalleryFitMode('cover')}
                      className={`flex-1 min-h-[34px] px-2 py-1 rounded text-[11px] font-bold flex items-center justify-center gap-1 cursor-pointer ${
                        galleryFitMode === 'cover'
                          ? 'bg-[#0A5C36] text-white shadow-xs'
                          : 'text-slate-600 hover:bg-white'
                      }`}
                    >
                      <Minimize2 className="w-3 h-3" />
                      <span>Fill Frame</span>
                    </button>
                  </div>
                )}

                <div>
                  <span className="text-[11px] text-slate-500 font-semibold block mb-1">
                    Or paste an external image URL:
                  </span>
                  <input
                    type="url"
                    value={galleryImageUrl.startsWith('data:') ? '' : galleryImageUrl}
                    onChange={(e) => setGalleryImageUrl(e.target.value)}
                    placeholder="https://example.com/campus-photo.jpg"
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs focus:bg-white focus:outline-none focus:border-[#0A5C36]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Title *</label>
                  <input
                    type="text"
                    required
                    value={galleryTitle}
                    onChange={(e) => setGalleryTitle(e.target.value)}
                    placeholder="e.g. Main School Courtyard"
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs focus:bg-white focus:outline-none focus:border-[#0A5C36]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Category</label>
                  <select
                    value={galleryCategory}
                    onChange={(e) => setGalleryCategory(e.target.value as CampusPhotoCategory)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs font-bold focus:bg-white focus:outline-none focus:border-[#0A5C36]"
                  >
                    {CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Caption (Optional)
                </label>
                <textarea
                  rows={2}
                  value={galleryCaption}
                  onChange={(e) => setGalleryCaption(e.target.value)}
                  placeholder="Short description shown under the photo..."
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs focus:bg-white focus:outline-none focus:border-[#0A5C36]"
                />
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setGalleryModalOpen(false)}
                  className="min-h-[40px] px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold rounded-lg cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={galleryUploading || gallerySaving}
                  className="min-h-[40px] px-5 py-2 bg-[#0A5C36] hover:bg-[#074227] disabled:opacity-50 text-white text-xs font-bold rounded-lg cursor-pointer"
                >
                  {gallerySaving
                    ? 'Saving...'
                    : editingPhoto
                    ? 'Save Changes'
                    : 'Add to Gallery'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Confirm Remove / Delete Modal */}
      {deleteTarget && (
        <div className="fixed inset-0 z-50 bg-[rgba(15,23,42,0.62)] backdrop-blur-sm flex items-start sm:items-center justify-center p-3 sm:p-4 overflow-y-auto">
          <div className="my-auto bg-white border border-rose-200 rounded-2xl max-w-md w-full max-h-[90vh] overflow-y-auto p-5 sm:p-6 space-y-5 shadow-2xl">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-xl bg-rose-50 border border-rose-200 flex items-center justify-center text-rose-600 shrink-0">
                <ShieldAlert className="w-5 h-5" />
              </div>
              <div className="space-y-1">
                <h3 className="font-bold text-base text-slate-900">
                  {deleteTarget.kind === 'slot' ? 'Remove Photo?' : 'Delete Gallery Photo?'}
                </h3>
                <p className="text-xs text-slate-600 leading-relaxed">
                  {deleteTarget.kind === 'slot' ? (
                    <>
                      Remove the uploaded <strong>{deleteTarget.label}</strong>? The website will fall back to the default placeholder until you upload a new one.
                    </>
                  ) : (
                    <>
                      Delete <strong>{deleteTarget.photo.title}</strong> from the Campus Photo Gallery?
                    </>
                  )}
                </p>
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
              <button
                type="button"
                disabled={deleting}
                onClick={() => setDeleteTarget(null)}
                className="min-h-[40px] px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs rounded-lg cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={deleting}
                onClick={() => void handleConfirmDelete()}
                className="min-h-[40px] px-4 py-2 bg-rose-600 hover:bg-rose-700 disabled:opacity-50 text-white font-bold text-xs rounded-lg shadow cursor-pointer"
              >
                {deleting ? 'Removing...' : 'Confirm Remove'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
