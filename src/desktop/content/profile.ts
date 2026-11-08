import { Profile } from './types';

export const profile: Profile = {
    name: 'Surya Kalimuthu',

    headline: 'B.Tech Information Technology · NIT Kurukshetra',

    intro: [
        "I'm a B.Tech Information Technology student at the National Institute of Technology, Kurukshetra (2023–2027). I build backend systems, full-stack applications and data/machine-learning pipelines.",
    ],

    interests: ['Backend systems', 'Data and machine learning', 'Debating and literature'],

    // TODO(Surya): add static/desktop/photo.jpg (metadata stripped), then:
    // photo: { src: 'photo.jpg', alt: 'Portrait of Surya Kalimuthu' },
    photo: null,

    story: [
        {
            title: 'Where It Started',
            paragraphs: [
                '[Placeholder: write about your childhood, LEGO and the early interest in engineering.]',
            ],
            // TODO(Surya): add static/desktop/childhood.jpg (metadata stripped), then:
            // photo: { src: 'childhood.jpg', alt: 'Surya as a child' },
            photo: null,
            placeholder: true,
        },
        {
            title: 'Why Software?',
            paragraphs: [
                '[Placeholder: explain in your own words how you became interested in building software.]',
            ],
            placeholder: true,
        },
        {
            title: 'Where I Am Now',
            paragraphs: [
                "I'm studying Information Technology at NIT Kurukshetra and building software projects: a distributed API rate limiter, a family health-records platform and a behavioral drift detection pipeline.",
                'In summer 2026 I worked as a Machine Learning Engineering Intern at FlyRank AI. At college I lead the social media and design team of the English Literary and Debating Club.',
            ],
            // The present-day photo is profile.photo (shown at the top and at the end of this chapter).
        },
    ],

    education: [
        {
            degree: 'B.Tech, Information Technology',
            institution: 'National Institute of Technology, Kurukshetra',
            period: '2023 – 2027',
            score: 'CGPA 7.48',
        },
        {
            degree: 'Senior Secondary (Class XII), CBSE',
            institution: 'Indian School Muscat',
            score: '88.6%',
        },
        {
            degree: 'Secondary (Class X), CBSE',
            institution: 'Indian School Muscat',
            score: '74.4%',
        },
    ],
};
