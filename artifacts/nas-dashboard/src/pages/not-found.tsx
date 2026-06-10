import { AlertCircle } from "lucide-react";

export default function NotFound() {
  return (
    <div className="min-h-screen ds-login-bg flex items-center justify-center p-6">
      <div className="bg-card rounded-xl shadow-sm border border-border p-8 max-w-md w-full text-center">
        <AlertCircle className="h-10 w-10 text-destructive mx-auto mb-4" />
        <h1 className="text-lg font-semibold mb-2">Page not found</h1>
        <p className="text-[13px] text-muted-foreground">
          The page you requested does not exist.
        </p>
      </div>
    </div>
  );
}
