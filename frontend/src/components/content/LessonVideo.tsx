import { useCallback, useEffect, useRef, useState } from "react";
import { ExternalLink, Video } from "lucide-react";

type Embed = { provider: "youtube" | "vimeo"; url: string };
type YouTubePlayer = {
  getCurrentTime: () => number;
  getPlayerState: () => number;
  destroy: () => void;
};
type YouTubeApi = {
  PlayerState: { PLAYING: number };
  Player: new (
    element: HTMLIFrameElement,
    options: { events: { onReady: () => void } }
  ) => YouTubePlayer;
};

declare global {
  interface Window {
    YT?: YouTubeApi;
    onYouTubeIframeAPIReady?: () => void;
  }
}

let youtubeApiPromise: Promise<void> | null = null;

function loadYouTubeApi() {
  if (window.YT) return Promise.resolve();
  if (youtubeApiPromise) return youtubeApiPromise;

  youtubeApiPromise = new Promise<void>((resolve, reject) => {
    const previousCallback = window.onYouTubeIframeAPIReady;
    window.onYouTubeIframeAPIReady = () => {
      previousCallback?.();
      resolve();
    };

    if (!document.querySelector("script[data-youtube-iframe-api]")) {
      const script = document.createElement("script");
      script.src = "https://www.youtube.com/iframe_api";
      script.async = true;
      script.dataset.youtubeIframeApi = "true";
      script.onerror = () => reject(new Error("Could not load YouTube player API."));
      document.head.appendChild(script);
    }
  }).catch((error) => {
    youtubeApiPromise = null;
    throw error;
  });

  return youtubeApiPromise;
}

function getEmbed(rawUrl: string): Embed | null {
  try {
    const url = new URL(rawUrl);
    const host = url.hostname.toLowerCase().replace(/^www\./, "");

    if (["youtube.com", "m.youtube.com", "youtube-nocookie.com"].includes(host)) {
      const videoId = url.searchParams.get("v") || url.pathname.match(/^\/(?:embed|shorts|live)\/([\w-]{11})/)?.[1];
      return videoId && /^[\w-]{11}$/.test(videoId)
        ? { provider: "youtube", url: `https://www.youtube-nocookie.com/embed/${videoId}?enablejsapi=1&origin=${encodeURIComponent(window.location.origin)}` }
        : null;
    }

    if (host === "youtu.be") {
      const videoId = url.pathname.slice(1).split("/")[0];
      return /^[\w-]{11}$/.test(videoId)
        ? { provider: "youtube", url: `https://www.youtube-nocookie.com/embed/${videoId}?enablejsapi=1&origin=${encodeURIComponent(window.location.origin)}` }
        : null;
    }

    if (host === "vimeo.com" || host === "player.vimeo.com") {
      const videoId = url.pathname.match(/\/(?:video\/)?(\d+)/)?.[1];
      if (!videoId) return null;
      const embedUrl = new URL(`https://player.vimeo.com/video/${videoId}`);
      embedUrl.searchParams.set("api", "1");
      embedUrl.searchParams.set("player_id", "learnsphere-lesson-video");
      const privateHash = url.searchParams.get("h");
      if (privateHash) embedUrl.searchParams.set("h", privateHash);
      return { provider: "vimeo", url: embedUrl.toString() };
    }

    return null;
  } catch {
    return null;
  }
}

