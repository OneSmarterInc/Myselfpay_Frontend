const paths = {
  overview: ["M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z"],
  home: ["M3 11 12 3l9 8M5 10v11h14V10M10 21v-6h4v6"],
  help: ["M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18M9.5 9a2.5 2.5 0 1 1 3.5 2.3c-.6.3-1 .9-1 1.6v.6M12 17h.01"],
  inbox: ["M4 4h16v16H4zM4 13h5l2 3h2l2-3h5"],
  calendar: ["M4 5h16v16H4zM8 3v4M16 3v4M4 10h16M8 14h2M14 14h2"],
  prices: ["M3 3h8l10 10-8 8L3 11zM7 7h.01"],
  profile: ["M4 21V3h16v18M2 21h20M8 7h2M14 7h2M8 11h2M14 11h2M10 21v-6h4v6"],
  chart: ["M4 3v18h17M8 16v-4M13 16V8M18 16V5"],
  staff: ["M16 21v-3a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v3M9 3a4 4 0 1 0 0 8 4 4 0 0 0 0-8M20 8v6M17 11h6"],
  activity: ["M3 12h4l3-8 4 16 3-8h4"],

  trash: ["M3 6h18M9 6V3h6v3M5 6l1 15h12l1-15M10 10v7M14 10v7"],
  edit: ["m16 3 5 5-12 12-6 1 1-6Z", "m14 5 5 5"],
  star: ["m12 3 2.8 5.7 6.3.9-4.5 4.4 1.1 6.2-5.7-3-5.7 3 1.1-6.2-4.5-4.4 6.3-.9Z"],
  plus: ["M12 5v14M5 12h14"],
  signout: ["M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4", "m16 17 5-5-5-5M21 12H9"],
  switch: ["M4 7h16m-4-4 4 4-4 4", "M20 17H4m4-4-4 4 4 4"],
  back: ["m14 6-6 6 6 6"],
  next: ["m10 6 6 6-6 6"],
  close: ["m6 6 12 12M6 18 18 6"],
  refresh: ["M20 7v5h-5", "M4 17v-5h5", "M6 7a7 7 0 0 1 12-1l2 3M4 15l2 3a7 7 0 0 0 12-1"],
  print: ["M6 9V3h12v6M6 17H3V9h18v8h-3", "M6 14h12v7H6zM17 11h1"],
  save: ["M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h12l4 4v12a2 2 0 0 1-2 2Z", "M7 3v6h10V3M7 21v-8h10v8"],
  check: ["m5 12 4 4L19 6"],
  link: ["M10 13a5 5 0 0 0 7 0l3-3a5 5 0 0 0-7-7l-2 2", "M14 11a5 5 0 0 0-7 0l-3 3a5 5 0 0 0 7 7l2-2"],
};
export default function Icon({ name }) {
  return <svg className="action-icon" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
    {(paths[name] || []).map(d => <path key={d} d={d} />)}
  </svg>;
}
