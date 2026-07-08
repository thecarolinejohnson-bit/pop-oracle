// Spotify Authorization Code + PKCE flow (no client secret needed in the browser)

const CLIENT_ID = import.meta.env.VITE_SPOTIFY_CLIENT_ID;
const REDIRECT_URI = window.location.origin + '/';
const SCOPES = 'user-top-read';

function randomString(length) {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
  const values = crypto.getRandomValues(new Uint8Array(length));
  return Array.from(values, (v) => chars[v % chars.length]).join('');
}

async function sha256Base64Url(input) {
  const data = new TextEncoder().encode(input);
  const digest = await crypto.subtle.digest('SHA-256', data);
  return btoa(String.fromCharCode(...new Uint8Array(digest)))
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '');
}

export async function beginLogin() {
  const verifier = randomString(64);
  const challenge = await sha256Base64Url(verifier);
  localStorage.setItem('spotify_verifier', verifier);

  const params = new URLSearchParams({
    client_id: CLIENT_ID,
    response_type: 'code',
    redirect_uri: REDIRECT_URI,
    scope: SCOPES,
    code_challenge_method: 'S256',
    code_challenge: challenge,
  });
  window.location.href = `https://accounts.spotify.com/authorize?${params}`;
}

// Call on page load. Returns an access token if we just came back from Spotify, else null.
export async function handleRedirect() {
  const params = new URLSearchParams(window.location.search);
  const code = params.get('code');
  if (!code) return null;

  const verifier = localStorage.getItem('spotify_verifier');
  if (!verifier) return null;

  const body = new URLSearchParams({
    client_id: CLIENT_ID,
    grant_type: 'authorization_code',
    code,
    redirect_uri: REDIRECT_URI,
    code_verifier: verifier,
  });

  const res = await fetch('https://accounts.spotify.com/api/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body,
  });

  // Clean the URL so refreshing doesn't retry a used code
  window.history.replaceState({}, '', REDIRECT_URI);
  localStorage.removeItem('spotify_verifier');

  if (!res.ok) throw new Error('Spotify login failed. Try tapping in again.');
  const data = await res.json();
  return data.access_token;
}

async function spotifyGet(path, token) {
  const res = await fetch(`https://api.spotify.com/v1${path}`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!res.ok) throw new Error('Could not read your Spotify data.');
  return res.json();
}

// Pulls everything the oracle needs in one go
export async function readListeningData(token) {
  const [me, topArtists, topTracks] = await Promise.all([
    spotifyGet('/me', token),
    spotifyGet('/me/top/artists?limit=15&time_range=medium_term', token),
    spotifyGet('/me/top/tracks?limit=15&time_range=medium_term', token),
  ]);

  const genreCounts = {};
  for (const artist of topArtists.items) {
    for (const g of artist.genres) genreCounts[g] = (genreCounts[g] || 0) + 1;
  }
  const genres = Object.entries(genreCounts)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 8)
    .map(([g]) => g);

  return {
    displayName: me.display_name || 'mystery listener',
    artists: topArtists.items.map((a) => a.name),
    tracks: topTracks.items.map((t) => `${t.name} — ${t.artists.map((a) => a.name).join(', ')}`),
    genres,
  };
}
