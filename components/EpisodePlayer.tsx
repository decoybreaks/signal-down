import { episodeCode, type Episode } from '@/lib/episodes';
import { asset } from '@/lib/paths';
import { site } from '@/site.config';
import AudioPlayer from './AudioPlayer';
import MixcloudEmbed from './MixcloudEmbed';
import Tracklist from './Tracklist';

/**
 * Shows the player an episode asks for in its manifest.json:
 *   player: own      -> our HTML5 player (needs mp3)
 *   player: mixcloud -> Mixcloud embed (needs mixcloud)
 *   player: both     -> our player, with a Listen on Mixcloud button
 * Falls back to whichever source exists if the chosen one is missing.
 */
export default function EpisodePlayer({
  episode,
  showTracklist = true,
}: {
  episode: Episode;
  showTracklist?: boolean;
}) {
  const { mp3, mixcloud, player } = episode;
  const useOwn = !!mp3 && (player !== 'mixcloud' || !mixcloud);
  const useEmbed = !!mixcloud && (player === 'mixcloud' || !mp3);
  const code = episodeCode(episode.number);

  return (
    <div className="episode-player">
      {useOwn && (
        <AudioPlayer
          src={asset(mp3!)}
          title={episode.title}
          code={code}
          artist={site.artist}
          cover={episode.cover ? asset(episode.cover) : undefined}
          tracklist={showTracklist ? episode.tracklist : []}
        />
      )}

      {useEmbed && (
        <>
          <MixcloudEmbed url={mixcloud!} title={episode.title} />
          {showTracklist && episode.tracklist.length > 0 && <Tracklist tracks={episode.tracklist} />}
        </>
      )}

      {!useOwn && !useEmbed && <p className="muted">Audio coming soon.</p>}

      <div className="episode-actions">
        {mixcloud && player === 'both' && (
          <a className="btn" href={mixcloud} target="_blank" rel="noopener">
            Listen on Mixcloud
          </a>
        )}
        {mp3 && episode.download && (
          <a className="btn btn-primary" href={asset(mp3)} download>
            Download MP3
          </a>
        )}
      </div>
    </div>
  );
}
