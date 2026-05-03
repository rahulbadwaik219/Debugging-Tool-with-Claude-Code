/**
 * useAnalysis — custom hook that owns all analysis state.
 *
 * Extracting this logic out of App.tsx serves two purposes:
 *   1. The component stays focused on rendering; all business logic lives here.
 *   2. The state machine is independently testable without mounting the full UI.
 *
 * State machine transitions:
 *   idle  ─(runAnalysis)─▶  analyzing  ─(onResult)─▶  done
 *                                       └(onError) ─▶  error
 *   done / error ─(loadSample | runAnalysis)─▶  analyzing / idle
 */

import { useRef, useState } from "react";
import { analyzeCode } from "../lib/api";
import { SAMPLES } from "../constants/samples";
import type { AnalysisResult, AnalysisState } from "../types/analysis";
import type { editor } from "monaco-editor";

/** Initial state — the user has not yet run an analysis. */
const IDLE_STATE: AnalysisState = {
  status: "idle",
  streamBuffer: "",
  result: null,
  error: null,
};

/** Everything the UI needs from this hook. */
export interface UseAnalysisReturn {
  /** Current code in the editor. */
  code: string;
  setCode: (code: string) => void;
  /** Active programming language. */
  language: string;
  setLanguage: (lang: string) => void;
  /** Current analysis state machine value. */
  state: AnalysisState;
  /** Ref forwarded to the Monaco editor instance for programmatic navigation. */
  editorRef: React.MutableRefObject<editor.IStandaloneCodeEditor | null>;
  /** Trigger a new analysis for the current code and language. */
  runAnalysis: () => Promise<void>;
  /** Load one of the built-in sample snippets and reset state. */
  loadSample: (key: keyof typeof SAMPLES) => void;
  /** Reveal and focus a specific line in the Monaco editor. */
  jumpToLine: (line: number) => void;
}

/**
 * Custom hook that manages all analysis state and editor interactions.
 *
 * @returns All state values and action callbacks needed to drive the UI.
 */
export function useAnalysis(): UseAnalysisReturn {
  const [code, setCode] = useState<string>(SAMPLES.python_buggy.code);
  const [language, setLanguage] = useState<string>("python");
  const [state, setState] = useState<AnalysisState>(IDLE_STATE);
  const editorRef = useRef<editor.IStandaloneCodeEditor | null>(null);

  /**
   * Sends the current code to the backend and streams the analysis result.
   *
   * Precondition: code is non-empty and no analysis is in progress.
   * No-op if either precondition is violated.
   */
  async function runAnalysis(): Promise<void> {
    if (!code.trim() || state.status === "analyzing") return;

    setState({ status: "analyzing", streamBuffer: "", result: null, error: null });

    await analyzeCode(code, language, {
      /** Replace the stream buffer with the status message on first progress event. */
      onStatus: (msg) =>
        setState((prev) => ({ ...prev, streamBuffer: msg })),

      /** Append each incremental token to the visible stream buffer. */
      onToken: (text) =>
        setState((prev) => ({ ...prev, streamBuffer: prev.streamBuffer + text })),

      /** Transition to "done" when the full parsed result arrives. */
      onResult: (result: AnalysisResult) =>
        setState({ status: "done", streamBuffer: "", result, error: null }),

      /** Transition to "error" with the error message. */
      onError: (msg) =>
        setState({ status: "error", streamBuffer: "", result: null, error: msg }),
    });
  }

  /**
   * Loads a named sample into the editor and resets analysis state.
   *
   * @param key - Key from the {@link SAMPLES} map.
   */
  function loadSample(key: keyof typeof SAMPLES): void {
    const sample = SAMPLES[key];
    setCode(sample.code);
    setLanguage(sample.language);
    setState(IDLE_STATE);
  }

  /**
   * Scrolls the Monaco editor to the given line and places the cursor there.
   *
   * No-op when the editor has not yet been mounted.
   *
   * @param line - 1-indexed line number to reveal.
   */
  function jumpToLine(line: number): void {
    editorRef.current?.revealLineInCenter(line);
    editorRef.current?.setPosition({ lineNumber: line, column: 1 });
    editorRef.current?.focus();
  }

  return {
    code,
    setCode,
    language,
    setLanguage,
    state,
    editorRef,
    runAnalysis,
    loadSample,
    jumpToLine,
  };
}
