// A blog post's Markdown. Internal links stay in the app; outside links open in a new tab.
import { Link } from 'react-router-dom'
import Markdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import g from '../../pages/GuideDetail.module.css'

function SmartLink({ href = '', children, ...props }) {
  if (href.startsWith('/')) return <Link to={href}>{children}</Link>
  return <a href={href} target="_blank" rel="noopener noreferrer" {...props}>{children}</a>
}
const Img = ({ src = '', alt = '' }) => (/^https:\/\//i.test(src) || src.startsWith('/') ? <img src={src} alt={alt} loading="lazy" style={{ maxWidth: '100%', height: 'auto' }} /> : null)

export default function PostBody({ children }) {
  return (
    <div className={g.prose}>
      <Markdown remarkPlugins={[remarkGfm]} components={{ a: SmartLink, img: Img }}>{children || ''}</Markdown>
    </div>
  )
}
