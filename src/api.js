// Reciters: every reciter has several recordings ("moshaf"), each with its own server,
// reading (rewaya_id) and list of available surahs.
const RECITERS_URL = 'https://www.mp3quran.net/api/v3/reciters?language=eng'
const RIWAYAT_URL = 'https://www.mp3quran.net/api/v3/riwayat?language=eng'
const CHAPTERS_URL = 'https://api.quran.com/api/v4/chapters?language=en'

async function getJson(url) {
  const res = await fetch(url)
  if (!res.ok) throw new Error(`${res.status} ${url}`)
  return res.json()
}

export async function loadData() {
  const [r, c, w] = await Promise.all([
    getJson(RECITERS_URL),
    getJson(CHAPTERS_URL),
    getJson(RIWAYAT_URL).catch(() => ({ riwayat: [] })), // названия чтений; не критично
  ])

  // Чтецы по алфавиту
  const reciters = r.reciters
    .filter((x) => x.moshaf && x.moshaf.length)
    .sort((a, b) => a.name.localeCompare(b.name, 'en', { sensitivity: 'base' }))

  // Только те чтения, которые реально есть у чтецов; Хафс (id 1) первым
  const names = new Map(w.riwayat.map((x) => [x.id, x.name]))
  const ids = [...new Set(reciters.flatMap((x) => x.moshaf.map((m) => m.rewaya_id)))]
  const riwayat = ids
    .map((id) => ({
      id,
      name: names.get(id) || `Reading ${id}`,
      count: reciters.filter((x) => x.moshaf.some((m) => m.rewaya_id === id)).length,
    }))
    .sort((a, b) => (a.id === 1 ? -1 : b.id === 1 ? 1 : b.count - a.count))

  return { reciters, chapters: c.chapters, riwayat }
}

export const pad3 = (n) => String(n).padStart(3, '0')

export const audioUrl = (moshaf, chapterId) =>
  moshaf.server.replace(/\/?$/, '/') + pad3(chapterId) + '.mp3'

export const surahSet = (moshaf) => new Set(moshaf.surah_list.split(',').map(Number))

// "Rewayat Hafs A'n Assem - Murattal" -> "Murattal"
export const styleLabel = (moshaf) => moshaf.name.split(' - ').pop().trim()
