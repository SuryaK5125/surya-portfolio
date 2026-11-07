import { Project } from './types';

// TODO(Surya): replace these template entries with your engineering projects.
// Remove `placeholder: true` from each entry once it holds real content.
export const projects: Project[] = [
    {
        id: 'project-1',
        name: '[Project name]',
        summary: '[One-sentence summary of what the project does.]',
        role: '[Your role]',
        period: '[Year]',
        architecture: [
            '[Describe the main components and how data flows between them.]',
        ],
        technologies: ['[Technology]', '[Technology]'],
        results: ['[A measurable outcome, e.g. a performance or usage figure.]'],
        links: { github: null, demo: null },
        placeholder: true,
    },
    {
        id: 'project-2',
        name: '[Project name]',
        summary: '[One-sentence summary of what the project does.]',
        architecture: [
            '[Describe the main components and how data flows between them.]',
        ],
        technologies: ['[Technology]'],
        results: ['[A measurable outcome.]'],
        links: { github: null },
        placeholder: true,
    },
];
