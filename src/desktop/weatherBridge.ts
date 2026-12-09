/**
 * The laptop's Weather app and the room talk over postMessage (same origin).
 * - desktop -> room: { type: WEATHER_SET, mode } to change it, or { type: WEATHER_SET } to ask.
 * - room -> desktop: { type: WEATHER_STATE, mode } after every change and on request.
 */
export const WEATHER_SET = 'portfolio-weather';
export const WEATHER_STATE = 'portfolio-weather-state';

export type WeatherMode = 'golden' | 'morning' | 'night' | 'rain';

export const WEATHER_MODES: { id: WeatherMode; label: string; note: string }[] = [
    { id: 'golden', label: 'Golden hour', note: 'Late sun through the window (as it was)' },
    { id: 'morning', label: 'Morning', note: 'Higher, whiter sun and a brighter sky' },
    { id: 'night', label: 'Night', note: 'Moonlight; the lamp comes on' },
    { id: 'rain', label: 'Rain', note: 'Overcast, drops running down the glass' },
];

export const isWeatherMode = (value: unknown): value is WeatherMode =>
    WEATHER_MODES.some(mode => mode.id === value);
