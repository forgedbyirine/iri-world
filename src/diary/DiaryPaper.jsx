import { useContext, useState } from 'react'
import diaryPhoto from '../locker/iri-photo-selfie.jpg'
import { PaperContext, stickers } from './supplies'

const facts = [
  { text: 'I get curious about almost everything. One little question can turn into a whole afternoon of “wait, how does that work?”' },
  { text: 'I love playing with colours, paper and tiny design details until an idea finally feels like me.' },
  { text: 'Cats have a permanent VIP pass to my heart (and probably my camera roll).', doodle: 'cat' },
  { text: 'A good song can turn an ordinary walk into the opening scene of a movie.', doodle: 'music' },
  { text: 'I keep little memories: ticket stubs, funny lines, photos and stories I don’t want to lose.', doodle: 'memory' },
]

function FactDoodle({ type }) {
  const { layer } = useContext(PaperContext)
  if (type === 'cat') {
    return (
      <svg {...layer(type + "-sketch")} className="fact-doodle" viewBox="0 0 42 34" aria-hidden="true">
        <path d="M8 14 9 4l9 6q4-1 7 0l9-6 1 11q3 10-13 13Q7 27 8 14Z" />
        <path d="M15 17h.1m11 0h.1m-8 5 3 2 3-2m-3 2v3m-6-4-7 1m13 0 7 1" />
      </svg>
    )
  }
  if (type === 'music') {
    return (
      <svg {...layer(type + "-sketch")} className="fact-doodle" viewBox="0 0 42 34" aria-hidden="true">
        <path d="M15 24V7l17-3v17M15 12l17-3" />
        <ellipse cx="11" cy="25" rx="5" ry="3.5" transform="rotate(-18 11 25)" />
        <ellipse cx="28" cy="22" rx="5" ry="3.5" transform="rotate(-18 28 22)" />
        <path d="m6 7 2-3m3 4 2-4" />
      </svg>
    )
  }
  return (
    <svg {...layer(type + "-sketch")} className="fact-doodle" viewBox="0 0 42 34" aria-hidden="true">
      <path d="M7 8q0-3 4-3h20q4 0 4 4v17q0 3-4 3H11q-4 0-4-3Z" />
      <path d="M9 10h24M12 15h15m-15 4h12m-12 4h8m10-8 3 3-3 3" />
      <path d="m30 4 2-3m4 5 4-1" />
    </svg>
  )
}

export function Writing({ as: Tag, name, children, ...props }) {
  const { items, layer, editing, update } = useContext(PaperContext)
  const item = items[name]
  // Keep React from replacing live text nodes (and the caret) during autosave.
  const [session, setSession] = useState(null)
  if (item?.deleted) return null
  const value = item?.text ?? children
  return (
    <Tag key={session ? session.key : item?.text} {...props} {...layer(name, 'text')}
      contentEditable={editing ? 'plaintext-only' : false} suppressContentEditableWarning
      onFocus={() => setSession({ key: item?.text, value })}
      onInput={event => {
        if (editing) update(name, { text: event.currentTarget.innerText })
      }}
      onBlur={() => setSession(null)}
    >{session ? session.value : value}</Tag>
  )
}

