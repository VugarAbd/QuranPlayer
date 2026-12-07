import { useEffect, useMemo, useState } from 'react'
import { loadData, audioUrl, surahSet, styleLabel } from './api'
import ChapterGrid from './components/ChapterGrid'
import PlayerBar from './components/PlayerBar'

const read = (key, fallback) => {
  try {
    return localStorage.getItem(key) ?? fallback
  } catch {
    return fallback
  }
}
const write = (key, value) => {
  try {
    localStorage.setItem(key, value)
  } catch {
    /* ignore */
  }
}

export default function App() {
  const [reciters, setReciters] = useState([])
  const [chapters, setChapters] = useState([])
  const [riwayat, setRiwayat] = useState([])
  const [status, setStatus] = useState('loading') // loading | ready | error

  const [rewayaId, setRewayaId] = useState(1) // вид чтения, по умолчанию Хафс
  const [reciterId, setReciterId] = useState(null)
  const [moshafIdx, setMoshafIdx] = useState(0) // стиль записи (Murattal / Mojawwad ...)
  const [reciterQuery, setReciterQuery] = useState('')
  const [query, setQuery] = useState('')
  const [currentId, setCurrentId] = useState(null)

  useEffect(() => {
    loadData()
      .then(({ reciters, chapters, riwayat }) => {
        setReciters(reciters)
        setChapters(chapters)
        setRiwayat(riwayat)
        const savedRew = Number(read('rewayaId', 1))
        if (riwayat.some((w) => w.id === savedRew)) setRewayaId(savedRew)
        setReciterId(Number(read('reciterId', 0)))
        setStatus('ready')
      })
      .catch(() => setStatus('error'))
  }, [])

  // Чтецы, у которых есть выбранное чтение (уже по алфавиту)
  const byReading = useMemo(
    () => reciters.filter((r) => r.moshaf.some((m) => m.rewaya_id === rewayaId)),
    [reciters, rewayaId]
  )

  // Если сохранённого чтеца нет в этом чтении, берём первого
  const activeReciterId = byReading.some((r) => r.id === reciterId) ? reciterId : byReading[0]?.id
  const reciter = byReading.find((r) => r.id === activeReciterId)

  // Список для выпадающего меню с учётом поиска; выбранный чтец остаётся в списке
  const shownReciters = useMemo(() => {
    const q = reciterQuery.trim().toLowerCase()
    if (!q) return byReading
    return byReading.filter((r) => r.id === activeReciterId || r.name.toLowerCase().includes(q))
  }, [byReading, reciterQuery, activeReciterId])

  // Записи выбранного чтеца в выбранном чтении
  const recordings = useMemo(
    () => (reciter ? reciter.moshaf.filter((m) => m.rewaya_id === rewayaId) : []),
    [reciter, rewayaId]
  )
  const moshaf = recordings[moshafIdx] ?? recordings[0]

  // Суры, которые есть у выбранной записи
  const available = useMemo(() => (moshaf ? surahSet(moshaf) : null), [moshaf])
  const list = useMemo(() => {
    const q = query.trim().toLowerCase()
    return chapters.filter(
      (c) =>
        (!available || available.has(c.id)) &&
        (!q ||
          String(c.id) === q ||
          c.name_simple.toLowerCase().includes(q) ||
          c.translated_name.name.toLowerCase().includes(q) ||
          c.name_arabic.includes(q))
    )
  }, [chapters, available, query])

  const current = chapters.find((c) => c.id === currentId)
  const src = current && moshaf && available.has(current.id) ? audioUrl(moshaf, current.id) : ''

  const step = (d) => {
    const ids = chapters.filter((c) => available?.has(c.id)).map((c) => c.id)
    const next = ids[ids.indexOf(currentId) + d]
    if (next) setCurrentId(next)
  }

  const changeRewaya = (id) => {
    setRewayaId(id)
    setMoshafIdx(0)
    setReciterQuery('')
    write('rewayaId', id)
  }
  const changeReciter = (id) => {
    setReciterId(id)
    setMoshafIdx(0)
    write('reciterId', id)
  }

  return (
    <>
      <header>
        <h1>
          Quran <span>Player</span>
        </h1>
        <p className="sub">Выбери чтение, чтеца и суру · Reading, Reciter, Chapter</p>
      </header>

      <div className="tools">
        <select
          className="wide"
          value={rewayaId}
          onChange={(e) => changeRewaya(Number(e.target.value))}
          aria-label="Вид чтения"
        >
          {riwayat.map((w) => (
            <option key={w.id} value={w.id}>
              {w.name} ({w.count})
            </option>
          ))}
        </select>
      </div>

      <div className="tools">
        <input
          value={reciterQuery}
          onChange={(e) => setReciterQuery(e.target.value)}
          placeholder="Поиск чтеца…"
          aria-label="Поиск чтеца"
        />
        <select
          value={activeReciterId ?? ''}
          onChange={(e) => changeReciter(Number(e.target.value))}
          aria-label="Чтец"
        >
          {shownReciters.map((r) => (
            <option key={r.id} value={r.id}>
              {r.name}
            </option>
          ))}
        </select>
      </div>

      {recordings.length > 1 && (
        <div className="chips" role="tablist" aria-label="Вид записи">
          {recordings.map((m, i) => (
            <button
              key={m.id}
              role="tab"
              aria-selected={i === moshafIdx}
              className={`chip ${i === moshafIdx ? 'on' : ''}`}
              onClick={() => setMoshafIdx(i)}
            >
              {styleLabel(m)} · {m.surah_total}
            </button>
          ))}
        </div>
      )}

      <div className="tools">
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Поиск суры: имя или номер…"
          aria-label="Поиск суры"
        />
      </div>

      {status === 'loading' && <div className="status">Загрузка…</div>}
      {status === 'error' && (
        <div className="status">Не удалось загрузить данные. Проверь интернет и обнови страницу.</div>
      )}
      {status === 'ready' && (
        <>
          <div className="status">
            Чтецов: {shownReciters.length} из {byReading.length} · Сур в этой записи: {list.length}
          </div>
          <ChapterGrid chapters={list} activeId={currentId} onSelect={setCurrentId} />
        </>
      )}

      <PlayerBar
        src={src}
        title={current ? `${current.id}. ${current.name_simple} — ${current.name_arabic}` : ''}
        subtitle={reciter && moshaf ? `${reciter.name} · ${moshaf.name}` : ''}
        onPrev={() => step(-1)}
        onNext={() => step(1)}
      />
    </>
  )
}
