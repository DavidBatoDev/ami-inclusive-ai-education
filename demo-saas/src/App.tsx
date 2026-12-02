import { lazy, Suspense, useEffect, useState } from "react";
import { ErrorBoundary } from "./app/ErrorBoundary";
import { GreenScreen } from "./app/GreenScreen";
import { LoadingScreen } from "./app/LoadingScreen";
import { navigate, useRoute } from "./app/router";
import { tryImportFromHash } from "./app/share";
import HomePage from "./home/HomePage";
import { useSettings } from "./store/settings";
import { ToastHost } from "./ui";

const EditorPage = lazy(() => import("./editor/EditorPage"));

// Runs once per page load: a "#pub:" share link becomes the current project and opens in the editor.
if (tryImportFromHash()) navigate("/editor", { replace: true });

function useBodyClasses(): void {
  const { theme, greenScreen, screenReader } = useSettings();
  useEffect(() => {
    const body = document.body.classList;
    const hc = theme === "high-contrast";
    body.toggle("hc", hc);
    body.toggle("greenscreen", greenScreen);
    body.toggle("screenreader", screenReader);
    document.querySelector('meta[name="theme-color"]')?.setAttribute("content", hc ? "#000000" : "#3454d1");
  }, [theme, greenScreen, screenReader]);
}

/**
 * A share link pasted into the address bar of an open tab only changes the hash, so it is imported
 * here too. Returns a counter that remounts the editor on the imported project.
 */
function useShareLinkImports(): number {
  const [imports, setImports] = useState(0);
  useEffect(() => {
    const onHashChange = () => {
      if (!tryImportFromHash()) return;
      setImports((n) => n + 1);
      navigate("/editor");
    };
    window.addEventListener("hashchange", onHashChange);
    return () => window.removeEventListener("hashchange", onHashChange);
  }, []);
  return imports;
}

export default function App() {
  const route = useRoute();
  const { greenScreen } = useSettings();
  const imports = useShareLinkImports();
  useBodyClasses();

  return (
    <>
      {greenScreen && <GreenScreen />}
      <ErrorBoundary key={`${route.name}:${imports}`}>
        {route.name === "editor" ? (
          <Suspense fallback={<LoadingScreen />}>
            <EditorPage />
          </Suspense>
        ) : (
          <HomePage />
        )}
      </ErrorBoundary>
      <ToastHost />
    </>
  );
}
