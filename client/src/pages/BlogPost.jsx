// One blog post.
import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { api } from '../api'
import { formatDate } from '../lib/format'
import PostBody from '../components/blog/PostBody'
import g from './GuideDetail.module.css'
import s from './Blog.module.css'
import ui from '../styles/ui.module.css'

export default function BlogPost() {
  const { slug } = useParams()
  const [post, setPost] = useState(null)
  const [error, setError] = useState(null)

  useEffect(() => {
    let cancelled = false
    setPost(null); setError(null); window.scrollTo(0, 0)
    api(`/posts/${encodeURIComponent(slug)}`).then((r) => {
      if (cancelled) return
      setPost(r.post); document.title = `${r.post.title} · WiseWorld`
    }).catch((e) => !cancelled && setError(e))
    return () => { cancelled = true; document.title = 'WiseWorld' }
  }, [slug])

  if (error) {
    return (
      <section className={g.page}>
        <h1 className={g.title}>{error.status === 404 ? 'Post not found' : 'Something went wrong'}</h1>
        <p>{error.status === 404 ? 'It may have moved, or it isn’t published yet.' : error.message}</p>
        <Link to="/blog" className={`${ui.button} ${ui.secondary}`} style={{ alignSelf: 'flex-start' }}>All posts</Link>
      </section>
    )
  }
  if (!post) return <section className={g.page}><p role="status">Loading…</p></section>

  return (
    <article className={g.page}>
      <Link to="/blog" className={`${g.back} caps`}>← All posts</Link>
      <header className={g.head}>
        <p className={`${g.meta} caps`}>
          {formatDate(post.publishedAt)} · {post.readMinutes} min read{post.author ? ` · ${post.author}` : ''}
        </p>
        <h1 className={g.title}>{post.title}</h1>
        {post.summary && <p className={g.lead}>{post.summary}</p>}
        {post.tags.length > 0 && (
          <p className={s.tags}>{post.tags.map((t) => <Link key={t} to={`/blog?tag=${encodeURIComponent(t)}`} className={`${s.tag} caps`}>{t}</Link>)}</p>
        )}
      </header>
      {post.coverUrl && <img className={s.cover} src={post.coverUrl} alt={post.coverAlt} />}
      <PostBody>{post.body}</PostBody>
      <aside className={g.cta}>
        <p className={g.ctaTitle}>Ready for your next step?</p>
        <p className={g.ctaText}>Find work experience, internships, schemes and jobs, and see when applications close.</p>
        <div className={g.ctaButtons}>
          <Link to="/opportunities" className={`${ui.button} ${ui.signal}`}>Browse opportunities</Link>
          <Link to="/calendar" className={`${ui.button} ${g.ctaSecondary}`}>Deadline calendar</Link>
        </div>
      </aside>
    </article>
  )
}
