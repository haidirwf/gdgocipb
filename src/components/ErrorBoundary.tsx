import React from "react";
import { AlertTriangle, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";

interface ErrorBoundaryState {
  hasError: boolean;
  errorMessage: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, errorMessage: "" };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      errorMessage: error.message || "Terjadi kesalahan tak terduga pada antarmuka.",
    };
  }

  handleResetDemo = () => {
    try {
      localStorage.removeItem("keloola_workspace_state_v2");
    } catch {
      // ignore storage errors
    }
    window.location.reload();
  };

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[var(--surface)] flex items-center justify-center p-6">
          <div className="max-w-md w-full rounded-[12px] border border-[var(--outline-variant)] bg-white p-6 flex flex-col gap-4">
            <div className="flex items-center gap-3">
              <div className="flex size-10 items-center justify-center rounded-[10px] bg-[var(--error-container)] text-[var(--error)] shrink-0">
                <AlertTriangle className="size-5" />
              </div>
              <div>
                <h1 className="font-display text-[17px] font-bold text-[var(--on-surface)]">
                  Pemulihan Aplikasi Keloola
                </h1>
                <p className="text-[12px] text-[var(--on-surface-variant)]">
                  Komponen mengalami kendala saat dirender.
                </p>
              </div>
            </div>

            <div className="rounded-[8px] border border-[var(--outline-variant)] bg-[var(--surface)] p-3 font-code text-[11.5px] text-[var(--on-surface-variant)] break-words">
              {this.state.errorMessage}
            </div>

            <div className="flex items-center justify-end gap-2">
              <Button
                variant="outline"
                onClick={() => window.location.reload()}
              >
                Muat Ulang
              </Button>
              <Button onClick={this.handleResetDemo}>
                <RotateCcw />
                Reset Workspace Demo
              </Button>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
