'use client';

import React, { useEffect, useRef, useState } from 'react';
import { BookOpen, CalendarClock, Code2, ImagePlus, Plus, Trash2, Edit3 } from 'lucide-react';
import { api } from '@/lib/api';
import { DataActionsBar } from '../DataActionsBar';
import { PortalLoadingLogo } from '../PortalLoadingLogo';

export function BlogCmsAdmin() {
  const [blogs, setBlogs] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [editingSlug, setEditingSlug] = useState<string | null>(null);
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('Engineering');
  const [snippet, setSnippet] = useState('');
  const [imageUrl, setImageUrl] = useState('');
  const [author, setAuthor] = useState('AdmissionQuest Editorial Team');
  const [readTime, setReadTime] = useState('4 min read');
  const [scheduledPublishAt, setScheduledPublishAt] = useState('');
  const [isActive, setIsActive] = useState(true);
  const [htmlImportOpen, setHtmlImportOpen] = useState(false);
  const [rawHtmlInput, setRawHtmlInput] = useState('');
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');
  const [saving, setSaving] = useState(false);

  const editorRef = useRef<HTMLDivElement>(null);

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

  const exec = (cmd: string, val?: string) => {
    editorRef.current?.focus();
    document.execCommand(cmd, false, val);
  };

  const insertImage = () => {
    const url = prompt('Enter Image URL to insert into article:');
    if (!url) return;
    exec('insertHTML', `<figure style="margin:16px 0;"><img src="${url}" alt="Blog image" style="max-width:100%;border-radius:12px;" /></figure><p></p>`);
  };

  const applyHtmlImport = () => {
    if (editorRef.current && rawHtmlInput.trim()) {
      editorRef.current.innerHTML = rawHtmlInput;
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
    setAuthor('AdmissionQuest Editorial Team');
    setReadTime('4 min read');
    setScheduledPublishAt('');
    setIsActive(true);
    if (editorRef.current) editorRef.current.innerHTML = '<p>Write your article here...</p>';
  };

  const startEdit = (b: any) => {
    setEditingSlug(b.slug);
    setTitle(b.title || '');
    setCategory(b.category || 'Engineering');
    setSnippet(b.snippet || '');
    setImageUrl(b.image_url || '');
    setAuthor(b.author || 'AdmissionQuest Editorial Team');
    setReadTime(b.read_time || '4 min read');
    setScheduledPublishAt(b.scheduled_publish_at ? b.scheduled_publish_at.slice(0, 16) : '');
    setIsActive(b.is_active !== false);
    if (editorRef.current) editorRef.current.innerHTML = b.content || `<p>${b.snippet || ''}</p>`;
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setMsg('');
    setErr('');
    setSaving(true);
    try {
      const contentHtml = editorRef.current?.innerHTML || `<p>${snippet}</p>`;
      const payload: any = {
        title: title.trim(),
        category,
        snippet: snippet.trim(),
        content: contentHtml,
        image_url: imageUrl.trim(),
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
      <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <BookOpen className="w-4 h-4 text-blue-600" /> {editingSlug ? 'Edit Blog Article' : 'Create / Schedule New Blog'}
            </h2>
            <p className="text-xs text-slate-500">
              Use the visual editor (H1/H2/H3/Paragraph, Images, or Import HTML) and set an optional publish timer.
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

        <form onSubmit={handleSave} className="space-y-3">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <input
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Blog Title *"
              className="md:col-span-2 px-3 py-2 rounded-xl border border-slate-200 text-xs"
            />
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="px-3 py-2 rounded-xl border border-slate-200 text-xs bg-white"
            >
              <option value="Engineering">Engineering</option>
              <option value="Management">Management</option>
              <option value="Boarding Schools">Boarding Schools</option>
              <option value="Admissions">Admissions</option>
              <option value="Scholarships">Scholarships</option>
            </select>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <input
              value={imageUrl}
              onChange={(e) => setImageUrl(e.target.value)}
              placeholder="Cover Image URL (https://...)"
              className="px-3 py-2 rounded-xl border border-slate-200 text-xs"
            />
            <input
              value={author}
              onChange={(e) => setAuthor(e.target.value)}
              placeholder="Author Name"
              className="px-3 py-2 rounded-xl border border-slate-200 text-xs"
            />
            <div className="flex items-center gap-2">
              <CalendarClock className="w-4 h-4 text-blue-600 shrink-0" />
              <input
                type="datetime-local"
                value={scheduledPublishAt}
                onChange={(e) => setScheduledPublishAt(e.target.value)}
                title="Schedule Publish Timer (leave blank to publish immediately)"
                className="flex-1 px-2.5 py-2 rounded-xl border border-slate-200 text-xs"
              />
            </div>
          </div>

          <input
            value={snippet}
            onChange={(e) => setSnippet(e.target.value)}
            placeholder="Short summary / snippet shown on cards"
            className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs"
          />

          {/* Visual Formatting Toolbar */}
          <div className="rounded-xl border border-slate-200 overflow-hidden">
            <div className="flex flex-wrap items-center gap-1.5 px-3 py-2 bg-slate-50 border-b border-slate-200">
              <select
                defaultValue="P"
                onChange={(e) => exec('formatBlock', e.target.value)}
                className="px-2 py-1 rounded-lg border border-slate-200 bg-white text-xs font-semibold"
              >
                <option value="P">Paragraph (Normal)</option>
                <option value="H1">Heading 1 (Big Font)</option>
                <option value="H2">Heading 2 (Section)</option>
                <option value="H3">Heading 3 (Subheading)</option>
              </select>
              <button type="button" onClick={() => exec('bold')} className="px-2.5 py-1 rounded-lg bg-white border border-slate-200 text-xs font-bold">B</button>
              <button type="button" onClick={() => exec('italic')} className="px-2.5 py-1 rounded-lg bg-white border border-slate-200 text-xs italic">I</button>
              <button type="button" onClick={() => exec('insertUnorderedList')} className="px-2.5 py-1 rounded-lg bg-white border border-slate-200 text-xs">• List</button>
              <button type="button" onClick={insertImage} className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white border border-slate-200 text-xs font-semibold text-blue-700">
                <ImagePlus className="w-3.5 h-3.5" /> Add Image
              </button>
              <button
                type="button"
                onClick={() => setHtmlImportOpen((v) => !v)}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-indigo-50 border border-indigo-200 text-xs font-semibold text-indigo-700"
              >
                <Code2 className="w-3.5 h-3.5" /> Import HTML
              </button>
            </div>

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
              className="min-h-[200px] p-4 text-sm text-slate-800 bg-white focus:outline-none prose max-w-none"
            >
              <p>Start writing your AdmissionQuest blog article here...</p>
            </div>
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
          <table className="w-full text-left text-xs">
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
        )}
      </div>
    </div>
  );
}
