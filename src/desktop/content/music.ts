import { MusicLibrary } from './types';

/**
 * Music library for the Music app. Nothing plays until a visitor presses play.
 *
 * Add audio files you own or have a licence to share (e.g. CC0 / CC-BY,
 * credited in ASSETS.md) under static/desktop/music/, then list them here:
 *
 *   tracks: [
 *       {
 *           id: 'track-1',
 *           title: 'Track title',
 *           artist: 'Artist',
 *           album: 'Album',
 *           src: 'music/track-1.mp3',
 *           artwork: 'music/covers/album.jpg', // optional, square
 *       },
 *   ],
 *   playlists: [
 *       { id: 'favourites', name: 'Favourites', trackIds: ['track-1'] },
 *   ],
 *
 * Every track also appears under "All tracks"; playlists are optional.
 */
export const musicLibrary: MusicLibrary = {
    tracks: [],
    playlists: [],
};