export function Intro() {
  const { items, layer } = useContext(PaperContext)
  return <>
    <div className="diary-top-story">
      <div className="diary-photo-mount">
        <figure {...layer("photo", "photo")} className={"diary-photo " + (items.photo?.frame || "")}>
          <img decoding="async" fetchPriority="high" src={items.photo?.src || diaryPhoto} draggable={false} alt="Iri taking a mirror selfie" />
          <span {...layer("tape")} className="photo-tape" aria-hidden="true" />
          <Writing name="caption" as="figcaption">A little me ♡</Writing>
        </figure>
      </div>
      <div className="diary-greeting">
        <Writing name="hello" as="h1">Hi, you!</Writing>
        <Writing name="welcome" as="p">Come sit for a minute.<br />I’m glad you found me.</Writing>
        <Writing name="intro" as="p">I’m the kind of person who follows a small “what if?” into a whole new idea.</Writing>
        <span {...layer("sun")} className="tiny-sun" aria-hidden="true">✦</span>
      </div>
    </div>
    <div className="diary-left-copy">
      <Writing name="love" as="p">
        <em>I love making things</em>, noticing lovely little details, and finding colours that
        feel like a mood.
      </Writing>
      <Writing name="music" as="p">
        There’s usually music somewhere nearby, a story waiting to be finished, and
        at least one cat I’d happily stop everything to say hello to. I save <em>tiny memories</em> as I go — the silly ones are often my favourites.
      </Writing>
      <Writing name="learn" as="p">
        I can spend ages moving one little detail around until it <em>suddenly clicks</em>.
        Still learning as I go, still collecting moments, still making room for the
        next idea.
      </Writing>
      <Writing name="sign" as="p" className="diary-signoff">That’s a little bit of me. More soon, okay? <span>♡</span></Writing>
    </div>
    <span {...layer("diary-pin")} className="diary-pin" aria-hidden="true" />
    <span {...layer("left-doodle--heart")} className="left-doodle left-doodle--heart" aria-hidden="true">♡</span>
    <span {...layer("left-doodle--spark")} className="left-doodle left-doodle--spark" aria-hidden="true">
      <svg width=".85em" height=".85em" viewBox="0 0 16 16" stroke="currentColor" style={{ verticalAlign: '-.06em' }}>
        <path d="M8 1v14M1 8h14M3 3l10 10M3 13 13 3" />
      </svg>
    </span>
    <img decoding="async" {...layer("sleepy-cat", "sticker")} className="diary-sticker diary-sticker--sleepy-cat" src={stickers.sleepy} alt="Sleeping cat in a cardboard box sticker" draggable={false} />
    <div {...layer("denim-star")} className="denim-star" aria-hidden="true"><svg viewBox="0 0 100 100"><path d="M50 7 62 35 91 38 69 58 76 88 49 72 24 89 31 59 9 39 38 34Z" /></svg><span>♥</span></div>
  </>
}

export function Facts() {
  const { layer } = useContext(PaperContext)
  return <>
    <div {...layer("right-pocket")} className="right-pocket" aria-hidden="true"><span /></div>
    <div {...layer("paper-stack")} className="paper-stack">
      <div {...layer("paper-sheet--back")} className="paper-sheet paper-sheet--back" aria-hidden="true" />
      <div {...layer("paper-sheet--middle")} className="paper-sheet paper-sheet--middle" aria-hidden="true" />
      <div className="paper-sheet paper-sheet--front">
        <svg {...layer("paperclip")} className="paperclip" viewBox="0 0 44 66" aria-hidden="true">
          {['#781625', '#bc2733', '#ffc1a6'].map((stroke, i) => (
            <path key={stroke} d="M29 12v34a11 11 0 0 1-22 0V13a7 7 0 0 1 14 0v31a3 3 0 0 1-6 0V17"
              stroke={stroke} strokeWidth={[4.3, 3.3, .8][i]} transform={i === 2 ? 'translate(.35 -.65)' : undefined} />
          ))}
        </svg>
        <svg className="fact-bursts" viewBox="0 0 220 42" aria-hidden="true">
          <path d="M32 9 18 2 21 12 5 6 14 17 1 20 14 24 8 35 22 29 23 38 30 32"/>
          <path d="M184 12 193 1 194 11 207 4 202 14 219 15 205 21 217 28 202 27 207 38 194 29 190 35"/>
        </svg>
        <Writing name="heading" as="h2">5 things <em>about me!</em></Writing>
        <span {...layer("paper-underline")} className="paper-underline" aria-hidden="true" />
        <ol className="fact-list">
          {facts.map((fact, index) => (
            <li key={fact.text} className={'fact fact--' + (index + 1)}>
              <span {...layer("number" + index)} className="fact-number">{index + 1}</span>
              <Writing name={"fact" + index} as="p"><strong>{fact.text.split(' ').slice(0, 3).join(' ')}</strong>{' '}{fact.text.split(' ').slice(3).join(' ')}</Writing>
              {fact.doodle && <FactDoodle type={fact.doodle} />}
            </li>
          ))}
        </ol>
        <Writing name="note" as="span" className="paper-note">little things matter</Writing>
      </div>
    </div>
    <img decoding="async" {...layer("locked-in", "sticker")} className="diary-sticker diary-sticker--locked-in" src={stickers.headphones} alt="Girl with headphones and a laptop sticker" draggable={false} />
    <img decoding="async" {...layer("plant-cat", "sticker")} className="diary-sticker diary-sticker--plant-cat" src={stickers.plants} alt="Cat surrounded by plants sticker" draggable={false} />
    <img decoding="async" {...layer("break-girl", "sticker")} className="diary-sticker diary-sticker--break-girl" src={stickers.break} alt="Girl relaxing with a break sticker" draggable={false} />
      <span {...layer('spark')} className="diary-page-star" aria-hidden="true">✧</span>
  </>
}
