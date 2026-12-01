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

    // Method 1: Instagram Public GraphQL Endpoint
    try {
      const gqlUrl = `https://www.instagram.com/graphql/query/?query_hash=b3055c01b4b222b8a47dc12b090e4e64&variables=${encodeURIComponent(JSON.stringify({ shortcode }))}`;
      const r1 = await fetch(gqlUrl, {
        headers: {
          'User-Agent': 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_4 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.4 Mobile/15E148 Safari/604.1',
          'X-IG-App-ID': '936619743392459',
          'Accept': '*/*',
        }
      });
      const json1 = await r1.json();
      videoUrl = json1?.data?.shortcode_media?.video_url || null;
    } catch (_) {}

    // Method 2: Instagram Embed Page Scraping
    if (!videoUrl) {
      try {
        const r2 = await fetch(`https://www.instagram.com/p/${shortcode}/embed/captioned/`, {
          headers: {
            'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36',
            'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
          }
        });
        const html = await r2.text();
        const m = html.match(/"video_url":"([^"]+)"/) || html.match(/src="(https:\/\/[^"]+\.mp4[^"]*)"/);
        if (m && m[1]) {
          videoUrl = m[1].replace(/\\u0026/g, '&').replace(/\\\//g, '/').replace(/&amp;/g, '&');
        }
      } catch (_) {}
    }

    // Method 3: Public Media Extractor Fallback
    if (!videoUrl) {
      try {
        const r3 = await fetch('https://v3.igdownloader.app/api/ajaxSearch', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/x-www-form-urlencoded; charset=UTF-8',
            'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
            'Origin': 'https://igdownloader.app',
            'Referer': 'https://igdownloader.app/',
          },
          body: new URLSearchParams({ q: cleanUrl, t: 'media', lang: 'en' }).toString(),
        });
        const json3 = await r3.json();
        if (json3 && json3.data) {
          const hrefMatch = json3.data.match(/href="(https:\/\/[^"]+)"[^>]*title="Download Video"/i)
            || json3.data.match(/href="(https:\/\/d\.rapidcdn\.app[^"]+)"/i)
            || json3.data.match(/href="(https:\/\/[^"]+\.mp4[^"]*)"/i);
          if (hrefMatch && hrefMatch[1]) {
            videoUrl = hrefMatch[1].replace(/&amp;/g, '&');
          }
        }
      } catch (_) {}
    }

    if (!videoUrl) {
      return res.status(422).json({
        error: 'Could not extract video. Ensure the Reel is Public or try another link.'
      });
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
