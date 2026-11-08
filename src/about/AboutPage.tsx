import React, { useEffect } from 'react';
import { profile } from '../desktop/content/profile';
import { contact } from '../desktop/content/contact';
import { resume } from '../desktop/content/resume';
import type { Photo } from '../desktop/content/types';

/**
 * Standalone personal page at /about/, also shown inside the desktop's
 * browser app. Written as a plain, scrolling article in the style of an
 * early-2000s personal site. All text comes from src/desktop/content/*;
 * asset paths in the content files are relative to /desktop/.
 */

const ALLOWED = ['https:', 'http:'];

/** Resolves a content path (relative to /desktop/) to a safe absolute URL. */
const desktopAsset = (path: string | null | undefined): string | null => {
    if (!path) return null;
    try {
        const url = new URL(path, new URL('../desktop/', window.location.href));
        return ALLOWED.indexOf(url.protocol) !== -1 ? url.href : null;
    } catch {
        return null;
    }
};

const external = (href: string | null | undefined): string | null => {
    if (!href) return null;
    try {
        const url = new URL(href);
        return ALLOWED.indexOf(url.protocol) !== -1 ? url.href : null;
    } catch {
        return null;
    }
};

const isFramed = (() => {
    try {
        return window.self !== window.top;
    } catch {
        return true;
    }
})();

const Figure: React.FC<{ photo: Photo | null | undefined; className: string }> = ({
    photo,
    className,
}) => {
    const src = photo ? desktopAsset(photo.src) : null;
    if (!photo || !src) return null;
    return (
        <figure className={className}>
            <img src={src} alt={photo.alt} />
            {photo.caption && <figcaption>{photo.caption}</figcaption>}
        </figure>
    );
};

const THEME_KEY = 'desktop.theme';

/**
 * Follows the desktop's theme (same origin, same localStorage key). The
 * desktop writes it when the Konami code is entered; the `storage` event
 * reaches this page even while it is framed inside the browser app.
 */
const useDesktopTheme = () => {
    useEffect(() => {
        const read = () => {
            try {
                return window.localStorage.getItem(THEME_KEY) === 'minecraft' ? 'minecraft' : 'aero';
            } catch {
                return 'aero';
            }
        };
        const apply = () => document.documentElement.setAttribute('data-theme', read());
        apply();
        const onStorage = (event: StorageEvent) => {
            if (event.key === THEME_KEY || event.key === null) apply();
        };
        window.addEventListener('storage', onStorage);
        return () => window.removeEventListener('storage', onStorage);
    }, []);
};

const AboutPage: React.FC = () => {
    useDesktopTheme();
    const { name, headline, intro, photo, story = [] } = profile;
    const resumeUrl = desktopAsset(resume.file);
    const link = (label: string) =>
        external((contact.links.find((l) => l.label === label) || { url: null }).url);
    const github = link('GitHub');
    const linkedin = link('LinkedIn');

    useEffect(() => {
        document.title = `About ${name}`;
    }, [name]);

    return (
        <div className="ab-page">
            <header className="ab-masthead">
                <h1>{name}</h1>
                {headline && <p>{headline}</p>}
            </header>

            <main className="ab-article">
                <section>
                    <h2>Welcome</h2>
                    {intro.map((p, i) => (
                        <p key={i}>{p}</p>
                    ))}
                </section>

                {story.map((chapter, i) => {
                    const last = i === story.length - 1;
                    return (
                        <section key={chapter.title} className={chapter.placeholder ? 'is-draft' : undefined}>
                            <h2>{chapter.title}</h2>
                            {/* The present-day photograph sits on the right of the final chapter */}
                            {last && <Figure photo={photo} className="ab-figure is-right" />}
                            {chapter.paragraphs.map((p, j) => (
                                <p key={j}>{p}</p>
                            ))}
                            {!last && <Figure photo={chapter.photo} className="ab-figure is-wide" />}
                        </section>
                    );
                })}

                <section className="ab-closing">
                    <p>
                        Thanks for stopping by.
                        {(resumeUrl || github || linkedin) && ' If you would like to know more, you can '}
                        {resumeUrl && (
                            <>
                                read my{' '}
                                <a href={resumeUrl} target="_blank" rel="noopener noreferrer">
                                    resume
                                </a>
                            </>
                        )}
                        {resumeUrl && github && (linkedin ? ', ' : ' or ')}
                        {github && (
                            <>
                                {!resumeUrl && 'browse my code on '}
                                {resumeUrl && 'look through my code on '}
                                <a href={github} target="_blank" rel="noopener noreferrer">
                                    GitHub
                                </a>
                            </>
                        )}
                        {(resumeUrl || github) && linkedin && ' or say hello on '}
                        {!resumeUrl && !github && linkedin && 'say hello on '}
                        {linkedin && (
                            <a href={linkedin} target="_blank" rel="noopener noreferrer">
                                LinkedIn
                            </a>
                        )}
                        {(resumeUrl || github || linkedin) && '.'}
                    </p>
                    {!isFramed && (
                        <p>
                            <a href="../">Back to the 3D desk</a>
                        </p>
                    )}
                </section>
            </main>

            <footer className="ab-footer">
                <hr />
                <p>&copy; {name}. No tracking or analytics on this page.</p>
            </footer>
        </div>
    );
};

export default AboutPage;
