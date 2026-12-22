"use client";

export const ICON_PATHS = {
  chats: <path d="M4 5h16v12H9l-5 4z" />,
  calls: <path d="M5 4h4l2 5-2.5 1.5a11 11 0 005 5L15 13l5 2v4a2 2 0 01-2 2A16 16 0 013 6a2 2 0 012-2z" />,
  status: (
    <>
      <circle cx="12" cy="12" r="9" />
      <circle cx="12" cy="12" r="3" />
    </>
  ),
  groups: (
    <>
      <circle cx="9" cy="11" r="3" />
      <path d="M3 19c0-3 3-5 6-5s6 2 6 5M16 5a3 3 0 010 6M18 14c2 .6 3 2.5 3 5" />
    </>
  ),
  contacts: (
    <>
      <path d="M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2" />
      <circle cx="9" cy="7" r="4" />
      <path d="M23 21v-2a4 4 0 00-3-3.87M16 3.13a4 4 0 010 7.75" />
    </>
  ),
  archive: (
    <>
      <path d="M4 8h16v12H4zM3 4h18v4H3zM9 12h6" />
    </>
  ),
  settings: (
    <>
      <circle cx="12" cy="12" r="3" />
      <path d="M12 2v4M12 18v4M4.9 4.9l2.8 2.8M16.3 16.3l2.8 2.8M2 12h4M18 12h4M4.9 19.1l2.8-2.8M16.3 7.7l2.8-2.8" />
    </>
  ),
  search: (
    <>
      <circle cx="11" cy="11" r="7" />
      <path d="M20 20l-4-4" />
    </>
  ),
  plus: <path d="M12 5v14M5 12h14" />,
  edit: <path d="M12 5H5v14h14v-7M16 4l4 4-9 9H7v-4z" />,
  close: <path d="M6 6l12 12M18 6L6 18" />,
  back: <path d="M15 5l-7 7 7 7" />,
  send: <path d="M5 5l15 7-15 7 3-7z" />,
  attach: <path d="M20 11l-8 8a5 5 0 01-7-7l9-9a3.5 3.5 0 015 5l-9 9a2 2 0 01-3-3l8-8" />,
  emoji: <path d="M12 21a9 9 0 100-18 9 9 0 000 18zM8 14c2 3 6 3 8 0M9 9h.01M15 9h.01" />,
  mic: <path d="M12 15a3 3 0 003-3V6a3 3 0 00-6 0v6a3 3 0 003 3zM6 11a6 6 0 0012 0M12 17v4" />,
  pin: <path d="M9 4h6l-1 6 3 3H7l3-3zM12 13v7" />,
  video: <path d="M3 6h12v12H3zM15 10l6-3v10l-6-3" />,
  phone: <path d="M5 4h4l2 5-2.5 1.5a11 11 0 005 5L15 13l5 2v4a2 2 0 01-2 2A16 16 0 013 6a2 2 0 012-2z" />,
  panel: <path d="M4 4h16v16H4zM15 4v16" />,
  calendar: <path d="M5 5h14v15H5zM8 3v4M16 3v4M5 10h14" />,
  megaphone: <path d="M4 10v4l12 5V5L4 10zM16 9a3 3 0 010 6M7 15v4" />,
  download: <path d="M12 4v11M8 11l4 4 4-4M5 20h14" />,
  share: <path d="M12 15V4M8 8l4-4 4 4M5 14v6h14v-6" />,
  more: (
    <>
      <circle cx="5" cy="12" r="1" />
      <circle cx="12" cy="12" r="1" />
      <circle cx="19" cy="12" r="1" />
    </>
  ),
  heart: <path d="M12 20s-7-4.3-7-9a4 4 0 017-2.6A4 4 0 0119 11c0 4.7-7 9-7 9z" />,
  star: <path d="M12 3l2.7 5.5 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.8 1-6.1L3.2 9.4l6.1-.9z" />,
  check: <path d="M4 12l5 5L20 6" />,
  users: (
    <>
      <circle cx="9" cy="11" r="3" />
      <path d="M3 19c0-3 3-5 6-5s6 2 6 5M16 5a3 3 0 010 6M18 14c2 .6 3 2.5 3 5" />
    </>
  ),
  file: <path d="M6 3h8l4 4v14H6zM9 13h6M9 17h6" />,
  logout: <path d="M10 4H5v16h5M14 8l4 4-4 4M18 12H9" />,
  eye: (
    <>
      <path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7-10-7-10-7z" />
      <circle cx="12" cy="12" r="3" />
    </>
  ),
  eyeOff: (
    <>
      <path d="M3 3l18 18M10.6 6.1A10.6 10.6 0 0112 6c6.4 0 10 6 10 6a17 17 0 01-3.2 3.8M6.2 6.9A17 17 0 002 12s3.6 6 10 6c1.6 0 3-.4 4.3-1" />
      <path d="M9.9 9.9a3 3 0 004.2 4.2" />
    </>
  ),
  image: (
    <>
      <rect x="3" y="4" width="18" height="16" rx="2" />
      <circle cx="8.5" cy="9.5" r="1.5" />
      <path d="M21 16l-5-4-8 8" />
    </>
  ),
  bell: <path d="M6 9a6 6 0 0112 0c0 5 2 6 2 6H4s2-1 2-6zM10 20a2 2 0 004 0" />,
  arrowLeft: <path d="M19 12H5M11 6l-6 6 6 6" />,
  arrowRight: <path d="M5 12h14M13 6l6 6-6 6" />,
  sun: <path d="M12 8a4 4 0 100 8 4 4 0 000-8zM12 2v2M12 20v2M4 12H2M22 12h-2M5 5l1.5 1.5M17.5 17.5L19 19M19 5l-1.5 1.5M6.5 17.5L5 19" />,
  lock: (
    <>
      <rect x="4" y="10" width="16" height="11" rx="2" />
      <path d="M8 10V7a4 4 0 018 0v3" />
    </>
  ),
  palette: (
    <>
      <path d="M12 3a9 9 0 100 18h1.4a2 2 0 001.4-3.4 2 2 0 011.4-3.4H18a3 3 0 003-3A8.5 8.5 0 0012 3z" />
      <circle cx="7.5" cy="11.5" r="0.9" fill="currentColor" />
      <circle cx="10.5" cy="7.5" r="0.9" fill="currentColor" />
      <circle cx="15" cy="8" r="0.9" fill="currentColor" />
    </>
  ),
  reset: <path d="M4 10a8 8 0 1114 5M4 10V5M4 10h5" />,
  trash: <path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v6M14 11v6" />,
  upload: <path d="M12 16V4M8 8l4-4 4 4M5 16v4h14v-4" />,
  camera: (
    <>
      <path d="M15 15H9a3 3 0 01-3-3V9a3 3 0 013-3h6a3 3 0 013 3v3a3 3 0 01-3 3zM9 9a1 1 0 00-1-1V6a1 1 0 00-1-1H4a1 1 0 00-1 1v3a1 1 0 001 1h4a1 1 0 001-1z" />
      <rect x="2" y="7" width="20" height="12" rx="2" ry="2" />
    </>
  ),
  copy: (
    <>
      <rect x="9" y="9" width="13" height="13" rx="2" ry="2" />
      <path d="M5 15H4a2 2 0 01-2-2V4a2 2 0 012-2h9a2 2 0 012 2v1" />
    </>
  ),
  keyboard: (
    <>
      <path d="M4 6h16a1 1 0 011 1v14a1 1 0 01-1 1H4a1 1 0 01-1-1V6a1 1 0 011-1zM4 8a1 1 0 011-1h2a1 1 0 011 1v2a1 1 0 01-1 1H5a1 1 0 01-1-1V8zM10 8a1 1 0 011-1h2a1 1 0 011 1v2a1 1 0 01-1 1h-2a1 1 0 01-1-1V8zM16 8a1 1 0 011-1h2a1 1 0 011 1v2a1 1 0 01-1 1h-2a1 1 0 01-1-1V8zM4 12a1 1 0 011-1h2a1 1 0 011 1v2a1 1 0 01-1 1H5a1 1 0 01-1-1zM10 12a1 1 0 011-1h2a1 1 0 011 1v2a1 1 0 01-1 1h-2a1 1 0 01-1-1zM16 12a1 1 0 011-1h2a1 1 0 011 1v2a1 1 0 01-1 1h-2a1 1 0 01-1-1z" />
    </>
  ),
  shield: (
    <>
      <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
    </>
  ),
  help: (
    <>
      <circle cx="12" cy="12" r="1" />
      <path d="M11 12h2v2h-2zM4.93 9.34l10.14-.51a2 2 0 011.66 1.95l.51 10.14a2 2 0 01-1.95 1.66l-10.14.51a2 2 0 01-1.66-1.95l-.51-10.14a2 2 0 011.66-1.95z" />
    </>
  ),
  chevronRight: <path d="M9 18l6-6-6-6" />,
};

export const Icon = ({ name, size = 18, className = "", strokeWidth = 1.7 }) => (
  <svg
    aria-hidden="true"
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth={strokeWidth}
    strokeLinecap="round"
    strokeLinejoin="round"
    className={className}
  >
    {ICON_PATHS[name] || null}
  </svg>
);

export default Icon;
