import { Component, type ErrorInfo, type ReactNode } from "react";

interface Props {
  children: ReactNode;
}

interface State {
  error: Error | null;
}

/**
 * Wraps lazy-loaded routes and catches two failure modes:
 *
 * 1. **Stale-cache chunk error** — after a new deploy, the browser may
 *    request a chunk hash that no longer exists on the server. Vite throws a
 *    TypeError whose message contains "dynamically imported module" or
 *    "Failed to fetch". We hard-reload so the browser picks up the new
 *    index.html and fresh chunk hashes.
 *
 * 2. **Any other render error** — shows a friendly message with a manual
 *    reload button instead of a blank white screen.
 */
export class ChunkErrorBoundary extends Component<Props, State> {
  state: State = { error: null };

  static getDerivedStateFromError(error: Error): State {
    return { error };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error("[ChunkErrorBoundary]", error, info.componentStack);

    if (isChunkLoadError(error)) {
      // Hard-reload once to pull the latest assets.
      // Guard against reload loops: only reload if we haven't just reloaded.
      if (!sessionStorage.getItem("chunk-reload")) {
        sessionStorage.setItem("chunk-reload", "1");
        window.location.reload();
      }
    }
  }

  handleReload = () => {
    sessionStorage.removeItem("chunk-reload");
    window.location.reload();
  };

  render() {
    const { error } = this.state;

    if (!error) return this.props.children;

    const isChunk = isChunkLoadError(error);

    return (
      <div className="flex min-h-[60vh] flex-col items-center justify-center gap-4 p-6 text-center">
        <div className="flex h-12 w-12 items-center justify-center rounded-full bg-destructive/10 text-destructive text-2xl">
          ⚠
        </div>

        <div className="space-y-1">
          <p className="font-semibold text-foreground">
            {isChunk ? "Update available" : "Something went wrong"}
          </p>
          <p className="text-sm text-muted-foreground max-w-xs">
            {isChunk
              ? "A new version of the app was deployed. Reload to get the latest."
              : "An unexpected error occurred. Reloading the page usually fixes it."}
          </p>
        </div>

        <button
          onClick={this.handleReload}
          className="rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground shadow-sm hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          Reload page
        </button>

        {!isChunk && (
          <p className="text-xs text-muted-foreground/60 font-mono">
            {error.message}
          </p>
        )}
      </div>
    );
  }
}

function isChunkLoadError(error: Error): boolean {
  const msg = error.message ?? "";
  const name = error.name ?? "";
  return (
    name === "ChunkLoadError" ||
    msg.includes("dynamically imported module") ||
    msg.includes("Failed to fetch") ||
    msg.includes("Loading chunk") ||
    msg.includes("Importing a module script failed")
  );
}
