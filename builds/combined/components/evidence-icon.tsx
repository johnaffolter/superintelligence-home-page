const paths = {
  edit: "m14 5 5 5M4 20l5-1L20 8l-5-5L4 14z",
  studies: "M4 5h6a2 2 0 0 1 2 2v13a3 3 0 0 0-3-2H4zM20 5h-6a2 2 0 0 0-2 2v13a3 3 0 0 1 3-2h5z",
  next: "M5 12h13m-6-6 6 6-6 6",
  evidence: "M4 20h16V4H4zM8 9h8M8 13h8M8 17h5",
  share: "M14 4h6v6m0-6-9 9m8 0v7H4V5h7",
};

export function EvidenceIcon({ name }: { name: keyof typeof paths }) {
  return <svg className="evidence-icon" aria-hidden="true" focusable="false" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"><path d={paths[name]} /></svg>;
}
