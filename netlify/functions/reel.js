exports.handler = async (event) => {
  const headers = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'Content-Type', 'Content-Type': 'application/json' };
  if (event.httpMethod === 'OPTIONS') return { statusCode: 200, headers, body: '' };
  try {
    const { url = '' } = JSON.parse(event.body || '{}');
    const match = url.trim().match(/\/(?:reels?|p|tv)\/([A-Za-z0-9_-]+)/i);
    if (!match) return { statusCode: 400, headers, body: JSON.stringify({ error: 'Invalid Instagram Reel URL.' }) };
    const shortcode = match[1];
    const cleanUrl = `https://www.instagram.com/reel/${shortcode}/`;
    let videoUrl = null;
    try {
      const r = await fetch(`https://www.instagram.com/p/${shortcode}/embed/captioned/`, {
        headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/124.0.0.0 Safari/537.36' }
      });
      const html = await r.text();
      const m = html.match(/"video_url":"([^"]+)"/) || html.match(/src="(https:\/\/[^"]+\.mp4[^"]*)"/);
      if (m) videoUrl = m[1].replace(/\\u0026/g, '&').replace(/\\\//g, '/').replace(/&amp;/g, '&');
    } catch (_) {}
    if (!videoUrl) {
      for (const api of ['https://api.cobalt.tools/', 'https://cobalt-api.kwiatekmiki.com/']) {
        try {
          const res = await fetch(api, {
            method: 'POST',
            headers: { 'Accept': 'application/json', 'Content-Type': 'application/json' },
            body: JSON.stringify({ url: cleanUrl, videoQuality: '1080' })
          });
          const data = await res.json();
          if (data?.url) { videoUrl = data.url; break; }
        } catch (_) {}
      }
    }
    if (!videoUrl) return { statusCode: 422, headers, body: JSON.stringify({ error: 'Reel is private or temporarily blocked. Try again.' }) };
    return { statusCode: 200, headers, body: JSON.stringify({ videoUrl, shortcode, fileName: `InstaReel_${shortcode}_1080p_HD.mp4` }) };
  } catch {
    return { statusCode: 500, headers, body: JSON.stringify({ error: 'Server error.' }) };
  }
};
