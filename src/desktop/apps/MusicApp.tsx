import React, { useEffect, useMemo, useRef, useState } from 'react';
import { musicLibrary } from '../content/music';
import { Track } from '../content/types';
import {
    MusicIcon,
    NextIcon,
    PauseIcon,
    PlayIcon,
    PrevIcon,
    VolumeIcon,
} from '../icons';
import { safeUrl } from '../util';

const ALL_TRACKS = '__all__';
const VOLUME_KEY = 'desktop.music.volume';

const formatTime = (seconds: number) => {
    if (!Number.isFinite(seconds) || seconds < 0) return '0:00';
    const m = Math.floor(seconds / 60);
    const s = Math.floor(seconds % 60);
    return `${m}:${s < 10 ? '0' : ''}${s}`;
};

const readVolume = () => {
    try {
        const v = parseFloat(window.localStorage.getItem(VOLUME_KEY) || '');
        return Number.isFinite(v) ? Math.min(1, Math.max(0, v)) : 0.7;
    } catch {
        return 0.7;
    }
};

/** Deterministic two-colour cover for tracks without artwork. */
const coverStyle = (seed: string): React.CSSProperties => {
    let h = 0;
    for (let i = 0; i < seed.length; i++) h = (h * 31 + seed.charCodeAt(i)) % 360;
    return {
        background: `linear-gradient(135deg, hsl(${h} 55% 48%), hsl(${(h + 70) % 360} 50% 22%))`,
    };
};

const Cover: React.FC<{ track?: Track | null; label: string; size: number }> = ({
    track,
    label,
    size,
}) => {
    const art = track && track.artwork ? safeUrl(track.artwork) : null;
    return art ? (
        <img className="mus-cover" src={art} alt="" width={size} height={size} />
    ) : (
        <span
            className="mus-cover is-generated"
            style={{ width: size, height: size, ...coverStyle(label) }}
            aria-hidden="true"
        >
            {label.trim().charAt(0).toUpperCase() || '♪'}
        </span>
    );
};

