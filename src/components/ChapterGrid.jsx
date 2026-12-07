export default function ChapterGrid({ chapters, activeId, onSelect }) {
  if (!chapters.length) return <div className="empty">Ничего не найдено</div>

  return (
    <div className="grid">
      {chapters.map((c) => (
        <button
          key={c.id}
          className={`card ${c.id === activeId ? 'active' : ''}`}
          onClick={() => onSelect(c.id)}
        >
          <span className="num">{c.id}</span>
          <span className="info">
            <span className="en">{c.name_simple}</span>
            <span className="meta">
              {c.translated_name.name} · {c.verses_count} аятов · {c.revelation_place}
            </span>
          </span>
          <span className="ar">{c.name_arabic}</span>
        </button>
      ))}
    </div>
  )
}
