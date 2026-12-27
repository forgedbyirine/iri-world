import { motion } from 'framer-motion'
import { useEffect, useRef, useState } from 'react'
import { useSectionMotion } from './sectionMotion'
import { HomeScreen, SnakeScreen } from './PhoneScreens'
import PhoneFinish from './PhoneFinish'
import ContactDesk from './ContactDesk'
import { region } from './contactRegion'
import titleArt from './title-art.png'
import './contact.css'

export default function ContactSection({ reduced, onBack }) {
  const entrance = useSectionMotion(reduced)
  const back = useRef(null)
  const world = useRef(null)
  const [peek, setPeek] = useState(false)
  const [media] = useState(() =>
    matchMedia('(max-aspect-ratio: 1/1) and (max-width: 1024px)')
  )
  const [mobile, setMobile] = useState(media.matches)

  useEffect(() => {
    function update() {
      setMobile(media.matches)
      setPeek(false)
      if (world.current) world.current.scrollLeft = 0
    }

    media.addEventListener('change', update)
    back.current?.focus({ preventScroll: true })
    document.title = 'Contact | IRI-WORLD'

    return () => {
      media.removeEventListener('change', update)
      document.title = 'IRI-WORLD'
    }
  }, [media])

  function slideTo(next) {
    if (!mobile || !world.current) return

    const el = world.current

    el.scrollTo({
      left: next ? el.scrollWidth - el.clientWidth : 0,
      behavior: reduced ? 'instant' : 'smooth'
    })
  }

  function handleScroll() {
    const el = world.current
    if (!mobile || !el) return

    const max = el.scrollWidth - el.clientWidth
    setPeek(max > 0 && el.scrollLeft > max / 2)
  }

  return <motion.section
    className="contact-scene"
    aria-label="Contact"
    {...entrance}
  >
    <button
      ref={back}
      className="diary-back contact-back"
      type="button"
      onClick={onBack}
      aria-label="Return to the locker"
    >
      <span aria-hidden="true">↶</span>
      <span className="locker-word">locker</span>
    </button>

    <div
      className="contact-world"
      ref={world}
      onScroll={handleScroll}
    >
      <div className="contact-track">

        <div className="contact-phone" data-peek={peek}>
          <PhoneFinish />

          <img
            className="phone-title"
            src={titleArt}
            alt=""
            draggable="false"
            style={region(987,470,158,39)}
          />

          <div onFocus={() => {
            if (peek) slideTo(false)
          }}>
            <HomeScreen />
          </div>

          {mobile && <button
            type="button"
            className="phone-nav-sticker"
            inert={peek}
            style={region(691,710,102,102)}
            aria-label="Slide right to Snake"
            onClick={() => slideTo(true)}
          >
            <svg viewBox="0 0 88 88" aria-hidden="true">
              <defs>
                <linearGradient id="snake-green" x2="0" y2="1">
                  <stop stopColor="#a4d77f" />
                  <stop offset="1" stopColor="#6bb379" />
                </linearGradient>

                <path
                  id="snake-cut"
                  d="M14 46C5 36 13 20 27 22C37 5 69 6 76 25Q80 37 70 45L76 53Q86 74 58 78L27 77Q3 74 14 46Z"
                />
              </defs>

              <use
                href="#snake-cut"
                fill="#fff1d7"
                stroke="#fff1d7"
                strokeWidth="9"
              />

              <g
                stroke="#392935"
                strokeWidth="2.6"
                strokeLinejoin="round"
                strokeLinecap="round"
              >
                <use href="#snake-cut" fill="url(#snake-green)" />

                <path
                  fill="#32975e"
                  d="M29 58Q6 53 13 31Q18 22 25 34Q19 46 40 43L61 46Q78 51 72 64Q68 74 36 71Z"
                />

                <path
                  fill="url(#snake-green)"
                  d="M50 34Q19 37 29 54Q36 64 56 59Q68 58 65 66Q60 76 27 72Q10 69 14 55Q17 47 30 48"
                />

                <path
                  fill="#ffe691"
                  d="M43 42Q32 55 55 54L62 42Z"
                />

                <path
                  fill="url(#snake-green)"
                  d="M26 28C27 9 63 5 73 24Q86 48 53 48Q26 28 26 28Z"
                />

                <path
                  d="M52 37Q58 43 65 36"
                  fill="none"
                />

                <path
                  d="M59 40L62 47L66 48M62 47L61 50"
                  stroke="#df4464"
                  fill="none"
                />
              </g>

              <g fill="#2b2030">
                <ellipse cx="44" cy="30" rx="4" ry="5" />
                <ellipse cx="67" cy="28" rx="3.4" ry="4.6" />
              </g>

              <g fill="white">
                <circle cx="43" cy="28" r="1.5" />
                <circle cx="66" cy="26" r="1.4" />
              </g>

              <g fill="#ff9290">
                <ellipse cx="38" cy="37" rx="5" ry="2.6" />
                <ellipse cx="71" cy="34" rx="3" ry="2" />
              </g>

              <path
                d="M34 22Q39 16 49 16M18 59Q18 64 24 65"
                stroke="#fff7c8"
                opacity=".28"
                strokeWidth="3"
                strokeLinecap="round"
                fill="none"
              />
            </svg>
          </button>}

          <div onFocus={() => {
            if (!peek) slideTo(true)
          }}>
            <SnakeScreen />
          </div>

          {mobile && <button
            type="button"
            className="phone-nav-sticker"
            inert={!peek}
            style={region(912,706,137,109)}
            aria-label="Back to phone apps"
            onClick={() => slideTo(false)}
          >
            <svg viewBox="0 0 128 104" aria-hidden="true">
              <defs>
                <linearGradient id="phone-pink" x2="0" y2="1">
                  <stop stopColor="#f29db1" />
                  <stop offset="1" stopColor="#df738e" />
                </linearGradient>
              </defs>

              <path
                fill="#fff1d7"
                d="M9 50Q1 11 37 7Q63 3 94 5Q124 6 121 48L124 71Q124 98 96 99L41 100Q8 99 5 79Z"
              />

              <g transform="translate(64 52) scale(.88) translate(-64 -52)">
                <g
                  stroke="#402534"
                  strokeWidth="3"
                  strokeLinejoin="round"
                >
                  <path
                    fill="#b84465"
                    d="M14 74H114V82Q114 93 101 93H27Q14 93 14 82Z"
                  />

                  <path
                    fill="url(#phone-pink)"
                    d="M34 29H94L113 71Q118 86 103 86H25Q10 86 15 71Z"
                  />

                  <path
                    fill="url(#phone-pink)"
                    d="M12 33Q14 10 64 10T116 33L117 43Q117 49 109 50L91 48Q85 47 86 39L87 32Q64 25 41 32L42 39Q43 47 37 48L19 50Q11 49 11 43Z"
                  />

                  <circle cx="64" cy="59" r="22" fill="#ffedcb" />

                  <circle
                    cx="64"
                    cy="59"
                    r="10"
                    fill="#8edbd0"
                    strokeWidth="2"
                  />
                </g>

                <circle
                  cx="64"
                  cy="59"
                  r="16"
                  fill="none"
                  stroke="#643846"
                  strokeWidth="5"
                  strokeDasharray="0 10.053"
                  strokeLinecap="round"
                />

                <path
                  fill="#412838"
                  d="M64 64C53 57 61 53 64 57C67 53 75 57 64 64Z"
                />

                <path
                  d="M20 31Q24 20 48 17M54 16H63M22 73L29 58M93 36V41"
                  stroke="#ffe9d8"
                  opacity=".25"
                  fill="none"
                  strokeWidth="4"
                  strokeLinecap="round"
                />
              </g>
            </svg>
          </button>}
        </div>

        <div className="contact-snap contact-snap-left" aria-hidden="true" />
        <div className="contact-snap contact-snap-right" aria-hidden="true" />

      </div>
    </div>

    <ContactDesk />
  </motion.section>
}