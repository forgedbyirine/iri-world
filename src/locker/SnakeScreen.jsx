import { useEffect, useState } from 'react'
import { region } from './contactRegion'

const directions = { Up: [0,-1], Right: [1,0], Down: [0,1], Left: [-1,0] }
const initial = {
  body: [[8,7]],
  food: [16,7], heading: 'Right', status: 'idle',
}

function tick(game) {
  if (game.status !== 'running') return game
  const heading = game.turn || game.heading
  const [dx,dy] = directions[heading]
  const x = game.body[0][0]+dx, y = game.body[0][1]+dy
  const ate = x === game.food[0] && y === game.food[1]
  const body = ate ? [...game.body] : game.body.slice(0,-1)
  if (x<0 || x>=24 || y<0 || y>=15 || body.some(([a,b]) => a===x && b===y))
    return { ...game, status: 'over' }
  body.unshift([x,y])
  let food = game.food
  if (ate) {
    const free = Array.from({length:360}, (_,i) => [i%24,Math.floor(i/24)])
      .filter(([a,b]) => !body.some(([u,v]) => a===u && b===v))
    food = free[Math.floor(Math.random()*free.length)]
  }
  return { body, food, heading, status: food ? 'running' : 'won' }
}

// Each row is a five-bit mask on the LCD.
const glyphs = {
  S:[15,16,16,14,1,1,30], N:[17,25,25,21,19,19,17], A:[14,17,17,31,17,17,17],
  K:[17,18,20,24,20,18,17], E:[31,16,16,30,16,16,31], C:[15,16,16,16,16,16,15],
  O:[14,17,17,17,17,17,14], R:[30,17,17,30,20,18,17], G:[15,16,16,23,17,17,15],
  M:[17,27,21,21,17,17,17], V:[17,17,17,17,17,10,4], Y:[17,17,10,4,4,4,4],
  U:[17,17,17,17,17,17,14], W:[17,17,17,21,21,21,10], '!':[4,4,4,4,4,0,4],
  0:[14,17,19,21,25,17,14], 1:[4,12,4,4,4,4,14], 2:[14,17,1,2,4,8,31],
  3:[30,1,1,14,1,1,30], 4:[2,6,10,18,31,2,2], 5:[31,16,16,30,1,1,30],
  6:[14,16,16,30,17,17,14], 7:[31,1,2,4,8,8,8], 8:[14,17,17,14,17,17,14],
  9:[14,17,17,15,1,1,14],
}

function Pixels({ text, ...props }) {
  let path = ''
  for (let i=0; i<text.length; i++) {
    glyphs[text[i]]?.forEach((row,y) => {
      for (let x=0; x<5; x++) {
        if (row & (16 >> x)) path += `M${i*6+x} ${y}h1v1h-1z`
      }
    })
  }
  return <svg viewBox={`0 0 ${text.length*6-1} 7`} role="img" aria-label={text} {...props}>
    <path d={path} fill="currentColor" shapeRendering="crispEdges"/>
  </svg>
}

export default function SnakeScreen() {
  const [game, setGame] = useState(initial)
  const running = game.status === 'running'
  const ended = ['over','won'].includes(game.status)
  function steer(turn) {
    setGame(g => {
      const [x,y] = directions[g.heading]
      const [dx,dy] = directions[turn]
      return g.turn || x*dx+y*dy !== 0 ? g : { ...g, turn }
    })
  }
  useEffect(() => {
    if (!running) return
    const timer = setInterval(() => setGame(tick), 200)
    function key(e) {
      const turn = e.key.replace(/^Arrow/, '')
      if (Object.hasOwn(directions, turn) && !e.target.closest('.contact-app')) {
        e.preventDefault()
        steer(turn)
      }
    }
    window.addEventListener('keydown', key)
    return () => { clearInterval(timer); window.removeEventListener('keydown', key) }
  }, [running])

  return <section aria-label="Snake">
    <div className="snake-display" style={region(907,210,324,255)}>
      <Pixels text="SNAKE" width="36%"/>
      <output><Pixels text={'SCORE ' + String(game.body.length - initial.body.length).padStart(4,'0')} width="100%"/></output>
    </div>
    <svg className="contact-board" style={region(929,273,281,168)} viewBox="0 0 240 150" preserveAspectRatio="none">
      {game.body.map(([x,y]) => <path key={x+'-'+y} transform={`translate(${x*10} ${y*10})`}
        fill="currentColor" fillRule="evenodd" d="M0 0h9v9H0zM4 2h2v3H4z" />)}
      {game.food && <g transform={`translate(${game.food[0]*10} ${game.food[1]*10})`}>
        <path fill="currentColor" d="M4 0h2v2H4zM6 0h3v1H6zM2 2h6v1h2v5H8v2H2V8H0V3h2z" />
        <path fill="#bac18c" d="M2 4h2v2H2z"/>
      </g>}
      {ended && <g>
        <rect x="37" y="62" width="166" height="26" fill="#bac18c"/>
        <Pixels x="45" y="66" width="150" height="18" text={game.status === 'won' ? 'YOU WON!' : 'GAME OVER'}/>
      </g>}
    </svg>
    {Object.entries(directions).map(([name,[dx,dy]]) => <button key={name}
      className="contact-key" aria-label={name} style={region(966+dx*48,566+dy*48,54,52)}
      onClick={() => steer(name)} />)}
    <button className="contact-key" aria-label={running ? 'Pause' : 'Start'} style={region(1093,539,136,50)}
      onClick={() => setGame({ ...(ended ? initial : game), status: running ? 'paused' : 'running' })}>
      {running ? 'PAUSE' : 'START'}
    </button>
    <button className="contact-key" aria-label="Restart" style={region(1093,602,136,50)}
      onClick={() => setGame({ ...initial, status: 'running' })}>RESTART</button>
  </section>
}

