import React, { useEffect, useState } from 'react';

type AppId = 'projects' | 'experience' | 'about' | 'resume' | 'contact';

type AppDef = {
    id: AppId;
    title: string;
    icon: React.ReactNode;
};

// Hand-authored line icons (24×24 grid)
const svg = (children: React.ReactNode) => (
    <svg viewBox="0 0 24 24" width="40" height="40" aria-hidden="true">
        {children}
    </svg>
);

const APPS: AppDef[] = [
    {
        id: 'projects',
        title: 'Projects',
        icon: svg(<path d="M2 6h7l2 2h11v12H2z" />),
    },
    {
        id: 'experience',
        title: 'Experience',
        icon: svg(
            <>
                <rect x="2" y="7" width="20" height="13" />
                <path d="M8 7V4h8v3M2 12h20" />
            </>
        ),
    },
    {
        id: 'about',
        title: 'Who Am I?',
        icon: svg(
            <>
                <circle cx="12" cy="8" r="4" />
                <path d="M4 21c0-4.5 3.5-7 8-7s8 2.5 8 7" />
            </>
        ),
    },
    {
        id: 'resume',
        title: 'Resume',
        icon: svg(<path d="M5 2h10l4 4v16H5zM15 2v4h4M8 11h8M8 15h8M8 19h5" />),
    },
    {
        id: 'contact',
        title: 'Contact',
        icon: svg(
            <>
                <rect x="2" y="5" width="20" height="14" />
                <path d="M2 5l10 8 10-8" />
            </>
        ),
    },
];

const appById = (id: AppId) => APPS.find((app) => app.id === id) as AppDef;

const formatTime = () =>
    new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

const Clock: React.FC = () => {
    const [time, setTime] = useState(formatTime());
    useEffect(() => {
        const interval = setInterval(() => setTime(formatTime()), 10000);
        return () => clearInterval(interval);
    }, []);
    return <span className="dsk-clock">{time}</span>;
};

const Desktop: React.FC = () => {
    // Open windows in stacking order: the last entry is on top.
    const [stack, setStack] = useState<AppId[]>([]);

    const focus = (id: AppId) =>
        setStack((current) => [...current.filter((w) => w !== id), id]);

    const close = (id: AppId) =>
        setStack((current) => current.filter((w) => w !== id));

    const top = stack[stack.length - 1];

    return (
        <div className="dsk-root">
            <main className="dsk-surface">
                <nav className="dsk-icons" aria-label="Desktop">
                    {APPS.map((app) => (
                        <button
                            key={app.id}
                            className="dsk-icon"
                            onClick={() => focus(app.id)}
                        >
                            {app.icon}
                            <span>{app.title}</span>
                        </button>
                    ))}
                </nav>

                {stack.map((id, z) => {
                    const app = appById(id);
                    const offset = APPS.indexOf(app) * 28;
                    return (
                        <section
                            key={id}
                            className={`dsk-window${id === top ? ' is-active' : ''}`}
                            style={{ zIndex: 10 + z, top: 64 + offset, left: 200 + offset }}
                            onMouseDown={() => focus(id)}
                            aria-label={app.title}
                        >
                            <header className="dsk-titlebar">
                                <span>{app.title}</span>
                                <button
                                    className="dsk-close"
                                    aria-label={`Close ${app.title}`}
                                    onClick={(event) => {
                                        event.stopPropagation();
                                        close(id);
                                    }}
                                >
                                    ×
                                </button>
                            </header>
                            <div className="dsk-window-body">
                                <p>{app.title} is on its way.</p>
                                <p className="dsk-muted">
                                    Content arrives in the next milestone.
                                </p>
                            </div>
                        </section>
                    );
                })}
            </main>

            <footer className="dsk-taskbar">
                <span className="dsk-owner">Surya K</span>
                <div className="dsk-tasks">
                    {stack.map((id) => (
                        <button
                            key={id}
                            className={`dsk-task${id === top ? ' is-active' : ''}`}
                            onClick={() => focus(id)}
                        >
                            {appById(id).title}
                        </button>
                    ))}
                </div>
                <Clock />
            </footer>
        </div>
    );
};

export default Desktop;
