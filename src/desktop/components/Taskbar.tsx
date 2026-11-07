import React, { useEffect, useState } from 'react';
import { getApp } from '../registry';
import type { AppId } from '../registry';
import { WindowState } from './Window';

const formatTime = () =>
    new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

const Clock: React.FC = () => {
    const [time, setTime] = useState(formatTime());
    useEffect(() => {
        const interval = setInterval(() => setTime(formatTime()), 10000);
        return () => clearInterval(interval);
    }, []);
    return (
        <time className="dsk-clock" dateTime={new Date().toISOString()}>
            <span>{time}</span>
            <small>
                {new Date().toLocaleDateString([], {
                    day: '2-digit',
                    month: '2-digit',
                    year: 'numeric',
                })}
            </small>
        </time>
    );
};

type TaskbarProps = {
    owner: string;
    windows: WindowState[];
    activeId: AppId | null;
    menuOpen: boolean;
    onToggleMenu: () => void;
    onTaskClick: (id: AppId) => void;
};

const Taskbar: React.FC<TaskbarProps> = ({
    owner,
    windows,
    activeId,
    menuOpen,
    onToggleMenu,
    onTaskClick,
}) => (
    <footer className="dsk-taskbar">
        <button
            className={`dsk-start${menuOpen ? ' is-open' : ''}`}
            aria-label={`Open ${owner}'s Start menu`}
            title="Start"
            aria-haspopup="menu"
            aria-expanded={menuOpen}
            onClick={onToggleMenu}
        >
            <span className="dsk-start-mark" aria-hidden="true">
                S
            </span>
        </button>
        <div className="dsk-tasks">
            {windows.map((w) => {
                const app = getApp(w.id);
                return (
                    <button
                        key={w.id}
                        className={[
                            'dsk-task',
                            w.id === activeId && 'is-active',
                            w.minimized && 'is-minimized',
                        ]
                            .filter(Boolean)
                            .join(' ')}
                        aria-pressed={w.id === activeId}
                        onClick={() => onTaskClick(w.id)}
                    >
                        <app.Icon size={16} />
                        <span>{app.title}</span>
                    </button>
                );
            })}
        </div>
        <Clock />
    </footer>
);

export default Taskbar;
