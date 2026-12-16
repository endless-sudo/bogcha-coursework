// Minimal 1.75px line icons (16px). Inherit currentColor.
const s = { width: 16, height: 16, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 1.75, strokeLinecap: 'round', strokeLinejoin: 'round' };

export const IconOverview = (p) => (<svg {...s} {...p}><rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/></svg>);
export const IconChildren = (p) => (<svg {...s} {...p}><circle cx="9" cy="7" r="3"/><path d="M3 20a6 6 0 0 1 12 0"/><path d="M16 3.5a3 3 0 0 1 0 7"/><path d="M21 20a6 6 0 0 0-5-5.9"/></svg>);
export const IconFinance = (p) => (<svg {...s} {...p}><rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 10h18"/><path d="M7 15h3"/></svg>);
export const IconCheck = (p) => (<svg {...s} {...p}><path d="M20 6 9 17l-5-5"/></svg>);
export const IconPlus = (p) => (<svg {...s} {...p}><path d="M12 5v14M5 12h14"/></svg>);

export const IconCalendar = (p) => (<svg {...s} {...p}><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M7 3v4m10-4v4M3 10h18m-13 5 2 2 5-5"/></svg>);
