import React from 'react';
import {
    BriefcaseIcon,
    DocumentIcon,
    EnvelopeIcon,
    FolderIcon,
    IconProps,
    InfoIcon,
    PersonIcon,
} from './icons';
import ProjectsApp from './apps/ProjectsApp';
import ExperienceApp from './apps/ExperienceApp';
import AboutApp from './apps/AboutApp';
import ResumeApp from './apps/ResumeApp';
import ContactApp from './apps/ContactApp';
import CreditsApp from './apps/CreditsApp';

export type AppId =
    | 'projects'
    | 'experience'
    | 'about'
    | 'resume'
    | 'contact'
    | 'credits';

export type AppDef = {
    id: AppId;
    title: string;
    Icon: React.FC<IconProps>;
    /** Preferred window size in CSS px; clamped to the screen. */
    size: { w: number; h: number };
    Component: React.FC;
    /** Shown as a desktop icon (all apps are listed in the start menu). */
    onDesktop: boolean;
};

export const APPS: AppDef[] = [
    {
        id: 'projects',
        title: 'Projects',
        Icon: FolderIcon,
        size: { w: 820, h: 600 },
        Component: ProjectsApp,
        onDesktop: true,
    },
    {
        id: 'experience',
        title: 'Experience',
        Icon: BriefcaseIcon,
        size: { w: 640, h: 560 },
        Component: ExperienceApp,
        onDesktop: true,
    },
    {
        id: 'about',
        title: 'Who Am I?',
        Icon: PersonIcon,
        size: { w: 660, h: 480 },
        Component: AboutApp,
        onDesktop: true,
    },
    {
        id: 'resume',
        title: 'Resume',
        Icon: DocumentIcon,
        size: { w: 640, h: 600 },
        Component: ResumeApp,
        onDesktop: true,
    },
    {
        id: 'contact',
        title: 'Contact',
        Icon: EnvelopeIcon,
        size: { w: 480, h: 360 },
        Component: ContactApp,
        onDesktop: true,
    },
    {
        id: 'credits',
        title: 'About this site',
        Icon: InfoIcon,
        size: { w: 520, h: 460 },
        Component: CreditsApp,
        onDesktop: false,
    },
];

export const getApp = (id: AppId) =>
    APPS.find((app) => app.id === id) as AppDef;