const MusicApp: React.FC = () => {
    const { tracks, playlists } = musicLibrary;
    const byId = useMemo(() => new Map(tracks.map((t) => [t.id, t])), [tracks]);

    const [playlistId, setPlaylistId] = useState(ALL_TRACKS);
    const [currentId, setCurrentId] = useState<string | null>(null);
    const [queue, setQueue] = useState<string[]>([]);
    const [playing, setPlaying] = useState(false);
    const [time, setTime] = useState(0);
    const [duration, setDuration] = useState(0);
    const [volume, setVolume] = useState(readVolume);
    const [error, setError] = useState<string | null>(null);
    const audio = useRef<HTMLAudioElement>(null);

    const playlist = playlists.find((p) => p.id === playlistId);
    const listIds = playlist ? playlist.trackIds.filter((id) => byId.has(id)) : tracks.map((t) => t.id);
    const listTracks = listIds.map((id) => byId.get(id) as Track);
    const current = currentId ? byId.get(currentId) || null : null;

    // Apply volume; remember it for next time
    useEffect(() => {
        if (audio.current) audio.current.volume = volume;
        try {
            window.localStorage.setItem(VOLUME_KEY, String(volume));
        } catch {
            /* not persisted */
        }
    }, [volume]);

    // Stop playback when the window closes
    useEffect(() => () => audio.current?.pause(), []);

    /** Loads a track and plays it. Only ever called from a visitor's action. */
    const start = (id: string, order: string[]) => {
        const track = byId.get(id);
        const el = audio.current;
        if (!track || !el) return;
        const src = safeUrl(track.src);
        if (!src) {
            setError(`"${track.title}" has an invalid file path.`);
            return;
        }
        setError(null);
        setQueue(order);
        setCurrentId(id);
        setTime(0);
        setDuration(0);
        el.src = src;
        el.play()
            .then(() => setPlaying(true))
            .catch(() => {
                setPlaying(false);
                setError(`Couldn't play "${track.title}". Check that ${track.src} exists.`);
            });
    };

    const togglePlay = () => {
        const el = audio.current;
        if (!el) return;
        if (!current) {
            if (listIds.length) start(listIds[0], listIds);
            return;
        }
        if (el.paused) {
            el.play().then(() => setPlaying(true)).catch(() => setPlaying(false));
        } else {
            el.pause();
            setPlaying(false);
        }
    };

    const step = (delta: number) => {
        if (!current || !queue.length) return;
        const el = audio.current;
        // "Previous" restarts the track unless it has only just begun
        if (delta < 0 && el && el.currentTime > 3) {
            el.currentTime = 0;
            return;
        }
        const index = queue.indexOf(current.id);
        const next = queue[(index + delta + queue.length) % queue.length];
        start(next, queue);
    };

    const onEnded = () => {
        const index = current ? queue.indexOf(current.id) : -1;
        if (index >= 0 && index < queue.length - 1) start(queue[index + 1], queue);
        else setPlaying(false);
    };

    const seek = (value: number) => {
        if (audio.current && Number.isFinite(value)) audio.current.currentTime = value;
        setTime(value);
    };

    const heading = playlist ? playlist.name : 'All tracks';
    const empty = tracks.length === 0;

    return (
        <div className="mus-app">
            <audio
                ref={audio}
                preload="none"
                onTimeUpdate={(e) => setTime(e.currentTarget.currentTime)}
                onLoadedMetadata={(e) => setDuration(e.currentTarget.duration)}
                onPause={() => setPlaying(false)}
                onPlay={() => setPlaying(true)}
                onEnded={onEnded}
                onError={() => {
                    if (current) setError(`Couldn't load "${current.title}" (${current.src}).`);
                    setPlaying(false);
                }}
            />

            <nav className="mus-sidebar" aria-label="Library">
                <div className="mus-brand">
                    <MusicIcon size={28} />
                    <span>Music</span>
                </div>
                <p className="mus-section-label">Library</p>
                <button
                    className={`mus-nav${playlistId === ALL_TRACKS ? ' is-active' : ''}`}
                    onClick={() => setPlaylistId(ALL_TRACKS)}
                >
                    All tracks
                    <small>{tracks.length}</small>
                </button>
                <p className="mus-section-label">Playlists</p>
                {playlists.length ? (
                    playlists.map((p) => (
                        <button
                            key={p.id}
                            className={`mus-nav${playlistId === p.id ? ' is-active' : ''}`}
                            onClick={() => setPlaylistId(p.id)}
                        >
                            {p.name}
                            <small>{p.trackIds.filter((id) => byId.has(id)).length}</small>
                        </button>
                    ))
                ) : (
                    <p className="mus-sidebar-empty">No playlists yet</p>
                )}
            </nav>

            <section className="mus-main" aria-label={heading}>
                <header className="mus-hero">
                    <Cover track={listTracks[0]} label={heading} size={132} />
                    <div>
                        <small>{playlist ? 'Playlist' : 'Library'}</small>
                        <h2>{heading}</h2>
                        <p>
                            {playlist && playlist.description ? `${playlist.description} · ` : ''}
                            {listTracks.length} {listTracks.length === 1 ? 'track' : 'tracks'}
                        </p>
                        <button
                            className="mus-play-big"
                            onClick={() => (listIds.length ? start(listIds[0], listIds) : undefined)}
                            disabled={!listIds.length}
                            aria-label={`Play ${heading}`}
                        >
                            <PlayIcon size={22} />
                        </button>
                    </div>
                </header>

                {empty ? (
                    <div className="mus-empty">
                        <MusicIcon size={56} />
                        <h3>Your library is empty</h3>
                        <p>
                            Add audio files you own or have a licence to share to
                            <code> static/desktop/music/</code>, then list them in
                            <code> src/desktop/content/music.ts</code>.
                        </p>
                    </div>
                ) : (
                    <table className="mus-table">
                        <thead>
                            <tr>
                                <th>#</th>
                                <th>Title</th>
                                <th>Album</th>
                            </tr>
                        </thead>
                        <tbody>
                            {listTracks.map((t, i) => {
                                const isCurrent = current && current.id === t.id;
                                return (
                                    <tr
                                        key={t.id}
                                        className={isCurrent ? 'is-current' : undefined}
                                        onDoubleClick={() => start(t.id, listIds)}
                                    >
                                        <td>
                                            <button
                                                className="mus-row-play"
                                                aria-label={`Play ${t.title}`}
                                                onClick={() => start(t.id, listIds)}
                                            >
                                                <span className="mus-row-index">
                                                    {isCurrent && playing ? '♫' : i + 1}
                                                </span>
                                                <PlayIcon size={14} />
                                            </button>
                                        </td>
                                        <td>
                                            <span className="mus-track">
                                                <Cover track={t} label={t.album || t.title} size={36} />
                                                <span>
                                                    <strong>{t.title}</strong>
                                                    <small>{t.artist}</small>
                                                </span>
                                            </span>
                                        </td>
                                        <td className="mus-album">{t.album || '—'}</td>
                                    </tr>
                                );
                            })}
                        </tbody>
                    </table>
                )}
                {error && (
                    <p className="mus-error" role="alert">
                        {error}
                    </p>
                )}
            </section>

            <footer className="mus-player" aria-label="Player">
                <div className="mus-now">
                    <Cover track={current} label={current ? current.album || current.title : 'Music'} size={46} />
                    <span>
                        <strong>{current ? current.title : 'Nothing playing'}</strong>
                        <small>{current ? current.artist : 'Choose a track to start'}</small>
                    </span>
                </div>

                <div className="mus-transport">
                    <div className="mus-buttons">
                        <button aria-label="Previous" onClick={() => step(-1)} disabled={!current}>
                            <PrevIcon size={18} />
                        </button>
                        <button
                            className="mus-toggle"
                            aria-label={playing ? 'Pause' : 'Play'}
                            onClick={togglePlay}
                            disabled={empty}
                        >
                            {playing ? <PauseIcon size={20} /> : <PlayIcon size={20} />}
                        </button>
                        <button aria-label="Next" onClick={() => step(1)} disabled={!current}>
                            <NextIcon size={18} />
                        </button>
                    </div>
                    <div className="mus-seek">
                        <span>{formatTime(time)}</span>
                        <input
                            type="range"
                            min={0}
                            max={duration || 0}
                            step={0.1}
                            value={Math.min(time, duration || 0)}
                            onChange={(e) => seek(parseFloat(e.target.value))}
                            disabled={!current || !duration}
                            aria-label="Seek"
                            style={{ '--fill': `${duration ? (time / duration) * 100 : 0}%` } as React.CSSProperties}
                        />
                        <span>{formatTime(duration)}</span>
                    </div>
                </div>

                <label className="mus-volume">
                    <VolumeIcon size={18} />
                    <input
                        type="range"
                        min={0}
                        max={1}
                        step={0.01}
                        value={volume}
                        onChange={(e) => setVolume(parseFloat(e.target.value))}
                        aria-label="Volume"
                        style={{ '--fill': `${volume * 100}%` } as React.CSSProperties}
                    />
                </label>
            </footer>
        </div>
    );
};

export default MusicApp;
