// Dashboard: write or edit a blog post, with a preview, then save as a draft or publish.
import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { api } from '../../api'
import { formatDate } from '../../lib/format'
import PostBody from '../../components/blog/PostBody'
import AdminShell from './AdminShell'
import s from './Admin.module.css'
import ui from '../../styles/ui.module.css'

const BLANK = { title: '', slug: '', summary: '', body: '', coverUrl: '', coverAlt: '', tags: '', author: '' }
const toForm = (p) => ({ title: p.title, slug: p.slug, summary: p.summary || '', body: p.body || '', coverUrl: p.coverUrl || '', coverAlt: p.coverAlt || '', tags: (p.tags || []).join(', '), author: p.author || '' })
const HELP = '## A heading\n\nA paragraph. **Bold**, *italic* and [a link](/opportunities).\n\n- A list\n- Another point\n\n> A quote'

export default function AdminPostForm() {
  const { id } = useParams()
  const isNew = !id
  const navigate = useNavigate()
  const [form, setForm] = useState(BLANK)
  const [post, setPost] = useState(null)
  const [loading, setLoading] = useState(!isNew)
  const [error, setError] = useState(null)
  const [message, setMessage] = useState('')
  const [busy, setBusy] = useState(false)
  const [tab, setTab] = useState('write')

  useEffect(() => {
    if (isNew) { setForm(BLANK); setPost(null); setLoading(false); return }
    let cancelled = false
    setLoading(true)
    api(`/admin/posts/${id}`)
      .then((r) => { if (!cancelled) { setPost(r.post); setForm(toForm(r.post)) } })
      .catch((e) => !cancelled && setError(e))
      .finally(() => !cancelled && setLoading(false))
    return () => { cancelled = true }
  }, [id, isNew])

  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }))
  const fieldError = (k) => (error?.field === k ? error.message : null)

  async function save(status) {
    setBusy(true); setError(null); setMessage('')
    try {
      const body = { ...form, status }
      if (isNew) {
        const r = await api('/admin/posts', { method: 'POST', body })
        navigate(`/admin/blog/${r.post.id}`, { replace: true, state: { saved: status } })
        setMessage(status === 'published' ? 'Published. It’s live on the blog.' : 'Saved as a draft.')
      } else {
        const r = await api(`/admin/posts/${id}`, { method: 'PUT', body })
        setPost(r.post); setForm(toForm(r.post))
        setMessage(status === 'published' ? (post?.status === 'published' ? 'Saved. The live post is updated.' : 'Published. It’s live on the blog.') : post?.status === 'published' ? 'Unpublished. It’s a draft again.' : 'Draft saved.')
      }
    } catch (e) {
      setError(e)
    } finally {
      setBusy(false)
    }
  }

  async function remove() {
    if (!window.confirm('Delete this post for good?')) return
    setBusy(true)
    try { await api(`/admin/posts/${id}`, { method: 'DELETE' }); navigate('/admin/blog', { replace: true }) } catch (e) { setError(e); setBusy(false) }
  }

  const live = post?.status === 'published'
  return (
    <AdminShell
      title={isNew ? 'Write a post' : 'Edit post'}
      actions={live && <a href={`/blog/${post.slug}`} target="_blank" rel="noreferrer" className="caps">View on site ↗</a>}
    >
      {loading && <p role="status">Loading…</p>}
      {!loading && (
        <form className={s.form} onSubmit={(e) => { e.preventDefault(); save(live ? 'published' : 'draft') }} noValidate>
          {message && <div className={`${ui.alert} ${ui.alertSuccess}`} role="status">{message}</div>}
          {error && <div className={`${ui.alert} ${ui.alertError}`} role="alert">{error.field ? 'Please check the highlighted box.' : error.message}</div>}
          {post && <div className={s.note}>{live ? `Published ${formatDate(post.publishedAt)} at /blog/${post.slug}.` : 'This is a draft. Only admins can see it.'}</div>}

          <label className={ui.field}>
            <span className={ui.label}>Title</span>
            <input className={`${ui.input} ${fieldError('title') ? ui.inputError : ''}`} value={form.title} onChange={(e) => set('title', e.target.value)} maxLength={160} placeholder="Five things I wish I knew before my first interview" required />
            {fieldError('title') && <span className={ui.error}>{fieldError('title')}</span>}
          </label>

          <label className={ui.field}>
            <span className={ui.label}>Summary</span>
            <span className={ui.hint}>One or two sentences. Shown on the blog page and when the link is shared. Up to 300 characters.</span>
            <textarea className={`${ui.input} ${s.textarea}`} style={{ minHeight: 80 }} value={form.summary} onChange={(e) => set('summary', e.target.value)} maxLength={300} />
          </label>

          <div>
            <div className={s.tabsSmall} role="tablist" aria-label="Write or preview">
              <button type="button" role="tab" aria-selected={tab === 'write'} className={`${s.tab} ${tab === 'write' ? s.tabActive : ''}`} onClick={() => setTab('write')}>Write</button>
              <button type="button" role="tab" aria-selected={tab === 'preview'} className={`${s.tab} ${tab === 'preview' ? s.tabActive : ''}`} onClick={() => setTab('preview')}>Preview</button>
            </div>
            {tab === 'write' ? (
              <label className={ui.field}>
                <span className={ui.label}>Post</span>
                <span className={ui.hint}>Written in Markdown: ## for a heading, **bold**, - for a list, [words](link) for a link. Links starting with / stay on WiseWorld.</span>
                <textarea className={`${ui.input} ${s.textarea} ${fieldError('body') ? ui.inputError : ''}`} style={{ minHeight: 420, fontFamily: 'ui-monospace, Menlo, monospace', fontSize: 15 }} value={form.body} onChange={(e) => set('body', e.target.value)} placeholder={HELP} />
                {fieldError('body') && <span className={ui.error}>{fieldError('body')}</span>}
              </label>
            ) : (
              <div className={s.preview}>
                {form.title && <h1 className={s.previewTitle}>{form.title}</h1>}
                {form.body.trim() ? <PostBody>{form.body}</PostBody> : <p className={s.empty}>Nothing to preview yet.</p>}
              </div>
            )}
          </div>

          <div className={s.grid2}>
            <label className={ui.field}>
              <span className={ui.label}>Tags</span>
              <span className={ui.hint}>Separate with commas, e.g. cvs, interviews, career change.</span>
              <input className={`${ui.input} ${fieldError('tags') ? ui.inputError : ''}`} value={form.tags} onChange={(e) => set('tags', e.target.value)} />
              {fieldError('tags') && <span className={ui.error}>{fieldError('tags')}</span>}
            </label>
            <label className={ui.field}>
              <span className={ui.label}>Author</span>
              <span className={ui.hint}>Optional. Shown under the title.</span>
              <input className={ui.input} value={form.author} onChange={(e) => set('author', e.target.value)} maxLength={80} placeholder="The WiseWorld team" />
            </label>
          </div>

          <div className={s.grid2}>
            <label className={ui.field}>
              <span className={ui.label}>Cover picture link</span>
              <span className={ui.hint}>Optional. An https:// link to a picture you have the right to use.</span>
              <input className={`${ui.input} ${fieldError('coverUrl') ? ui.inputError : ''}`} value={form.coverUrl} onChange={(e) => set('coverUrl', e.target.value)} placeholder="https://…" />
              {fieldError('coverUrl') && <span className={ui.error}>{fieldError('coverUrl')}</span>}
            </label>
            <label className={ui.field}>
              <span className={ui.label}>Describe the picture</span>
              <span className={ui.hint}>For people using screen readers.</span>
              <input className={ui.input} value={form.coverAlt} onChange={(e) => set('coverAlt', e.target.value)} maxLength={200} />
            </label>
          </div>

          <label className={ui.field}>
            <span className={ui.label}>Web address</span>
            <span className={ui.hint}>wiseworld.uk/blog/… Leave blank to make one from the title.{live ? ' Changing it breaks links people have already shared.' : ''}</span>
            <input className={`${ui.input} ${fieldError('slug') ? ui.inputError : ''}`} value={form.slug} onChange={(e) => set('slug', e.target.value)} maxLength={90} />
            {fieldError('slug') && <span className={ui.error}>{fieldError('slug')}</span>}
          </label>

          <div className={s.formButtons}>
            {live ? (
              <>
                <button type="button" className={ui.button} disabled={busy} onClick={() => save('published')}>{busy ? 'Saving…' : 'Save changes'}</button>
                <button type="button" className={`${ui.button} ${ui.secondary}`} disabled={busy} onClick={() => save('draft')}>Unpublish</button>
              </>
            ) : (
              <>
                <button type="button" className={ui.button} disabled={busy} onClick={() => save('published')}>{busy ? 'Saving…' : 'Publish'}</button>
                <button type="button" className={`${ui.button} ${ui.secondary}`} disabled={busy} onClick={() => save('draft')}>Save draft</button>
              </>
            )}
            <Link to="/admin/blog" className={`${ui.button} ${ui.secondary}`}>Back to posts</Link>
            {post && <button type="button" className={`${ui.button} ${ui.secondary}`} disabled={busy} onClick={remove}>Delete</button>}
          </div>
        </form>
      )}
    </AdminShell>
  )
}
