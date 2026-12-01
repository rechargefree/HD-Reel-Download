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

    const backendRes = await fetch('https://hd-reel-download.onrender.com/extract', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ url: cleanUrl }),
    });

    const data = await backendRes.json();

    if (!backendRes.ok || !data.videoUrl) {
      return res.status(422).json({
        error: data.detail || 'Could not extract video. Make sure the Reel is Public.'
      });
    }

    return res.status(200).json({
      videoUrl: data.videoUrl,
      shortcode,
      fileName: `InstaReel_${shortcode}_1080p_HD.mp4`
    });
  } catch {
    return res.status(500).json({ error: 'Server error while connecting to extractor.' });
  }
}
