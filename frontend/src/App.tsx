/**
 * App — root component of the AI Debugging Tool.
 *
 * Layout: two-panel split
 *   Left  — Monaco code editor with language selector and Analyze button.
 *   Right — Analysis results (streaming view, issues list, optimised code).
 *
 * All state and business logic is delegated to {@link useAnalysis}; this
 * component is responsible only for rendering.
 */

import Editor from "@monaco-editor/react";
import {
  AlertCircle,
  CheckCircle2,
  ChevronDown,
  Code2,
  Copy,
  Loader2,
  Play,
  Sparkles,
  Terminal,
  Zap,
} from "lucide-react";
import { useState } from "react";
import { useAnalysis } from "./hooks/useAnalysis";
import { IssueCard } from "./components/IssueCard";
import { SummaryBar } from "./components/SummaryBar";
import { SAMPLES, LANGUAGES } from "./constants/samples";

export default function App() {
  const {
    code,
    setCode,
    language,
    setLanguage,
    state,
    editorRef,
    runAnalysis,
    loadSample,
    jumpToLine,
  } = useAnalysis();

  const [activeTab, setActiveTab] = useState<"issues" | "optimized">("issues");
  const [copied, setCopied] = useState(false);

  const isAnalyzing = state.status === "analyzing";

  /** Copies the optimised code to the clipboard and shows a brief confirmation. */
  function copyOptimized(): void {
    if (!state.result?.optimized_code) return;
    navigator.clipboard.writeText(state.result.optimized_code).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2_000);
    });
  }

  return (
    <div className="min-h-screen bg-[#0d1117] text-white flex flex-col">
      {/* ── Top bar ── */}
      <header className="border-b border-white/10 px-6 py-4 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="p-2 bg-indigo-500/20 rounded-lg">
            <Terminal className="w-5 h-5 text-indigo-400" />
          </div>
          <div>
            <h1 className="text-lg font-semibold">AI Debugger</h1>
            <p className="text-xs text-white/40">Powered by OpenRouter</p>
          </div>
        </div>

        {/* Built-in sample buttons */}
        <div className="flex items-center gap-2">
          <span className="text-xs text-white/40 mr-1">Samples:</span>
          {Object.entries(SAMPLES).map(([key, s]) => (
            <button
              key={key}
              onClick={() => loadSample(key as keyof typeof SAMPLES)}
              className="px-3 py-1.5 text-xs rounded-md border border-white/15 text-white/60 hover:text-white hover:border-white/30 hover:bg-white/5 transition-all"
            >
              {s.language} example
            </button>
          ))}
        </div>
      </header>

      <div className="flex flex-1 overflow-hidden">
        {/* ── Left panel — code editor ── */}
        <div className="flex flex-col w-1/2 border-r border-white/10">
          {/* Editor toolbar */}
          <div className="flex items-center gap-3 px-4 py-2 border-b border-white/10 bg-white/[0.02]">
            <Code2 className="w-4 h-4 text-white/40" />

            {/* Language selector */}
            <div className="relative">
              <select
                value={language}
                onChange={(e) => setLanguage(e.target.value)}
                className="appearance-none bg-white/10 border border-white/15 rounded-md px-3 py-1.5 text-sm pr-8 cursor-pointer hover:bg-white/15 transition-colors focus:outline-none focus:ring-1 focus:ring-indigo-500"
              >
                {LANGUAGES.map((l) => (
                  <option key={l} value={l} className="bg-[#1e2530]">
                    {l}
                  </option>
                ))}
              </select>
              <ChevronDown className="absolute right-2 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-white/40 pointer-events-none" />
            </div>

            <div className="flex-1" />

            {/* Analyze button */}
            <button
              onClick={runAnalysis}
              disabled={isAnalyzing || !code.trim()}
              className={`flex items-center gap-2 px-5 py-2 rounded-lg text-sm font-semibold transition-all ${
                isAnalyzing || !code.trim()
                  ? "opacity-50 cursor-not-allowed bg-indigo-600/60"
                  : "bg-indigo-600 hover:bg-indigo-500 active:scale-[0.98] shadow-lg shadow-indigo-500/20"
              }`}
            >
              {isAnalyzing ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Analyzing…
                </>
              ) : (
                <>
                  <Play className="w-4 h-4" />
                  Analyze
                </>
              )}
            </button>
          </div>

          {/* Monaco editor */}
          <div className="flex-1 overflow-hidden">
            <Editor
              height="100%"
              language={language}
              value={code}
              onChange={(v) => setCode(v ?? "")}
              onMount={(editor) => {
                editorRef.current = editor;
              }}
              theme="vs-dark"
              options={{
                fontSize: 13,
                fontFamily: "JetBrains Mono, Fira Code, monospace",
                minimap: { enabled: false },
                lineNumbers: "on",
                wordWrap: "on",
                scrollBeyondLastLine: false,
                padding: { top: 16, bottom: 16 },
                renderLineHighlight: "line",
                smoothScrolling: true,
              }}
            />
          </div>
        </div>

        {/* ── Right panel — results ── */}
        <div className="flex flex-col w-1/2 overflow-hidden">
          {/* Idle: prompt the user to start */}
          {state.status === "idle" && (
            <div className="flex-1 flex flex-col items-center justify-center text-center p-12 gap-4">
              <div className="p-4 bg-indigo-500/10 rounded-2xl">
                <Sparkles className="w-10 h-10 text-indigo-400" />
              </div>
              <h2 className="text-xl font-semibold">Ready to Debug</h2>
              <p className="text-sm text-white/50 max-w-sm leading-relaxed">
                Paste your code in the editor, select the language, and click{" "}
                <strong className="text-white/70">Analyze</strong> to detect
                syntax, runtime, and logical errors with AI-powered explanations
                and fixes.
              </p>
            </div>
          )}

          {/* Analyzing: live token stream */}
          {state.status === "analyzing" && (
            <div className="flex-1 flex flex-col">
              <div className="flex items-center gap-3 px-5 py-4 border-b border-white/10">
                <Loader2 className="w-4 h-4 animate-spin text-indigo-400" />
                <span className="text-sm text-white/60">
                  Model is thinking…
                </span>
              </div>
              <div className="flex-1 overflow-y-auto p-5">
                <pre className="text-xs text-white/30 font-mono whitespace-pre-wrap leading-relaxed">
                  {state.streamBuffer || "Connecting to API…"}
                </pre>
              </div>
            </div>
          )}

          {/* Error state */}
          {state.status === "error" && (
            <div className="flex-1 flex items-center justify-center p-12">
              <div className="text-center space-y-3">
                <AlertCircle className="w-10 h-10 text-red-400 mx-auto" />
                <p className="text-sm font-medium text-red-300">
                  Analysis failed
                </p>
                <p className="text-xs text-white/40 max-w-sm">{state.error}</p>
                <button
                  onClick={runAnalysis}
                  className="mt-2 px-4 py-2 text-sm rounded-lg bg-white/10 hover:bg-white/15 transition-colors"
                >
                  Retry
                </button>
              </div>
            </div>
          )}

          {/* Done: summary + tabbed results */}
          {state.status === "done" && state.result && (
            <div className="flex-1 flex flex-col overflow-hidden">
              {/* Quality + counts summary strip */}
              <SummaryBar result={state.result} />

              {/* Tab switcher */}
              <div className="flex border-b border-white/10">
                <button
                  onClick={() => setActiveTab("issues")}
                  className={`flex-1 px-4 py-2.5 text-sm font-medium transition-colors ${
                    activeTab === "issues"
                      ? "text-white border-b-2 border-indigo-500 bg-white/[0.03]"
                      : "text-white/50 hover:text-white/80"
                  }`}
                >
                  Issues ({state.result.issues.length})
                </button>
                <button
                  onClick={() => setActiveTab("optimized")}
                  className={`flex-1 px-4 py-2.5 text-sm font-medium transition-colors flex items-center justify-center gap-1.5 ${
                    activeTab === "optimized"
                      ? "text-white border-b-2 border-indigo-500 bg-white/[0.03]"
                      : "text-white/50 hover:text-white/80"
                  }`}
                >
                  <Zap className="w-3.5 h-3.5" />
                  Optimized Code
                </button>
              </div>

              {/* Tab content */}
              <div className="flex-1 overflow-y-auto">
                {activeTab === "issues" && (
                  <div className="p-4 space-y-3">
                    {state.result.issues.length === 0 ? (
                      <div className="text-center py-12 text-white/40 space-y-2">
                        <CheckCircle2 className="w-8 h-8 mx-auto text-emerald-400" />
                        <p className="text-sm">Your code looks clean!</p>
                      </div>
                    ) : (
                      state.result.issues.map((issue) => (
                        <IssueCard
                          key={issue.id}
                          issue={issue}
                          onLineClick={jumpToLine}
                        />
                      ))
                    )}

                    {/* General improvements list */}
                    {state.result.improvements.length > 0 && (
                      <div className="mt-4 rounded-lg border border-white/10 bg-white/5 p-4">
                        <h3 className="text-xs font-semibold uppercase tracking-wide text-white/50 mb-3">
                          General Improvements
                        </h3>
                        <ul className="space-y-2">
                          {state.result.improvements.map((tip, i) => (
                            <li
                              key={i}
                              className="flex items-start gap-2 text-sm text-white/60"
                            >
                              <span className="mt-1 w-1.5 h-1.5 rounded-full bg-indigo-400 flex-shrink-0" />
                              {tip}
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </div>
                )}

                {activeTab === "optimized" && (
                  <div className="p-4">
                    <div className="rounded-lg border border-white/10 overflow-hidden">
                      <div className="flex items-center justify-between px-4 py-2 border-b border-white/10 bg-white/5">
                        <span className="text-xs text-white/40 font-medium uppercase tracking-wide">
                          Fixed &amp; Optimized
                        </span>
                        <button
                          onClick={copyOptimized}
                          className="flex items-center gap-1.5 text-xs text-white/50 hover:text-white/80 transition-colors"
                        >
                          <Copy className="w-3.5 h-3.5" />
                          {copied ? "Copied!" : "Copy"}
                        </button>
                      </div>
                      <pre className="text-xs font-mono p-4 overflow-x-auto text-white/80 leading-relaxed whitespace-pre bg-black/30">
                        {state.result.optimized_code || "// No changes needed"}
                      </pre>
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
