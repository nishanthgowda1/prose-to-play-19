import { ClientOnly } from "@tanstack/react-router";
import { Suspense, lazy } from "react";

const VoidScene = lazy(() => import("./three/VoidScene"));

function Placeholder() {
  return <div className="absolute inset-0 bg-void grid-lines" aria-hidden />;
}

/** Renders the WebGL scene only in the browser, after hydration. */
export function Scene3D({ compact = false }: { compact?: boolean }) {
  return (
    <div className="absolute inset-0" aria-hidden>
      <ClientOnly fallback={<Placeholder />}>
        <Suspense fallback={<Placeholder />}>
          <VoidScene compact={compact} />
        </Suspense>
      </ClientOnly>
    </div>
  );
}
