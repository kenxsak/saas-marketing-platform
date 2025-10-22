// This layout is a pass-through to prevent nested <html> and <body> tags.
// The root layout's AppShell will handle the public vs. private layout logic.
export default function PublicLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
