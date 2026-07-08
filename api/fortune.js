// Vercel serverless function — keeps the Anthropic API key off the client.
// Set ANTHROPIC_API_KEY in your Vercel project's environment variables.

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Use POST' });
  }

  const { displayName, artists, tracks, genres } = req.body || {};
  if (!Array.isArray(artists) || artists.length === 0) {
    return res.status(400).json({ error: 'No listening data provided' });
  }

  const prompt = `You are the Pop Oracle: a glamorous, warm, slightly cheeky carnival fortune teller in a hot-pink booth. You read auras from music taste. Your voice is playful pop-girl internet speak, affectionate, never mean, no hashtags, minimal emoji (one heart or sparkle max per field).

Here is the visitor's Spotify data:
Name: ${displayName}
Top genres: ${genres.join(', ') || 'unknown'}
Top artists: ${artists.slice(0, 12).join(', ')}
Top tracks: ${tracks.slice(0, 12).join(' | ')}

Write their aura reading. Respond with ONLY a JSON object, no markdown fences, no preamble, with exactly these keys:
{
  "auraName": "2-4 word iconic aura name, title case, e.g. 'Glitter Heartbreak Baroque'",
  "auraColorA": "a hex color matching the vibe",
  "auraColorB": "a second complementary hex color",
  "reading": "3-4 sentences reading their aura from their actual artists/genres. Reference at least two specific artists or tracks by name. Fond, specific, a little funny.",
  "mainCharacterMoment": "one sentence predicting an iconic moment coming their way, tied to their music taste",
  "luckyTrack": "one track from their list, formatted 'Track Name — Artist'",
  "affirmation": "a short one-line affirmation in the oracle's voice, lowercase"
}`;

  try {
    const response = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'x-api-key': process.env.ANTHROPIC_API_KEY,
        'anthropic-version': '2023-06-01',
        'content-type': 'application/json',
      },
      body: JSON.stringify({
        model: 'claude-sonnet-4-6',
        max_tokens: 800,
        messages: [{ role: 'user', content: prompt }],
      }),
    });

    if (!response.ok) {
      const detail = await response.text();
      console.error('Anthropic API error:', detail);
      return res.status(502).json({ error: 'The oracle is resting. Try again in a moment.' });
    }

    const data = await response.json();
    const text = data.content
      .map((block) => (block.type === 'text' ? block.text : ''))
      .join('')
      .replace(/```json|```/g, '')
      .trim();

    const fortune = JSON.parse(text);
    return res.status(200).json(fortune);
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: 'The crystal ball fogged up. Try again.' });
  }
}
