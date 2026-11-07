import React, { useContext } from 'react';
import { DesktopContext } from '../context';
import { profile } from '../content/profile';
import { resume } from '../content/resume';
import { experience } from '../content/experience';
import { projects } from '../content/projects';
import { Chips, Hint, Section } from '../components/ui';
import { DownloadIcon, LinkIcon } from '../icons';
import { safeUrl } from '../util';

const ResumeApp: React.FC = () => {
    const { openApp } = useContext(DesktopContext);
    const href = safeUrl(resume.file);

    return (
        <div className="dsk-pane">
            <header className="dsk-resume-head">
                <div>
                    <h2>{profile.name}</h2>
                    {profile.headline && (
                        <p className="dsk-meta">{profile.headline}</p>
                    )}
                    {resume.updated && (
                        <p className="dsk-muted">Updated {resume.updated}</p>
                    )}
                </div>
                {href ? (
                    <div className="dsk-actions">
                        <a className="dsk-button is-primary" href={href} download>
                            <DownloadIcon size={16} />
                            Download PDF
                        </a>
                        <a
                            className="dsk-button"
                            href={href}
                            target="_blank"
                            rel="noopener noreferrer"
                        >
                            Open
                            <LinkIcon size={14} />
                        </a>
                    </div>
                ) : (
                    <span className="dsk-button is-disabled" aria-disabled="true">
                        PDF coming soon
                    </span>
                )}
            </header>

            <Section title="Skills">
                {resume.skills.length > 0 ? (
                    <Chips items={resume.skills} />
                ) : (
                    <Hint>Add skills in src/desktop/content/resume.ts</Hint>
                )}
            </Section>

            <Section title="Experience">
                <ul className="dsk-summary-list">
                    {experience.map((item) => (
                        <li key={item.id}>
                            <span>
                                <strong>{item.role}</strong> · {item.organization}
                            </span>
                            <span className="dsk-muted">{item.period}</span>
                        </li>
                    ))}
                </ul>
                <button
                    className="dsk-text-button"
                    onClick={() => openApp('experience')}
                >
                    Full experience →
                </button>
            </Section>

            <Section title="Selected projects">
                <ul className="dsk-summary-list">
                    {projects.map((project) => (
                        <li key={project.id}>
                            <span>
                                <strong>{project.name}</strong>
                            </span>
                            <span className="dsk-muted">{project.summary}</span>
                        </li>
                    ))}
                </ul>
                <button
                    className="dsk-text-button"
                    onClick={() => openApp('projects')}
                >
                    All projects →
                </button>
            </Section>
        </div>
    );
};

export default ResumeApp;
