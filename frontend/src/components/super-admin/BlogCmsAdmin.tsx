'use client';

import React, { useEffect, useRef, useState } from 'react';
import { BookOpen, CalendarClock, Code2, ImagePlus, Plus, Trash2, Edit3, Megaphone, Eye, LayoutGrid, FileText, X } from 'lucide-react';
import { api } from '@/lib/api';
import { DataActionsBar } from '../DataActionsBar';
import { PortalLoadingLogo } from '../PortalLoadingLogo';
import { ImageUploadField } from '../ImageUploadField';
import { ChangeHistoryRevertPanel } from '../shared/ChangeHistoryRevertPanel';

export function BlogCmsAdmin() {
  const [blogs, setBlogs] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [editingSlug, setEditingSlug] = useState<string | null>(null);
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('Engineering');
  const [snippet, setSnippet] = useState('');
  const [imageUrl, setImageUrl] = useState('');
  const [bannerUrl, setBannerUrl] = useState('');
  const [tagsText, setTagsText] = useState('');
  const [relatedSlugsText, setRelatedSlugsText] = useState('');
  const [internalLinksText, setInternalLinksText] = useState('');
  const [externalLinksText, setExternalLinksText] = useState('');
  const [author, setAuthor] = useState('AdmissionQuest Editorial Team');
  const [readTime, setReadTime] = useState('4 min read');
  const [scheduledPublishAt, setScheduledPublishAt] = useState('');
  const [isActive, setIsActive] = useState(true);
  const [htmlImportOpen, setHtmlImportOpen] = useState(false);
  const [rawHtmlInput, setRawHtmlInput] = useState('');
  const [bannerOpen, setBannerOpen] = useState(false);
  const [bannerTitle, setBannerTitle] = useState('Get Free Admission Counselling 2026–27');
  const [bannerDesc, setBannerDesc] = useState('Compare verified fees, cutoffs & scholarships across top campuses.');
  const [bannerBtnText, setBannerBtnText] = useState('Talk to a Counsellor');
  const [bannerBtnLink, setBannerBtnLink] = useState('/counselling');
  const [bannerImg, setBannerImg] = useState('');
  const [gridOpen, setGridOpen] = useState(false);
  const [gridImg1, setGridImg1] = useState('');
  const [gridImg2, setGridImg2] = useState('');
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');
  const [saving, setSaving] = useState(false);
  const [previewTab, setPreviewTab] = useState<'card' | 'page'>('card');
  const [contentPreviewHtml, setContentPreviewHtml] = useState('<p>Start writing your AdmissionQuest blog article here...</p>');

  const editorRef = useRef<HTMLDivElement>(null);
  const inlineImgInputRef = useRef<HTMLInputElement>(null);

  const syncPreview = () => {
    if (editorRef.current) {
      setContentPreviewHtml(editorRef.current.innerHTML);
    }
  };

  const load = async () => {
    setLoading(true);
    try {
      const res = await api.get('/sections/blogs/');
      setBlogs(Array.isArray(res.data) ? res.data : res.data?.results || []);
    } catch {
      setBlogs([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const applyFormat = (cmd: string, val?: string) => {
    editorRef.current?.focus();
    try {
      document.execCommand(cmd, false, val);
    } catch {
      // fallback
    }
    syncPreview();
  };

  const handleInlineImageFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const fd = new FormData();
      fd.append('file', file);
      const res = await api.post('/sections/upload-media/', fd, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      if (res.data?.url) {
        applyFormat(
          'insertHTML',
          `<figure style="margin:16px 0;"><img src="${res.data.url}" alt="Blog image" style="max-width:100%;border-radius:12px;" /></figure><p><br/></p>`
        );
      }
    } catch (error: any) {
      setErr(error?.response?.data?.error || 'Image upload failed.');
    } finally {
      if (inlineImgInputRef.current) inlineImgInputRef.current.value = '';
    }
  };

  const insertBannerBlock = () => {
    const html = `
      <div style="margin:24px 0;padding:20px 24px;border-radius:16px;background:linear-gradient(135deg,#071e4b,#1d4ed8);color:#ffffff;border:1px solid rgba(125,211,252,0.4);">
        ${bannerImg ? `<img src="${bannerImg}" alt="Banner" style="max-height:140px;width:100%;object-fit:cover;border-radius:10px;margin-bottom:12px;" />` : ''}
        <h3 style="margin:0 0 6px;font-size:1.2rem;font-weight:800;color:#ffffff;">${bannerTitle}</h3>
        <p style="margin:0 0 12px;font-size:0.9rem;color:#dbeafe;">${bannerDesc}</p>
        <a href="${bannerBtnLink}" style="display:inline-block;padding:8px 16px;border-radius:10px;background:#38bdf8;color:#04112c;font-weight:700;font-size:0.85rem;text-decoration:none;">${bannerBtnText} &rarr;</a>
      </div><p><br/></p>
    `;
    if (editorRef.current) {
      editorRef.current.innerHTML = `${editorRef.current.innerHTML}${html}`;
      syncPreview();
    }
    setBannerOpen(false);
  };

  const applyHtmlImport = () => {
    if (editorRef.current && rawHtmlInput.trim()) {
      editorRef.current.innerHTML = rawHtmlInput;
      syncPreview();
    }
    setHtmlImportOpen(false);
    setRawHtmlInput('');
  };

  const resetForm = () => {
    setEditingSlug(null);
    setTitle('');
    setCategory('Engineering');
    setSnippet('');
    setImageUrl('');
    setBannerUrl('');
    setTagsText('');
    setRelatedSlugsText('');
    setInternalLinksText('');
    setExternalLinksText('');
    setAuthor('AdmissionQuest Editorial Team');
    setReadTime('4 min read');
    setScheduledPublishAt('');
    setIsActive(true);
    const defaultHtml = '<p>Write your article here...</p>';
    if (editorRef.current) editorRef.current.innerHTML = defaultHtml;
    setContentPreviewHtml(defaultHtml);
  };

  const startEdit = (b: any) => {
    setEditingSlug(b.slug);
    setTitle(b.title || '');
    setCategory(b.category || 'Engineering');
    setSnippet(b.snippet || '');
    setImageUrl(b.image_url || b.image || '');
    setBannerUrl(b.banner_url || '');
    setTagsText(Array.isArray(b.tags) ? b.tags.join(', ') : '');
    setRelatedSlugsText(Array.isArray(b.related_slugs) ? b.related_slugs.join(', ') : '');
    setInternalLinksText(Array.isArray(b.internal_links) ? b.internal_links.map((x: any) => `${x.label || ''}|${x.url || x}`).join('\n') : '');
    setExternalLinksText(Array.isArray(b.external_links) ? b.external_links.map((x: any) => `${x.label || ''}|${x.url || x}`).join('\n') : '');
    setAuthor(b.author || 'AdmissionQuest Editorial Team');
    setReadTime(b.read_time || '4 min read');
    setScheduledPublishAt(b.scheduled_publish_at ? b.scheduled_publish_at.slice(0, 16) : '');
    setIsActive(b.is_active !== false);
    const loadedHtml = b.content || `<p>${b.snippet || ''}</p>`;
    if (editorRef.current) editorRef.current.innerHTML = loadedHtml;
    setContentPreviewHtml(loadedHtml);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setMsg('');
    setErr('');
    setSaving(true);
    try {
      const contentHtml = editorRef.current?.innerHTML || `<p>${snippet}</p>`;
      const parseLinks = (raw: string) =>
        raw.split('\n').map((l) => l.trim()).filter(Boolean).map((l) => {
          const [lbl, url] = l.includes('|') ? l.split('|') : [l, l];
          return { label: lbl.trim(), url: (url || lbl).trim() };
        });
      const payload: any = {
        title: title.trim(),
        category,
        snippet: snippet.trim(),
        content: contentHtml,
        image_url: imageUrl.trim(),
        banner_url: bannerUrl.trim(),
        tags: tagsText.split(',').map((t) => t.trim()).filter(Boolean),
        related_slugs: relatedSlugsText.split(',').map((t) => t.trim()).filter(Boolean),
        internal_links: parseLinks(internalLinksText),
        external_links: parseLinks(externalLinksText),
        author: author.trim(),
        read_time: readTime.trim(),
        is_active: isActive,
        scheduled_publish_at: scheduledPublishAt ? new Date(scheduledPublishAt).toISOString() : null,
      };
      if (editingSlug) {
        await api.patch(`/sections/blogs/${encodeURIComponent(editingSlug)}/`, payload);
        setMsg('Blog updated successfully!');
      } else {
        await api.post('/sections/blogs/', payload);
        setMsg(
          scheduledPublishAt
            ? `Blog scheduled to publish at ${new Date(scheduledPublishAt).toLocaleString()}!`
            : 'Blog published live!'
        );
      }
      resetForm();
      load();
    } catch (e: any) {
      setErr(e?.response?.data?.detail || JSON.stringify(e?.response?.data || 'Could not save blog.'));
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (slug: string, t: string) => {
    if (!confirm(`Delete blog "${t}"?`)) return;
    await api.delete(`/sections/blogs/${encodeURIComponent(slug)}/`);
    setMsg(`Deleted "${t}".`);
    load();
  };

  return (
    <div className="space-y-4">
      <style>{`
        .aq-blog-editor h1 { font-size: 1.85rem; font-weight: 800; line-height: 1.25; margin: 12px 0 8px; color: #0f172a; }
        .aq-blog-editor h2 { font-size: 1.4rem; font-weight: 700; line-height: 1.3; margin: 10px 0 6px; color: #1e293b; }
        .aq-blog-editor h3 { font-size: 1.12rem; font-weight: 700; line-height: 1.35; margin: 8px 0 4px; color: #1e3a8a; }
        .aq-blog-editor p { font-size: 0.92rem; line-height: 1.65; margin: 6px 0; color: #334155; }
        .aq-blog-editor ul { list-style: disc; padding-left: 22px; margin: 8px 0; }
      `}</style>

      <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <BookOpen className="w-4 h-4 text-blue-600" /> {editingSlug ? 'Edit Blog Article' : 'Create / Schedule New Blog'}
            </h2>
            <p className="text-xs text-slate-500">
              Select text and click H1, H2, H3, or Paragraph; upload JPG/PNG images; insert promo banners; or schedule publish time.
            </p>
          </div>
          {editingSlug && (
            <button type="button" onClick={resetForm} className="px-3 py-1.5 rounded-lg bg-slate-100 text-xs font-semibold">
              + New Blog
            </button>
          )}
        </div>

        {msg && <div className="p-2.5 rounded-xl bg-emerald-50 text-emerald-700 text-xs font-semibold">{msg}</div>}
        {err && <div className="p-2.5 rounded-xl bg-rose-50 text-rose-700 text-xs font-semibold">{err}</div>}

        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <div className="md:col-span-2">
              <label className="block text-[11px] font-semibold text-slate-700 mb-1">Blog Title *</label>
              <input
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Enter blog headline"
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-700 mb-1">Category</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs bg-white"
              >
                <option value="Engineering">Engineering</option>
                <option value="Management">Management</option>
                <option value="Boarding Schools">Boarding Schools</option>
                <option value="Admissions">Admissions</option>
                <option value="Scholarships">Scholarships</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3 items-start">
            <div className="space-y-2">
              <ImageUploadField label="Card Cover Image (Shown on Blog Card)" value={imageUrl} onChange={setImageUrl} />
              <p className="text-[11px] text-slate-500">Shown on the /blogs listing card before clicking.</p>
              {imageUrl ? (
                <div className="relative rounded-xl overflow-hidden border border-slate-200 bg-slate-50 h-28">
                  <img src={imageUrl} alt="Cover preview" className="w-full h-full object-cover" />
                  <span className="absolute top-2 left-2 px-2 py-0.5 rounded-md bg-slate-900/75 text-white text-[10px] font-semibold">
                    Card Image
                  </span>
                  <button
                    type="button"
                    onClick={() => setImageUrl('')}
                    className="absolute top-2 right-2 p-1 rounded-md bg-white/90 hover:bg-rose-50 text-rose-600 shadow-sm cursor-pointer"
                    title="Remove Cover Image"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              ) : (
                <div className="h-20 rounded-xl border border-dashed border-slate-300 bg-slate-50/70 flex items-center justify-center text-[11px] text-slate-400">
                  Uploaded Cover Image will appear here
                </div>
              )}
            </div>

            <div className="space-y-2">
              <ImageUploadField label="Top Banner Image (Shown When Clicked)" value={bannerUrl} onChange={setBannerUrl} />
              <p className="text-[11px] text-slate-500">Shown as the wide banner inside the opened blog (uses Cover Image if empty).</p>
              {bannerUrl ? (
                <div className="relative rounded-xl overflow-hidden border border-slate-200 bg-slate-50 h-28">
                  <img src={bannerUrl} alt="Banner preview" className="w-full h-full object-cover" />
                  <span className="absolute top-2 left-2 px-2 py-0.5 rounded-md bg-blue-700/85 text-white text-[10px] font-semibold">
                    Blog Top Banner
                  </span>
                  <button
                    type="button"
                    onClick={() => setBannerUrl('')}
                    className="absolute top-2 right-2 p-1 rounded-md bg-white/90 hover:bg-rose-50 text-rose-600 shadow-sm cursor-pointer"
                    title="Remove Banner Image"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              ) : (
                <div className="h-20 rounded-xl border border-dashed border-slate-300 bg-slate-50/70 flex items-center justify-center text-[11px] text-slate-400 text-center px-3">
                  Optional: Uploaded Banner Image will appear here
                </div>
              )}
            </div>

            <div className="space-y-2">
              <div>
                <label className="block text-[11px] font-semibold text-slate-700 mb-1">Tags (comma-separated)</label>
                <input
                  value={tagsText}
                  onChange={(e) => setTagsText(e.target.value)}
                  placeholder="admissions, jee, scholarships"
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-700 mb-1">Related Post Slugs (comma-separated)</label>
                <input
                  value={relatedSlugsText}
                  onChange={(e) => setRelatedSlugsText(e.target.value)}
                  placeholder="top-engineering-colleges, neet-guide"
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs"
                />
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] font-semibold text-slate-700 mb-1">Internal Links (one per line: Label|/path)</label>
              <textarea
                rows={2}
                value={internalLinksText}
                onChange={(e) => setInternalLinksText(e.target.value)}
                placeholder="Explore Colleges|/colleges"
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-700 mb-1">External Links (one per line: Label|https://...)</label>
              <textarea
                rows={2}
                value={externalLinksText}
                onChange={(e) => setExternalLinksText(e.target.value)}
                placeholder="Official NTA Portal|https://nta.ac.in"
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 items-start">
            <div>
              <label className="block text-[11px] font-semibold text-slate-700 mb-1">Author Name</label>
              <input
                value={author}
                onChange={(e) => setAuthor(e.target.value)}
                placeholder="Author Name"
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-700 mb-1">Schedule Publish Timer (Optional)</label>
              <div className="flex items-center gap-2">
                <CalendarClock className="w-4 h-4 text-blue-600 shrink-0" />
                <input
                  type="datetime-local"
                  value={scheduledPublishAt}
                  onChange={(e) => setScheduledPublishAt(e.target.value)}
                  className="flex-1 px-2.5 py-2 rounded-xl border border-slate-300 text-xs"
                />
              </div>
            </div>
          </div>

          <div>
            <label className="block text-[11px] font-semibold text-slate-700 mb-1">Short Summary / Snippet</label>
            <input
              value={snippet}
              onChange={(e) => setSnippet(e.target.value)}
              placeholder="Short 1-2 line summary shown on blog cards"
              className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs"
            />
          </div>

          {/* Visual Formatting Toolbar */}
          <div className="rounded-xl border border-slate-300 overflow-hidden">
            <div className="flex flex-wrap items-center gap-1.5 px-3 py-2 bg-slate-50 border-b border-slate-200">
              <button type="button" onMouseDown={(e) => { e.preventDefault(); applyFormat('formatBlock', '<h1>'); }} className="px-2.5 py-1 rounded-lg bg-white hover:bg-blue-50 border border-slate-300 text-xs font-extrabold text-slate-900 cursor-pointer">
                H1 Big
              </button>
              <button type="button" onMouseDown={(e) => { e.preventDefault(); applyFormat('formatBlock', '<h2>'); }} className="px-2.5 py-1 rounded-lg bg-white hover:bg-blue-50 border border-slate-300 text-xs font-bold text-slate-800 cursor-pointer">
                H2 Heading
              </button>
              <button type="button" onMouseDown={(e) => { e.preventDefault(); applyFormat('formatBlock', '<h3>'); }} className="px-2.5 py-1 rounded-lg bg-white hover:bg-blue-50 border border-slate-300 text-xs font-semibold text-blue-900 cursor-pointer">
                H3 Subhead
              </button>
              <button type="button" onMouseDown={(e) => { e.preventDefault(); applyFormat('formatBlock', '<p>'); }} className="px-2.5 py-1 rounded-lg bg-white hover:bg-blue-50 border border-slate-300 text-xs text-slate-700 cursor-pointer">
                Paragraph
              </button>
              <select
                aria-label="Font family"
                defaultValue=""
                onChange={(e) => {
                  if (e.target.value) applyFormat('fontName', e.target.value);
                  e.target.value = '';
                }}
                className="px-2 py-1 rounded-lg bg-white border border-slate-300 text-xs text-slate-700 cursor-pointer"
              >
                <option value="" disabled>Font Style</option>
                <option value="Inter, system-ui, sans-serif">Clean Sans</option>
                <option value="Georgia, serif">Classic Serif (Georgia)</option>
                <option value="Playfair Display, Georgia, serif">Editorial (Playfair)</option>
                <option value="Merriweather, Georgia, serif">Reading (Merriweather)</option>
                <option value="Poppins, sans-serif">Modern (Poppins)</option>
                <option value="monospace">Monospace</option>
              </select>
              <select
                aria-label="Text size"
                defaultValue=""
                onChange={(e) => {
                  if (e.target.value) applyFormat('fontSize', e.target.value);
                  e.target.value = '';
                }}
                className="px-2 py-1 rounded-lg bg-white border border-slate-300 text-xs text-slate-700 cursor-pointer"
              >
                <option value="" disabled>Text Size</option>
                <option value="2">Small</option>
                <option value="3">Normal</option>
                <option value="4">Medium</option>
                <option value="5">Large</option>
                <option value="6">Extra Large</option>
              </select>
              <button type="button" onMouseDown={(e) => { e.preventDefault(); applyFormat('undo'); }} className="px-2.5 py-1 rounded-lg bg-white hover:bg-slate-100 border border-slate-300 text-xs font-semibold text-slate-700 cursor-pointer" title="Undo">↩ Undo</button>
              <button type="button" onMouseDown={(e) => { e.preventDefault(); applyFormat('redo'); }} className="px-2.5 py-1 rounded-lg bg-white hover:bg-slate-100 border border-slate-300 text-xs font-semibold text-slate-700 cursor-pointer" title="Redo">↪ Redo</button>
              <button type="button" onMouseDown={(e) => { e.preventDefault(); applyFormat('bold'); }} className="px-2.5 py-1 rounded-lg bg-white border border-slate-300 text-xs font-bold cursor-pointer">B</button>
              <button type="button" onMouseDown={(e) => { e.preventDefault(); applyFormat('italic'); }} className="px-2.5 py-1 rounded-lg bg-white border border-slate-300 text-xs italic cursor-pointer">I</button>
              <button type="button" onMouseDown={(e) => { e.preventDefault(); applyFormat('superscript'); }} className="px-2 py-1 rounded-lg bg-white border border-slate-300 text-xs cursor-pointer" title="Superscript">x²</button>
              <button type="button" onMouseDown={(e) => { e.preventDefault(); applyFormat('subscript'); }} className="px-2 py-1 rounded-lg bg-white border border-slate-300 text-xs cursor-pointer" title="Subscript">x₂</button>
              <button type="button" onMouseDown={(e) => { e.preventDefault(); applyFormat('insertUnorderedList'); }} className="px-2.5 py-1 rounded-lg bg-white border border-slate-300 text-xs cursor-pointer">• List</button>
              <button
                type="button"
                onClick={() => setGridOpen((v) => !v)}
                className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 border border-slate-300 text-xs font-semibold text-slate-700 cursor-pointer"
              >
                ⊞ 2-Col Grid
              </button>
              <button
                type="button"
                onClick={() => {
                  if (!editorRef.current) return;
                  const imgs = editorRef.current.querySelectorAll('figure, img, .post-gallery');
                  if (imgs.length > 0) {
                    imgs[imgs.length - 1].remove();
                    syncPreview();
                  }
                }}
                className="px-2.5 py-1 rounded-lg bg-rose-50 hover:bg-rose-100 border border-rose-200 text-xs font-semibold text-rose-700 cursor-pointer"
              >
                ✕ Remove Last Image
              </button>

              <input
                ref={inlineImgInputRef}
                type="file"
                accept="image/png,image/jpeg,image/jpg,image/webp,image/gif"
                onChange={handleInlineImageFile}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => inlineImgInputRef.current?.click()}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-blue-50 border border-blue-200 text-xs font-semibold text-blue-700 cursor-pointer"
              >
                <ImagePlus className="w-3.5 h-3.5" /> Upload Image (JPG/PNG)
              </button>

              <button
                type="button"
                onClick={() => setBannerOpen((v) => !v)}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-teal-50 border border-teal-200 text-xs font-semibold text-teal-800 cursor-pointer"
              >
                <Megaphone className="w-3.5 h-3.5" /> + Insert Banner After Content
              </button>

              <button
                type="button"
                onClick={() => {
                  if (!htmlImportOpen && editorRef.current) {
                    setRawHtmlInput(editorRef.current.innerHTML);
                  } else if (htmlImportOpen && editorRef.current) {
                    editorRef.current.innerHTML = rawHtmlInput;
                  }
                  setHtmlImportOpen((v) => !v);
                }}
                className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border text-xs font-semibold cursor-pointer ${
                  htmlImportOpen ? 'bg-[#0f1e3d] border-[#0f1e3d] text-white' : 'bg-indigo-50 border-indigo-200 text-indigo-700'
                }`}
              >
                <Code2 className="w-3.5 h-3.5" /> {htmlImportOpen ? '👁 Visual Mode' : '</> HTML Mode'}
              </button>
            </div>

            {gridOpen && (
              <div className="p-3 bg-blue-50/70 border-b border-blue-200 space-y-2.5">
                <div className="text-xs font-bold text-blue-900">Insert 2-Column Photo Grid (Drag &amp; Drop or Upload)</div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <ImageUploadField label="Left Photo" value={gridImg1} onChange={setGridImg1} />
                  <ImageUploadField label="Right Photo" value={gridImg2} onChange={setGridImg2} />
                </div>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      if (!gridImg1 && !gridImg2) return;
                      const html = `<div class="post-gallery cols-2" style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px;margin:14px 0;">${
                        gridImg1 ? `<img src="${gridImg1}" alt="Gallery 1" style="width:100%;height:200px;object-fit:cover;border-radius:12px;" />` : ''
                      }${
                        gridImg2 ? `<img src="${gridImg2}" alt="Gallery 2" style="width:100%;height:200px;object-fit:cover;border-radius:12px;" />` : ''
                      }</div><p><br/></p>`;
                      if (editorRef.current) {
                        editorRef.current.innerHTML = `${editorRef.current.innerHTML}${html}`;
                        syncPreview();
                      }
                      setGridImg1('');
                      setGridImg2('');
                      setGridOpen(false);
                    }}
                    className="px-4 py-1.5 rounded-lg bg-blue-600 text-white text-xs font-semibold cursor-pointer"
                  >
                    Insert Photo Grid Into Article
                  </button>
                  <button type="button" onClick={() => setGridOpen(false)} className="px-3 py-1.5 rounded-lg border border-slate-300 text-xs">Cancel</button>
                </div>
              </div>
            )}

            {bannerOpen && (
              <div className="p-3 bg-teal-50/60 border-b border-teal-200 space-y-2.5">
                <div className="text-xs font-bold text-teal-900">Insert Promotional / Counselling Banner After Content</div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <input value={bannerTitle} onChange={(e) => setBannerTitle(e.target.value)} placeholder="Banner Title" className="px-3 py-1.5 rounded-lg border border-teal-200 text-xs bg-white" />
                  <input value={bannerDesc} onChange={(e) => setBannerDesc(e.target.value)} placeholder="Banner Description" className="px-3 py-1.5 rounded-lg border border-teal-200 text-xs bg-white" />
                  <input value={bannerBtnText} onChange={(e) => setBannerBtnText(e.target.value)} placeholder="Button Text" className="px-3 py-1.5 rounded-lg border border-teal-200 text-xs bg-white" />
                  <input value={bannerBtnLink} onChange={(e) => setBannerBtnLink(e.target.value)} placeholder="Button Link (e.g. /counselling)" className="px-3 py-1.5 rounded-lg border border-teal-200 text-xs bg-white" />
                </div>
                <ImageUploadField label="Banner Image (Optional)" value={bannerImg} onChange={setBannerImg} />
                <button type="button" onClick={insertBannerBlock} className="px-4 py-1.5 rounded-lg bg-teal-700 text-white text-xs font-semibold cursor-pointer">
                  Insert Banner Into Article
                </button>
              </div>
            )}

            {htmlImportOpen && (
              <div className="p-3 bg-indigo-50/50 border-b border-indigo-200 space-y-2">
                <textarea
                  rows={4}
                  value={rawHtmlInput}
                  onChange={(e) => setRawHtmlInput(e.target.value)}
                  placeholder="Paste HTML content here to import into the visual editor..."
                  className="w-full p-2.5 rounded-lg border border-indigo-200 text-xs font-mono bg-white"
                />
                <button type="button" onClick={applyHtmlImport} className="px-3 py-1.5 rounded-lg bg-indigo-600 text-white text-xs font-semibold">
                  Apply Imported HTML
                </button>
              </div>
            )}

            <div
              ref={editorRef}
              contentEditable
              suppressContentEditableWarning
              onInput={syncPreview}
              className="aq-blog-editor min-h-[220px] p-4 bg-white focus:outline-none"
            >
              <p>Start writing your AdmissionQuest blog article here...</p>
            </div>
          </div>

          {/* Simple Live Preview: Card View & Opened Blog View */}
          <div className="rounded-2xl border border-slate-200 bg-slate-50/80 p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Eye className="w-4 h-4 text-blue-600" />
                <span className="text-xs font-bold text-slate-900">Live Preview — How It Will Look on Website</span>
              </div>
              <div className="inline-flex rounded-xl bg-white border border-slate-200 p-1 gap-1">
                <button
                  type="button"
                  onClick={() => setPreviewTab('card')}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer transition ${
                    previewTab === 'card' ? 'bg-[#0f1e3d] text-white shadow-sm' : 'text-slate-600 hover:bg-slate-100'
                  }`}
                >
                  <LayoutGrid className="w-3.5 h-3.5" /> 1. Blog Card (Before Click)
                </button>
                <button
                  type="button"
                  onClick={() => setPreviewTab('page')}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer transition ${
                    previewTab === 'page' ? 'bg-[#0f1e3d] text-white shadow-sm' : 'text-slate-600 hover:bg-slate-100'
                  }`}
                >
                  <FileText className="w-3.5 h-3.5" /> 2. Opened Blog Page (After Click)
                </button>
              </div>
            </div>

            {previewTab === 'card' ? (
              <div className="max-w-sm bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm">
                <div className="h-44 bg-slate-100 relative overflow-hidden">
                  {imageUrl ? (
                    <img src={imageUrl} alt="Card cover preview" className="w-full h-full object-cover" />
                  ) : (
                    <div className="w-full h-full flex flex-col items-center justify-center text-slate-400 text-xs gap-1">
                      <ImagePlus className="w-6 h-6 text-slate-300" />
                      <span>Upload Cover Image to see card thumbnail</span>
                    </div>
                  )}
                  <span className="absolute top-3 left-3 px-2.5 py-1 rounded-full bg-white/95 text-[#1d4ed8] text-[10px] font-bold shadow-sm">
                    {category || 'Engineering'}
                  </span>
                </div>
                <div className="p-4 space-y-2">
                  <h3 className="font-bold text-slate-900 text-sm line-clamp-2">
                    {title.trim() || 'Your Blog Headline Will Appear Here'}
                  </h3>
                  <p className="text-xs text-slate-600 line-clamp-2">
                    {snippet.trim() || 'Your short 1-2 line summary shown on the blog listing card...'}
                  </p>
                  <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-500">
                    <span>{author.trim() || 'AdmissionQuest Editorial Team'}</span>
                    <span className="font-bold text-blue-600">Read Article &rarr;</span>
                  </div>
                </div>
              </div>
            ) : (
              <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm">
                <div className="relative bg-slate-100">
                  {bannerUrl || imageUrl ? (
                    <div className="relative">
                      <img
                        src={bannerUrl || imageUrl}
                        alt="Blog banner preview"
                        className="w-full max-h-64 object-cover border-b border-slate-200"
                      />
                      <span className="absolute top-3 left-3 px-2.5 py-1 rounded-md bg-slate-900/75 text-white text-[10px] font-semibold">
                        {bannerUrl ? 'Showing: Hero Banner Image' : 'Showing: Cover Image (Fallback — no Banner uploaded)'}
                      </span>
                    </div>
                  ) : (
                    <div className="h-32 flex flex-col items-center justify-center text-slate-400 text-xs border-b border-slate-200">
                      <span>Upload a Hero Banner Image (or Cover Image) to see the top banner here</span>
                    </div>
                  )}
                </div>
                <div className="p-5 sm:p-7 space-y-4">
                  <div className="flex flex-wrap items-center gap-3 text-xs text-slate-500 border-b border-slate-100 pb-3">
                    <span className="px-2.5 py-0.5 rounded-full bg-blue-50 text-blue-700 font-bold">
                      {category || 'Engineering'}
                    </span>
                    <span className="font-medium text-slate-800">{author.trim() || 'AdmissionQuest Editorial Team'}</span>
                    <span>&bull; {readTime || '4 min read'}</span>
                  </div>
                  <h1 className="text-xl sm:text-2xl font-extrabold text-[#0b1e4d] leading-snug">
                    {title.trim() || 'Your Blog Headline Will Appear Here'}
                  </h1>
                  {snippet.trim() && <p className="text-sm text-slate-500 italic">{snippet}</p>}
                  <div
                    className="aq-blog-editor pt-2 border-t border-slate-100"
                    dangerouslySetInnerHTML={{ __html: contentPreviewHtml }}
                  />
                </div>
              </div>
            )}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-700">
              <input type="checkbox" checked={isActive} onChange={(e) => setIsActive(e.target.checked)} />
              Active (Publishes immediately or at scheduled timer)
            </label>
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-gradient-to-r from-[#14b8a6] via-[#0ea5e9] to-[#2563eb] text-white text-xs font-bold shadow cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" /> {saving ? 'Saving...' : editingSlug ? 'Update Blog' : 'Publish / Schedule Blog'}
            </button>
          </div>
        </form>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm">
        <div className="px-4 py-3 border-b border-slate-200 bg-slate-50 flex flex-wrap items-center justify-between gap-2">
          <span className="font-bold text-slate-900">All Blogs ({blogs.length})</span>
          <DataActionsBar rows={blogs} filename="admissionquest_blogs" title="AdmissionQuest Blogs" onRefresh={load} />
        </div>
        {loading ? (
          <PortalLoadingLogo inline light label="Loading Blogs..." />
        ) : (
          <div className="overflow-x-auto">
          <table className="w-full min-w-[540px] text-left text-xs">
            <thead className="bg-slate-50 border-b text-slate-500">
              <tr>
                <th className="px-4 py-2.5">Title</th>
                <th className="px-4 py-2.5">Category</th>
                <th className="px-4 py-2.5">Publish Timer</th>
                <th className="px-4 py-2.5">Status</th>
                <th className="px-4 py-2.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {blogs.map((b) => {
                const isFuture = b.scheduled_publish_at && new Date(b.scheduled_publish_at) > new Date();
                return (
                  <tr key={b.id} className="hover:bg-slate-50">
                    <td className="px-4 py-2.5 font-semibold text-slate-900">{b.title}</td>
                    <td className="px-4 py-2.5 text-slate-600">{b.category}</td>
                    <td className="px-4 py-2.5 text-slate-600">
                      {b.scheduled_publish_at ? new Date(b.scheduled_publish_at).toLocaleString() : 'Immediate'}
                    </td>
                    <td className="px-4 py-2.5">
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                        !b.is_active ? 'bg-slate-100 text-slate-500' : isFuture ? 'bg-amber-100 text-amber-800' : 'bg-emerald-100 text-emerald-700'
                      }`}>
                        {!b.is_active ? 'Draft' : isFuture ? 'Scheduled' : 'Published'}
                      </span>
                    </td>
                    <td className="px-4 py-2.5 text-right space-x-1.5 whitespace-nowrap">
                      <button onClick={() => startEdit(b)} className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-blue-100 text-blue-700 text-[11px] font-semibold">
                        <Edit3 className="w-3 h-3" /> Edit
                      </button>
                      <button onClick={() => handleDelete(b.slug, b.title)} className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-rose-100 text-rose-700 text-[11px] font-semibold">
                        <Trash2 className="w-3 h-3" /> Delete
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          </div>
        )}
      </div>
      <ChangeHistoryRevertPanel entityType="blog" title="Blog Change History & Revert" compact onReverted={load} />
    </div>
  );
}
