// Optional browser playback for Spotify Premium. No client secret or stored access token.
export const clientId = import.meta.env.VITE_SPOTIFY_CLIENT_ID
const redirect = location.origin + '/music'
const stateKey = 'iri-music-pkce'
const encode = bytes => btoa(String.fromCharCode(...bytes)).replaceAll('+','-').replaceAll('/','_').replace(/=+$/,'')
const random = () => encode(crypto.getRandomValues(new Uint8Array(48)))

export async function authorize() {
  const verifier = random()
  const state = random()
  const hash = await crypto.subtle.digest('SHA-256',new TextEncoder().encode(verifier))
  sessionStorage.setItem(stateKey,JSON.stringify({state,verifier}))
  location.assign('https://accounts.spotify.com/authorize?' + new URLSearchParams({
    client_id:clientId, response_type:'code', redirect_uri:redirect,
    scope:'streaming user-read-private user-read-email user-modify-playback-state',
    code_challenge_method:'S256', code_challenge:encode(new Uint8Array(hash)), state,
  }))
}

async function exchange(params) {
  const result = await fetch('https://accounts.spotify.com/api/token',{
    method:'POST',body:new URLSearchParams({client_id:clientId,...params}),
  })
  if (!result.ok) throw Error('Spotify sign-in failed')
  return result.json()
}

let pending
export function callback() {
  if (!clientId) return null
  if (pending) return pending
  const query = new URLSearchParams(location.search)
  if (!query.has('state') || !(query.has('code') || query.has('error'))) return null
  const saved = JSON.parse(sessionStorage.getItem(stateKey) || 'null')
  if (!saved || saved.state !== query.get('state')) return null
  sessionStorage.removeItem(stateKey)
  history.replaceState(history.state,'',redirect)
  pending = query.has('code') ? exchange({
    grant_type:'authorization_code', code:query.get('code'),
    code_verifier:saved.verifier, redirect_uri:redirect,
  }) : Promise.reject(Error('Cancelled'))
  return pending
}

let sdk
function loadSdk() {
  sdk ??= new Promise((resolve,reject) => {
    window.onSpotifyWebPlaybackSDKReady = () => resolve(window.Spotify)
    const script = document.createElement('script')
    script.src = 'https://sdk.scdn.co/spotify-player.js'
    script.onerror = reject
    document.body.append(script)
  })
  return sdk
}

export function forgetSession() { pending = null }

export async function connect(auth, onState, fail, signal) {
  const [Spotify, credentials] = await Promise.all([loadSdk(),auth])
  if (signal.aborted) return
  let tokens = credentials
  let expires = Date.now()+tokens.expires_in*1000
  async function token() {
    if (Date.now() > expires - 60000) {
      tokens = {...tokens,...await exchange({grant_type:'refresh_token',refresh_token:tokens.refresh_token})}
      expires = Date.now()+tokens.expires_in*1000
    }
    return tokens.access_token
  }
  const player = new Spotify.Player({
    name:'IRI-WORLD CD player', volume:.75,
    getOAuthToken:cb => token().then(cb).catch(fail),
  })
  signal.addEventListener('abort',() => player.disconnect(),{once:true})
  let source
  player.addListener('player_state_changed',state => {
    if (source && !signal.aborted && state) onState(state)
  })
  for (const event of ['account_error','authentication_error','initialization_error','playback_error','not_ready']) {
    player.addListener(event,fail)
  }
  return new Promise((resolve,reject) => {
    player.addListener('ready',({device_id}) => resolve({
      ...Object.fromEntries(['pause','resume','seek','setVolume','previousTrack','nextTrack'].map(key => [key,
        value => player[key](value).catch(fail)])),
      clear() {
        if (!source) return
        source = null
        player.pause().catch(fail)
      },
      async toggle(uri) {
        try {
          await player.activateElement()
          if (source === uri) return await player.togglePlay()
          source = uri
          const result = await fetch('https://api.spotify.com/v1/me/player/play?device_id='+encodeURIComponent(device_id),{
            method:'PUT', headers:{Authorization:'Bearer '+await token(),'Content-Type':'application/json'},
            signal,
            body:JSON.stringify(uri.startsWith('spotify:track:') ? {uris:[uri]} : {context_uri:uri}),
          })
          if (!result.ok) return fail()
        } catch { fail() }
      },
      async refresh() {
        if (!source) return
        const state = await player.getCurrentState().catch(() => null)
        if (source && state && !signal.aborted) onState(state)
      },
    }))
    player.connect().then(ok => { if (!ok) reject(Error('Player unavailable')) }).catch(reject)
  })
}
