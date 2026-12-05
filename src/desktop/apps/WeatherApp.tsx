import React, { useEffect, useState } from 'react';
import { WEATHER_MODES, WEATHER_SET, WEATHER_STATE, WeatherMode, isWeatherMode } from '../weatherBridge';
import './WeatherApp.css';

/**
 * Weather: changes the room outside the laptop (golden hour, morning, night,
 * rain). The room owns the state; this app asks for it on opening and shows
 * whatever the room reports back. Opened standalone, it does nothing.
 */

const Glyph: React.FC<{ mode: WeatherMode }> = ({ mode }) => (
    <svg viewBox="0 0 48 48" width="44" height="44" aria-hidden="true" focusable="false">
        {mode === 'golden' && <>
            <path d="M4 34h40" stroke="#c8894a" strokeWidth="2.5" />
            <path d="M12 34a12 12 0 0 1 24 0z" fill="#f4a64a" stroke="#c4772e" />
            {[-60, -30, 0, 30, 60].map(a => <path key={a} d="M24 17v-6" stroke="#e8983f" strokeWidth="2.4" strokeLinecap="round" transform={`rotate(${a} 24 34)`} />)}
        </>}
        {mode === 'morning' && <>
            <circle cx="24" cy="22" r="8" fill="#ffd95a" stroke="#d9a520" />
            {[0, 45, 90, 135, 180, 225, 270, 315].map(a => <path key={a} d="M24 8v-4" stroke="#e6b53a" strokeWidth="2.4" strokeLinecap="round" transform={`rotate(${a} 24 22)`} />)}
            <path d="M8 40q8-5 16 0t16 0" stroke="#7fb2d8" strokeWidth="2.4" fill="none" />
        </>}
        {mode === 'night' && <>
            <path d="M30 8a15 15 0 1 0 10 25A12 12 0 0 1 30 8z" fill="#c9d4f2" stroke="#7d8db8" />
            <circle cx="12" cy="12" r="1.4" fill="#9fb0d8" /><circle cx="39" cy="10" r="1.2" fill="#9fb0d8" /><circle cx="8" cy="26" r="1" fill="#9fb0d8" />
        </>}
        {mode === 'rain' && <>
            <path d="M13 28a8 8 0 0 1 2-15.6A10 10 0 0 1 34 14a7 7 0 0 1 1 14z" fill="#e4ebf2" stroke="#8496a8" />
            {[15, 23, 31].map((x, i) => <path key={x} d={`M${x} ${33 + (i % 2) * 3}l-2 6`} stroke="#4f8fd0" strokeWidth="2.4" strokeLinecap="round" />)}
        </>}
    </svg>
);

const WeatherApp: React.FC = () => {
    const embedded = window.parent !== window;
    const [mode, setMode] = useState<WeatherMode>('golden');

    useEffect(() => {
        if (!embedded) return;
        const origin = window.location.origin;
        const onMessage = (event: MessageEvent) => {
            if (event.source !== window.parent || event.origin !== origin || event.data?.type !== WEATHER_STATE) return;
            if (isWeatherMode(event.data.mode)) setMode(event.data.mode);
        };
        window.addEventListener('message', onMessage);
        // What is the room doing now?
        window.parent.postMessage({ type: WEATHER_SET }, origin);
        return () => window.removeEventListener('message', onMessage);
    }, [embedded]);

    const choose = (next: WeatherMode) => {
        setMode(next);
        if (embedded) window.parent.postMessage({ type: WEATHER_SET, mode: next }, window.location.origin);
    };

    return (
        <div className="wth">
            <header className="wth-head">
                <h2>Weather</h2>
                <p>Change the light in the room around this desk.</p>
            </header>
            <div className="wth-grid" role="radiogroup" aria-label="Weather">
                {WEATHER_MODES.map(option => (
                    <button
                        key={option.id}
                        type="button"
                        role="radio"
                        aria-checked={mode === option.id}
                        className={`wth-option${mode === option.id ? ' is-on' : ''}`}
                        onClick={() => choose(option.id)}
                    >
                        <Glyph mode={option.id} />
                        <span className="wth-label">{option.label}</span>
                        <span className="wth-note">{option.note}</span>
                    </button>
                ))}
            </div>
            <p className="wth-foot">
                {embedded ? 'Leave the laptop (Esc or Desk) to see the room. Golden hour returns on every visit.' : 'Open this on the desk to change the room.'}
            </p>
        </div>
    );
};

export default WeatherApp;
