// Loads every Markdown file in ./guides at build time.
// To add a guide, drop a new .md file in that folder with this header:
//
//   ---
//   title: My guide
//   summary: One or two sentences shown on cards.
//   category: Applications | Interviews | Visas | Careers
//   order: 6
//   featured: false
//   ---

const files = import.meta.glob('./guides/*.md', { query: '?raw', import: 'default', eager: true })

function parseFrontmatter(raw) {
  const match = raw.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?([\s\S]*)$/)
  if (!match) return { data: {}, body: raw }
  const data = {}
  match[1].split(/\r?\n/).forEach((line) => {
    const i = line.indexOf(':')
    if (i === -1) return
    const key = line.slice(0, i).trim()
    let value = line.slice(i + 1).trim()
    if (value === 'true') value = true
    else if (value === 'false') value = false
    else if (/^-?\d+$/.test(value)) value = Number(value)
    data[key] = value
  })
  return { data, body: match[2] }
}

export const guides = Object.entries(files)
  .map(([path, raw]) => {
    const { data, body } = parseFrontmatter(raw)
    const slug = path.split('/').pop().replace(/\.md$/, '')
    const words = body.split(/\s+/).filter(Boolean).length
    return {
      slug,
      title: data.title || slug,
      summary: data.summary || '',
      category: data.category || 'Careers',
      order: Number(data.order) || 99,
      featured: data.featured === true,
      readMins: Math.max(1, Math.round(words / 220)),
      body,
    }
  })
  .sort((a, b) => a.order - b.order || a.title.localeCompare(b.title))

export const guideCategories = [...new Set(guides.map((g) => g.category))]

export function getGuide(slug) {
  return guides.find((g) => g.slug === slug)
}
