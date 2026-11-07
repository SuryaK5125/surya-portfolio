import { Resume } from './types';

export const resume: Resume = {
    // TODO(Surya): add a public-safe PDF at static/desktop/resume.pdf
    // (no phone number, home address or IDs; metadata stripped), then set:
    // file: 'resume.pdf',
    file: null,

    updated: null,

    // TODO(Surya): your key skills, e.g. languages, frameworks, tools.
    skills: [],
};
