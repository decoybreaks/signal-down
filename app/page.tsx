import Link from "next/link";
import EpisodeCard from "@/components/EpisodeCard";
import EpisodePlayer from "@/components/EpisodePlayer";
import { episodeCode, formatDate, getEpisodes } from "@/lib/episodes";
import { site } from "@/site.config";

export default async function Home() {
  const episodes = await getEpisodes();
  const [latest, ...rest] = episodes;

  return (
    <>
      <section className="hero">
        <p className="eyebrow">Monthly · mixed by {site.artist}</p>
        <h1>
          Drum &amp; bass <span className="accent">classics</span>, one hour a month.
        </h1>
        <p className="lede">{site.description}</p>
      </section>

      {latest ? (
        <section aria-labelledby="latest">
          <h2 id="latest">
            Latest: {episodeCode(latest.number)}{" "}
            <Link href={`/episodes/${latest.slug}/`}>{latest.title}</Link>
          </h2>
          <p className="muted mono">{formatDate(latest.date)}</p>
          <EpisodePlayer episode={latest} />
        </section>
      ) : (
        <p className="muted">The first episode lands soon.</p>
      )}

      {rest.length > 0 && (
        <section aria-labelledby="previous">
          <h2 id="previous">Previous episodes</h2>
          <div className="grid">
            {rest.slice(0, 6).map((e) => (
              <EpisodeCard key={e.slug} episode={e} />
            ))}
          </div>
          {rest.length > 6 && (
            <p>
              <Link href="/episodes/">All episodes</Link>
            </p>
          )}
        </section>
      )}
    </>
  );
}
