type Props = { url: string; title: string };

/** Mixcloud's widget wants the show path, e.g. "/decoy/signal-down-001/". */
function feedPath(url: string): string {
  try {
    return new URL(url).pathname;
  } catch {
    return url;
  }
}

export default function MixcloudEmbed({ url, title }: Props) {
  const src = `https://player-widget.mixcloud.com/widget/iframe/?hide_cover=1&light=0&feed=${encodeURIComponent(feedPath(url))}`;

  return (
    <iframe
      className="mixcloud"
      title={`${title} on Mixcloud`}
      src={src}
      width="100%"
      height="120"
      loading="lazy"
      allow="autoplay; encrypted-media"
    />
  );
}