export default function LessonVideo({
  title,
  url,
  onWatchedSeconds,
}: {
  title: string;
  url: string;
  onWatchedSeconds: (seconds: number) => void;
}) {
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const pendingSeconds = useRef(0);
  const lastMediaTime = useRef<number | null>(null);
  const playing = useRef(false);
  const [failed, setFailed] = useState(false);
  const embed = getEmbed(url);

  const flushWatchTime = useCallback(() => {
    const wholeSeconds = Math.floor(pendingSeconds.current);
    if (wholeSeconds > 0) {
      pendingSeconds.current -= wholeSeconds;
      onWatchedSeconds(wholeSeconds);
    }
  }, [onWatchedSeconds]);

  const addPlaybackDelta = useCallback((currentTime: number) => {
    const previousTime = lastMediaTime.current;
    lastMediaTime.current = currentTime;
    if (!playing.current || previousTime === null) return;
    const delta = currentTime - previousTime;
    // Ignore seeks, buffering jumps, and invalid clocks; only count real playback.
    if (delta > 0 && delta <= 2.5) {
      pendingSeconds.current += delta;
      if (pendingSeconds.current >= 15) flushWatchTime();
    }
  }, [flushWatchTime]);

  useEffect(() => {
    if (embed?.provider !== "youtube" || !iframeRef.current) return;
    let disposed = false;
    let player: YouTubePlayer | null = null;
    let intervalId = 0;
    let wasPlaying = false;

    void loadYouTubeApi().then(() => {
      if (disposed || !iframeRef.current || !window.YT) return;
      player = new window.YT.Player(iframeRef.current, {
        events: {
          onReady: () => {
            if (disposed || !player) return;
            intervalId = window.setInterval(() => {
              if (!player) return;
              const isPlaying = player.getPlayerState() === window.YT?.PlayerState.PLAYING;
              playing.current = isPlaying;
              if (isPlaying) addPlaybackDelta(player.getCurrentTime());
              if (wasPlaying && !isPlaying) {
                flushWatchTime();
                lastMediaTime.current = null;
              }
              wasPlaying = isPlaying;
            }, 1000);
          },
        },
      });
    }).catch(() => setFailed(true));

    return () => {
      disposed = true;
      window.clearInterval(intervalId);
      playing.current = false;
      flushWatchTime();
      player?.destroy();
    };
  }, [addPlaybackDelta, embed?.provider, flushWatchTime, url]);

  useEffect(() => {
    if (embed?.provider !== "vimeo" || !iframeRef.current) return;
    const frame = iframeRef.current;
    const send = (method: string, value?: string) => {
      frame.contentWindow?.postMessage(JSON.stringify({ method, value }), "https://player.vimeo.com");
    };
    const handleMessage = (event: MessageEvent) => {
      if (event.source !== frame.contentWindow || event.origin !== "https://player.vimeo.com") return;
      let message: { event?: string; data?: { seconds?: number } };
      try {
        message = typeof event.data === "string" ? JSON.parse(event.data) : event.data;
      } catch {
        return;
      }
      if (message.event === "ready") send("addEventListener", "timeupdate");
      if (message.event === "play") {
        playing.current = true;
        lastMediaTime.current = null;
      } else if (message.event === "pause" || message.event === "ended") {
        playing.current = false;
        lastMediaTime.current = null;
        flushWatchTime();
      } else if (message.event === "timeupdate" && typeof message.data?.seconds === "number") {
        addPlaybackDelta(message.data.seconds);
      }
    };
    window.addEventListener("message", handleMessage);
    return () => {
      window.removeEventListener("message", handleMessage);
      playing.current = false;
      flushWatchTime();
    };
  }, [addPlaybackDelta, embed?.provider, flushWatchTime, url]);

  useEffect(() => {
    const flushOnExit = () => {
      if (document.visibilityState === "hidden") flushWatchTime();
    };
    document.addEventListener("visibilitychange", flushOnExit);
    return () => {
      document.removeEventListener("visibilitychange", flushOnExit);
      flushWatchTime();
    };
  }, [flushWatchTime]);

  return (
    <div className="overflow-hidden rounded-2xl bg-slate-950 shadow-sm">
      <div className="flex items-center gap-2 border-b border-white/10 px-4 py-3 text-sm font-medium text-white">
        <Video size={17} /> Lesson Video
      </div>
      {embed ? (
        <div className="aspect-video w-full bg-black">
          <iframe
            ref={iframeRef}
            src={embed.url}
            title={`${title} video`}
            className="h-full w-full border-0"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
            allowFullScreen
            referrerPolicy="strict-origin-when-cross-origin"
          />
        </div>
      ) : (
        <video
          src={url}
          controls
          preload="metadata"
          onPlay={() => {
            playing.current = true;
            lastMediaTime.current = null;
          }}
          onPause={() => {
            playing.current = false;
            lastMediaTime.current = null;
            flushWatchTime();
          }}
          onEnded={() => {
            playing.current = false;
            lastMediaTime.current = null;
            flushWatchTime();
          }}
          onTimeUpdate={(event) => addPlaybackDelta(event.currentTarget.currentTime)}
          onError={() => setFailed(true)}
          className="aspect-video w-full bg-black"
        >
          Your browser does not support video playback.
        </video>
      )}
      {failed && (
        <p role="alert" className="border-t border-white/10 px-4 py-3 text-xs text-rose-200">
          Video playback or watch-time tracking could not start. Try the source link below, or reload the lesson.
        </p>
      )}
      <div className="border-t border-white/10 px-4 py-2.5">
        <a href={url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-300 hover:text-white">
          Open video source <ExternalLink size={13} />
        </a>
      </div>
    </div>
  );
}
