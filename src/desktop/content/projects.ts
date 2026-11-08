import { Project } from './types';

export const projects: Project[] = [
    {
        id: 'distributed-rate-limiter',
        name: 'Distributed API Rate Limiter',
        summary:
            'A token-bucket rate limiter shared by multiple Express instances through Redis.',
        period: '2026',
        architecture: [
            'Distributed token-bucket rate limiter for multiple Express instances, using Redis-backed shared state and an atomic Lua script to prevent race conditions across concurrent requests.',
            'Tier-based rate-limit policies, TTL-based state cleanup, and configurable fail-open/fail-closed behavior for Redis failures.',
        ],
        technologies: ['Node.js', 'Express.js', 'Redis', 'Lua', 'Docker', 'Jest', 'k6'],
        results: [
            'Validated concurrency and client isolation with 15 Jest tests and k6 load testing: 300 concurrent clients and 9,900 requests with zero cross-client throttling errors.',
        ],
        links: { github: 'https://github.com/SuryaK5125/distributed-rate-limiter' },
    },
    {
        id: 'healthledger',
        name: 'HealthLedger',
        summary:
            'A full-stack family health records platform with profiles, medications, appointments and documents.',
        period: '2025',
        architecture: [
            'Full-stack platform built with React and Express, supporting multiple profiles, medications, appointments and medical document management.',
            'JWT-based authentication and profile-level access control, so users can only access health data linked to their own family profiles.',
            'Failure-safe Cloudinary upload and deletion workflows that prevent orphaned files and dangling MongoDB references.',
        ],
        technologies: ['React', 'Express.js', 'MongoDB', 'Mongoose', 'JWT', 'Cloudinary'],
        results: [],
        links: { github: 'https://github.com/SuryaK5125/HealthLedger' },
    },
    {
        id: 'behavioral-drift-detection',
        name: 'Behavioral Drift Detection',
        summary:
            'A PySpark pipeline that detects resource-usage drift in Google Borg cluster traces and predicts failures.',
        period: '2026',
        architecture: [
            'PySpark ETL pipeline that cleans and processes 405K Google Borg cluster-trace records, retaining 349K and engineering CPU and memory usage features.',
            'Resource-usage drift analyzed across 10 chronological windows using KS tests and PSI.',
        ],
        technologies: ['PySpark', 'Python', 'Pandas', 'NumPy', 'scikit-learn'],
        results: [
            'Random Forest failure classifier with 0.873 ROC-AUC and 0.816 average precision.',
        ],
        links: { github: 'https://github.com/SuryaK5125/behavioral-drift-detection' },
    },
];
