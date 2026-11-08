import React, { useEffect } from 'react';
import { profile } from '../desktop/content/profile';
import { contact } from '../desktop/content/contact';
import { resume } from '../desktop/content/resume';

/**
 * Standalone personal page at /about/, also shown inside the desktop's
 * browser app. All text comes from src/desktop/content/*; nothing here is
 * invented. Asset paths in the content files are relative to /desktop/.
 */

const ALLOWED = ['https:', 'http:', 'mailto:'];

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

const Hint: React.FC = ({ children }) => <p className="ab-hint">{children}</p>;

/** Original placeholder portrait: a simple silhouette drawn in SVG. */
const PortraitPlaceholder: React.FC = () => (
    <svg className="ab-portrait-placeholder" viewBox="0 0 200 240" role="img" aria-label="Photo coming soon">
        <rect width="200" height="240" rx="18" />
        <circle cx="100" cy="92" r="40" />
        <path d="M30 222c4-48 34-74 70-74s66 26 70 74z" />
        <text x="100" y="214" textAnchor="middle">Photo coming soon</text>
    </svg>
);

const AboutPage: React.FC = () => {
    const { name, headline, intro, interests, photo } = profile;
    const photoUrl = photo ? desktopAsset(photo.src) : null;
    const resumeUrl = desktopAsset(resume.file);
    const email = contact.email ? `${contact.email.user}@${contact.email.domain}` : null;
    const links = contact.links
        .map((l) => ({ ...l, href: external(l.url) }))
        .filter((l) => l.href);

    useEffect(() => {
        document.title = `About ${name}`;
    }, [name]);

    return (
        <div className="ab-page">
            <header className="ab-hero">
                <figure className="ab-portrait">
                    {photoUrl ? <img src={photoUrl} alt={photo ? photo.alt : ''} /> : <PortraitPlaceholder />}
                </figure>
                <div className="ab-intro">
                    <p className="ab-kicker">About</p>
                    <h1>{name}</h1>
                    {headline ? (
                        <p className="ab-headline">{headline}</p>
                    ) : (
                        <Hint>Add a headline in src/desktop/content/profile.ts</Hint>
                    )}
                    <nav className="ab-actions" aria-label="Quick links">
                        {resumeUrl && (
                            <a className="ab-button is-primary" href={resumeUrl} target="_blank" rel="noopener noreferrer">
                                View resume
                            </a>
                        )}
                        {email && (
                            <a className="ab-button" href={`mailto:${email}`}>
                                Email me
                            </a>
                        )}
                        {!isFramed && (
                            <a className="ab-button" href="../">
                                Back to the 3D desk
                            </a>
                        )}
                    </nav>
                </div>
            </header>

            <main className="ab-main">
                <section className="ab-section" aria-labelledby="ab-intro-title">
                    <h2 id="ab-intro-title">Introduction</h2>
                    {intro.length ? (
                        intro.map((p, i) => <p key={i}>{p}</p>)
                    ) : (
                        <Hint>Add a few paragraphs about yourself in src/desktop/content/profile.ts</Hint>
                    )}
                </section>

                {(profile.story || []).map((chapter, i) => {
                    const chapterPhoto = chapter.photo ? desktopAsset(chapter.photo.src) : null;
                    // The closing chapter ends with the present-day photograph
                    const last = i === (profile.story || []).length - 1;
                    const src = chapterPhoto || (last ? photoUrl : null);
                    const shown = chapterPhoto ? chapter.photo : last ? photo : null;
                    return (
                        <section className={`ab-section ab-chapter${src ? ' has-photo' : ''}`} key={chapter.title}>
                            <div className="ab-chapter-text">
                                <h2>
                                    {chapter.title}
                                    {chapter.placeholder && <span className="ab-tag">Placeholder</span>}
                                </h2>
                                {chapter.paragraphs.map((p, j) => (
                                    <p key={j}>{p}</p>
                                ))}
                            </div>
                            {src && shown && (
                                <figure className="ab-figure">
                                    <img src={src} alt={shown.alt} loading="lazy" />
                                    {shown.caption && <figcaption>{shown.caption}</figcaption>}
                                </figure>
                            )}
                        </section>
                    );
                })}

                {profile.education && profile.education.length > 0 && (
                    <section className="ab-section ab-edu" aria-labelledby="ab-edu-title">
                        <h2 id="ab-edu-title">Education</h2>
                        <ul className="ab-links">
                            {profile.education.map((e) => (
                                <li key={e.degree}>
                                    <span>{[e.period, e.score].filter(Boolean).join(' · ') || ' '}</span>
                                    <b>{e.degree}</b>, {e.institution}
                                </li>
                            ))}
                        </ul>
                    </section>
                )}

                <section className="ab-section" aria-labelledby="ab-interests-title">
                    <h2 id="ab-interests-title">Interests</h2>
                    {interests.length ? (
                        <ul className="ab-chips">
                            {interests.map((interest, i) => (
                                <li key={i}>{interest}</li>
                            ))}
                        </ul>
                    ) : (
                        <Hint>Add your interests in src/desktop/content/profile.ts</Hint>
                    )}
                </section>

                <section className="ab-section" aria-labelledby="ab-elsewhere-title">
                    <h2 id="ab-elsewhere-title">Elsewhere</h2>
                    {email || links.length ? (
                        <ul className="ab-links">
                            {email && (
                                <li>
                                    <span>Email</span>
                                    <a href={`mailto:${email}`}>{email}</a>
                                </li>
                            )}
                            {links.map((l) => (
                                <li key={l.label}>
                                    <span>{l.label}</span>
                                    <a href={l.href as string} target="_blank" rel="noopener noreferrer">
                                        {l.handle || l.url}
                                    </a>
                                </li>
                            ))}
                        </ul>
                    ) : (
                        <Hint>Add contact links in src/desktop/content/contact.ts</Hint>
                    )}
                </section>
            </main>

            <footer className="ab-footer">
                <span>{name}</span>
                <span>No tracking or analytics on this page.</span>
            </footer>
        </div>
    );
};

export default AboutPage;
