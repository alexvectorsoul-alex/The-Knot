import { BrandMark } from "@/components/BrandLoading";
import { Component, type ErrorInfo, type ReactNode } from "react";
import { Button } from "@/components/ui/button";

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
}

// Catches render errors anywhere below it so a single bug shows a
// recoverable screen instead of a blank page.
export class ErrorBoundary extends Component<Props, State> {
  state: State = { hasError: false };

  static getDerivedStateFromError(): State {
    return { hasError: true };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error("Unhandled UI error:", error, info.componentStack);
  }

  render() {
    if (!this.state.hasError) return this.props.children;

    return (
      <div className="min-h-screen bg-background flex flex-col items-center justify-center gap-4 p-6 text-center">
        <BrandMark pulse={false} />
        <p className="text-muted-foreground max-w-xs">
          Something went wrong. Your data is safe; reload the app to continue.
        </p>
        <Button className="text-black font-bold" onClick={() => window.location.reload()}>
          Reload
        </Button>
      </div>
    );
  }
}
