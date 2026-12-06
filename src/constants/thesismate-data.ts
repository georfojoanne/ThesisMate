export const stages = [
  { title: 'Planning', subtitle: 'Scope & objectives', progress: 1, color: '#5865E8', icon: 'compass-outline' as const },
  { title: 'Research', subtitle: 'Literature review', progress: 0.78, color: '#8A7CF8', icon: 'search-outline' as const },
  { title: 'Documentation', subtitle: 'Chapters & citations', progress: 0.56, color: '#49BFA4', icon: 'document-text-outline' as const },
  { title: 'Design & Development', subtitle: 'Build the solution', progress: 0.34, color: '#F3AE4B', icon: 'bulb-outline' as const },
  { title: 'Testing', subtitle: 'Validate results', progress: 0.12, color: '#EF7A72', icon: 'flask-outline' as const },
  { title: 'Finalization', subtitle: 'Presentation ready', progress: 0, color: '#9AA3BA', icon: 'flag-outline' as const },
];

export const tasks = [
  { title: 'Finalize research questions', stage: 'Planning', due: 'Today', status: 'In progress', priority: 'High', member: 'AM', color: '#5865E8' },
  { title: 'Summarize related studies', stage: 'Research', due: 'Tomorrow', status: 'To do', priority: 'Medium', member: 'JL', color: '#8A7CF8' },
  { title: 'Polish Chapter 2 citations', stage: 'Documentation', due: 'Dec 10', status: 'To do', priority: 'Low', member: 'RK', color: '#49BFA4' },
  { title: 'Prototype mobile dashboard', stage: 'Design & Development', due: 'Dec 12', status: 'In progress', priority: 'High', member: 'SC', color: '#F3AE4B' },
  { title: 'Prepare adviser check-in', stage: 'Planning', due: 'Dec 14', status: 'Done', priority: 'Medium', member: 'AM', color: '#49BFA4' },
];

export const materials = [
  { name: 'A4 bond paper', quantity: '2 reams', unit: 'Ream', cost: 340, purchased: true },
  { name: 'USB flash drive', quantity: '2 pcs', unit: 'Piece', cost: 780, purchased: false },
  { name: 'Poster board', quantity: '3 pcs', unit: 'Piece', cost: 225, purchased: false },
  { name: 'Printing credits', quantity: '120 pages', unit: 'Page', cost: 600, purchased: true },
];

export const members = [
  { name: 'Avery Mendoza', role: 'Project lead', responsibility: 'Planning & coordination', initials: 'AM', color: '#5865E8' },
  { name: 'Jordan Lim', role: 'Researcher', responsibility: 'Literature review', initials: 'JL', color: '#8A7CF8' },
  { name: 'Riley Kwan', role: 'Writer', responsibility: 'Documentation', initials: 'RK', color: '#49BFA4' },
  { name: 'Sam Cruz', role: 'Developer', responsibility: 'Prototype & testing', initials: 'SC', color: '#F3AE4B' },
];
