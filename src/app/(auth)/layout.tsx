export default function AuthLayout({
  children
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4 py-10">
      <div className="w-full max-w-md space-y-8">
        <div className="text-center">
          <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-xl border border-border bg-surface text-xs font-semibold text-foreground">
            AD
          </div>
          <h1 className="text-xl font-semibold tracking-tight text-foreground">Anchorage Digital MVP</h1>
          <p className="mt-1 text-sm text-muted">Institutional Access Console</p>
        </div>
        {children}
      </div>
    </div>
  );
}