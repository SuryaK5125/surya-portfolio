import React from 'react';

/**
 * Hand-authored line icons on a 24×24 grid (original work, no external
 * icon sets). Stroke colour comes from CSS `currentColor`.
 */

export type IconProps = { size?: number };

const icon = (paths: React.ReactNode): React.FC<IconProps> => {
    const Icon: React.FC<IconProps> = ({ size = 24 }) => (
        <svg
            className="dsk-svg"
            viewBox="0 0 24 24"
            width={size}
            height={size}
            aria-hidden="true"
            focusable="false"
        >
            {paths}
        </svg>
    );
    return Icon;
};

export const FolderIcon = icon(
    <>
        <path d="M2 6h7l2 2h11v12H2z" />
        <path d="M2 10h20" />
    </>
);

export const BriefcaseIcon = icon(
    <>
        <rect x="2" y="7" width="20" height="13" />
        <path d="M8 7V4h8v3M2 12h20M11 12v2h2v-2" />
    </>
);

export const PersonIcon = icon(
    <>
        <circle cx="12" cy="8" r="4" />
        <path d="M4 21c0-4.5 3.5-7 8-7s8 2.5 8 7" />
    </>
);

export const DocumentIcon = icon(
    <>
        <path d="M5 2h10l4 4v16H5z" />
        <path d="M15 2v4h4M8 11h8M8 15h8M8 19h5" />
    </>
);

export const EnvelopeIcon = icon(
    <>
        <rect x="2" y="5" width="20" height="14" />
        <path d="M2 5l10 8 10-8" />
    </>
);

export const InfoIcon = icon(
    <>
        <circle cx="12" cy="12" r="10" />
        <path d="M12 11v6M12 7v1" />
    </>
);

export const LinkIcon = icon(
    <>
        <path d="M14 4h6v6M20 4l-9 9" />
        <path d="M18 14v6H4V6h6" />
    </>
);

export const DownloadIcon = icon(
    <>
        <path d="M12 3v12M7 10l5 5 5-5" />
        <path d="M4 17v4h16v-4" />
    </>
);
