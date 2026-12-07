import { useEffect, useRef, useState } from 'react'

const fmt = (s) =>
  isFinite(s) ? `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}` : '0:00'

const SPEEDS = [1, 1.25, 1.5, 0.75]

export default function PlayerBar({ src, title, subtitle, onPrev, onNext }) {
  const audioRef = useRef(null)
  const [playing, setPlaying] = useState(false)
  const [time, setTime] = useState(0)
  const [duration, setDuration] = useState(0)
  const [speed, setSpeed] = useState(1)

  // При смене трека запускаем воспроизведение
  useEffect(() => {
    const a = audioRef.current
    if (!a) return
    if (!src) {
      a.pause()
      return
    }
    a.src = src
    a.playbackRate = speed
    a.play().catch(() => {})
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [src])

  const toggle = () => {
    const a = audioRef.current
    if (!a || !src) return
    a.paused ? a.play() : a.pause()
  }

  const seek = (e) => {
    const a = audioRef.current
    if (a && duration) a.currentTime = (e.target.value / 100) * duration
  }

  const nextSpeed = () => {
    const next = SPEEDS[(SPEEDS.indexOf(speed) + 1) % SPEEDS.length]
    setSpeed(next)
    if (audioRef.current) audioRef.current.playbackRate = next
  }

  return (
    <div className="player">
      <div className="pin">
        <div className="now">
          <b>{title || 'Ничего не играет'}</b>
          <small>{subtitle || 'Выбери суру'}</small>
        </div>

        <div className="ctrl">
          <button onClick={onPrev} aria-label="Предыдущая сура">⏮</button>
          <button id="play" onClick={toggle} aria-label="Играть / пауза">
            {playing ? '⏸' : '▶'}
          </button>
          <button onClick={onNext} aria-label="Следующая сура">⏭</button>
          <button className="speed" onClick={nextSpeed} aria-label="Скорость">{speed}x</button>
        </div>

        <div className="bar">
          <span>{fmt(time)}</span>
          <input
            type="range"
            min="0"
            max="100"
            step="0.1"
            value={duration ? (time / duration) * 100 : 0}
            onChange={seek}
          />
          <span>{fmt(duration)}</span>
        </div>
      </div>

      <audio
        ref={audioRef}
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
        onEnded={onNext}
        onTimeUpdate={(e) => setTime(e.target.currentTime)}
        onLoadedMetadata={(e) => setDuration(e.target.duration)}
      />
    </div>
  )
}
