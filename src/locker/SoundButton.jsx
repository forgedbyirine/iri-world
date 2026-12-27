export default function SoundButton({ muted, onChange }) {
  return (
    <button className="sound" aria-pressed={muted} type="button" onClick={() => onChange(!muted)}
      aria-label={muted ? 'Unmute all audio' : 'Mute all audio'}
      title={muted ? 'Unmute all audio' : 'Mute all audio'}>
      <svg viewBox="0 0 32 32" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M4 12h5l7-6v20l-7-6H4z" fill="currentColor"/>
        {muted ? <path d="M21 12l7 8m0-8l-7 8"/> : <path d="M21 12q4 4 0 8m4-12q8 8 0 16"/>}
      </svg>
    </button>
  )
}
