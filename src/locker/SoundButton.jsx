export default function SoundButton({ muted, onChange }) {
  return (
    <button className="sound" type="button" onClick={() => onChange(!muted)}
      aria-label={muted ? 'Enable sound effects' : 'Mute sound effects'}
      title={muted ? 'Enable sound effects' : 'Mute sound effects'}>
      <svg viewBox="0 0 32 32" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M4 12h5l7-6v20l-7-6H4z" fill="currentColor"/>
        {muted ? <path d="M21 12l7 8m0-8l-7 8"/> : <path d="M21 12q4 4 0 8m4-12q8 8 0 16"/>}
      </svg>
    </button>
  )
}
