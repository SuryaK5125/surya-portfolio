import React, { useContext, useState } from 'react';
import { DesktopContext } from '../context';
import { projects } from '../content/projects';
import { Project } from '../content/types';
import {
    Bullets,
    Chips,
    ExternalLink,
    Hint,
    PlaceholderTag,
    Section,
} from '../components/ui';
import { safeUrl } from '../util';

export const ProjectDetail: React.FC<{ project: Project }> = ({ project }) => {
    const meta = [project.role, project.period].filter(Boolean).join(' · ');
    const github = safeUrl(project.links.github);
    const demo = safeUrl(project.links.demo);

    return (
        <article className="dsk-detail">
            <header className="dsk-detail-head">
                <h2>
                    {project.name}
                    <PlaceholderTag show={project.placeholder} />
                </h2>
                {meta && <p className="dsk-meta">{meta}</p>}
                <p className="dsk-lead">{project.summary}</p>
            </header>

            {project.architecture.length > 0 && (
                <Section title="Architecture">
                    {project.architecture.map((paragraph, i) => (
                        <p key={i}>{paragraph}</p>
                    ))}
                </Section>
            )}

            {project.technologies.length > 0 && (
                <Section title="Technologies">
                    <Chips items={project.technologies} />
                </Section>
            )}

            {project.results.length > 0 && (
                <Section title="Results">
                    <Bullets items={project.results} />
                </Section>
            )}

            {github || demo ? (
                <div className="dsk-actions">
                    <ExternalLink href={github} className="dsk-button is-primary">
                        View on GitHub
                    </ExternalLink>
                    <ExternalLink href={demo} className="dsk-button">
                        Live demo
                    </ExternalLink>
                </div>
            ) : (
                project.placeholder && (
                    <Hint>Add the GitHub link in src/desktop/content/projects.ts</Hint>
                )
            )}
        </article>
    );
};

const ProjectsApp: React.FC = () => {
    const { compact } = useContext(DesktopContext);
    const [selectedId, setSelectedId] = useState<string | null>(
        compact || projects.length === 0 ? null : projects[0].id
    );

    if (projects.length === 0) {
        return <Hint>Add projects in src/desktop/content/projects.ts</Hint>;
    }

    const selected = projects.find((p) => p.id === selectedId) || null;

    const list = (
        <ul className="dsk-list" aria-label="Projects">
            {projects.map((project) => (
                <li key={project.id}>
                    <button
                        className={`dsk-list-item${
                            project.id === selectedId ? ' is-selected' : ''
                        }`}
                        aria-current={project.id === selectedId}
                        onClick={() => setSelectedId(project.id)}
                    >
                        <strong>{project.name}</strong>
                        <span>{project.summary}</span>
                    </button>
                </li>
            ))}
        </ul>
    );

    if (compact) {
        return selected ? (
            <div className="dsk-pane">
                <button
                    className="dsk-back"
                    onClick={() => setSelectedId(null)}
                >
                    ← All projects
                </button>
                <ProjectDetail project={selected} />
            </div>
        ) : (
            <div className="dsk-pane">{list}</div>
        );
    }

    return (
        <div className="dsk-split">
            <nav className="dsk-split-list">{list}</nav>
            <div className="dsk-split-detail">
                {selected ? (
                    <ProjectDetail project={selected} />
                ) : (
                    <Hint>Select a project.</Hint>
                )}
            </div>
        </div>
    );
};

export default ProjectsApp;
