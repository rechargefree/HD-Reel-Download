export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  if (req.method === 'OPTIONS') return res.status(200).end();

  try {
    const body = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : (req.body || {});
    const rawUrl = (body.url || '').trim();
    const match = rawUrl.match(/\/(?:reels?|p|tv)\/([A-Za-z0-9_-]+)/i);

    if (!match || !match[1]) {
      return res.status(400).json({ error: 'Invalid Instagram Reel URL.' });
    }

    const shortcode = match[1];
    const cleanUrl = `https://www.instagram.com/reel/${shortcode}/`;
    let videoUrl = null;

    try {
      const r = await fetch(`https://www.instagram.com/p/${shortcode}/embed/captioned/`, {
        headers: {
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/124.0.0.0 Safari/537.36',
          'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8'
        }
      });
      const html = await r.text();
      const m = html.match(/"video_url":"([^"]+)"/) || html.match(/src="(https:\/\/[^"]+\.mp4[^"]*)"/);
      if (m && m[1]) {
        videoUrl = m[1].replace(/\\u0026/g, '&').replace(/\\\//g, '/').replace(/&amp;/g, '&');
      }
    } catch (_) {}

    if (!videoUrl) {
      for (const api of ['https://api.cobalt.tools/', 'https://cobalt-api.kwiatekmiki.com/']) {
        try {
          const resp = await fetch(api, {
            method: 'POST',
            headers: { 'Accept': 'application/json', 'Content-Type': 'application/json' },
            body: JSON.stringify({ url: cleanUrl, videoQuality: '1080' })
          });
          const data = await resp.json();
          if (data && data.url) {
            videoUrl = data.url;
            break;
          }
        } catch (_) {}
      }
    }

    if (!videoUrl) {
      return res.status(422).json({ error: 'Reel is private or temporarily blocked. Try again.' });
    }

    return res.status(200).json({
      videoUrl,
      shortcode,
      fileName: `InstaReel_${shortcode}_1080p_HD.mp4`
    });
  } catch {
    return res.status(500).json({ error: 'Server error while processing Reel.' });
  }
}
