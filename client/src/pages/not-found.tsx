export default function NotFound() {
  return (
    <div className="flex flex-col items-center justify-center h-full text-center">
      <div className="text-5xl font-bold text-muted-foreground/30 mb-4">404</div>
      <h1 className="text-lg font-semibold text-foreground">Page not found</h1>
      <p className="text-sm text-muted-foreground mt-1">This page doesn't exist.</p>
    </div>
  );
}
