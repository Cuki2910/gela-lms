export function getSafeVideoEmbed(url: string) {
  try {
    const parsed = new URL(url);
    const host = parsed.hostname.toLowerCase().replace(/^www\./, '');
    const youtubeId = host === 'youtu.be'
      ? parsed.pathname.slice(1)
      : host === 'youtube.com' || host === 'm.youtube.com' || host === 'youtube-nocookie.com'
        ? parsed.searchParams.get('v') ?? parsed.pathname.match(/^\/(?:embed|shorts)\/([^/?]+)/)?.[1]
        : null;
    if (youtubeId && /^[A-Za-z0-9_-]{6,}$/.test(youtubeId)) {
      return `https://www.youtube.com/embed/${youtubeId}?feature=oembed&rel=0`;
    }

    if (host === 'vimeo.com' || host === 'player.vimeo.com') {
      const vimeoId = parsed.pathname.match(/\/(?:video\/)?(\d+)/)?.[1];
      if (vimeoId) return `https://player.vimeo.com/video/${vimeoId}`;
    }
  } catch {
    return null;
  }
  return null;
}

export function getSafeExternalVideoUrl(url: string) {
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'https:' ? parsed.href : null;
  } catch {
    return null;
  }
}
