import { AlertTriangle, ExternalLink } from "lucide-react";

const IS_DEMO = !import.meta.env.VITE_API_URL;

export default function DemoBanner() {
  if (!IS_DEMO) return null;
  return (
    <div className="bg-amber-500/10 border-b border-amber-500/20">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-2.5 flex items-start sm:items-center gap-2.5">
        <AlertTriangle size={14} className="text-amber-400 shrink-0 mt-0.5 sm:mt-0" />
        <p className="text-xs text-amber-300 leading-relaxed">
          <span className="font-semibold">Demo mode — localStorage only.</span>{" "}
          Data is stored in your browser, not MongoDB.{" "}
          <span className="text-amber-400">
            To enable real MongoDB integration, deploy the backend and set{" "}
            <code className="font-mono bg-amber-500/10 px-1 py-0.5 rounded text-amber-300">
              VITE_API_URL
            </code>{" "}
            in your frontend deployment.
          </span>
        </p>
        <a
          href="https://github.com#deployment"
          target="_blank"
          rel="noreferrer"
          className="shrink-0 flex items-center gap-1 text-xs text-amber-400 hover:text-amber-300 transition-colors ml-auto"
        >
          Deploy guide <ExternalLink size={11} />
        </a>
      </div>
    </div>
  );
}
