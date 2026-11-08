import { Experience } from './types';

// Most recent first.
export const experience: Experience[] = [
    {
        id: 'flyrank-ai',
        role: 'Machine Learning Engineering Intern',
        organization: 'FlyRank AI',
        period: 'Jul 2026 – Aug 2026 · Remote',
        responsibilities: [
            'Queried and validated a 9.84M-row anonymized search analytics warehouse slice using DuckDB and Parquet, performing grain checks, availability analysis and feature-leakage testing.',
            'Trained Logistic Regression and Random Forest models to rank content pages for review from a 30K-row anonymized dataset, achieving 0.720 Precision@50 compared with 0.520 for an impressions-only baseline under client-grouped validation.',
            'Compared validation strategies, showing that random row splitting inflated Precision@50 to 0.940 versus 0.720 on unseen clients, since the same clients appeared in both train and test.',
        ],
        technologies: ['DuckDB', 'Parquet', 'Logistic Regression', 'Random Forest'],
    },
    {
        id: 'literary-debating-club',
        role: 'Social Media Head',
        organization: 'English Literary and Debating Club, NIT Kurukshetra',
        period: '2026 – Present',
        summary: 'Position of responsibility.',
        responsibilities: [
            'Lead a 10+ member social media and design team, coordinating content strategy and publicity campaigns for institute-level literary and debating events.',
            'Organized debates, quizzes, literary events and the third Model United Nations; anchored two institute-level events and coordinated execution across multiple teams.',
        ],
    },
];
