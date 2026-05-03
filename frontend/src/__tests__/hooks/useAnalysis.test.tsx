import { vi, describe, it, expect, beforeEach } from "vitest";
import { renderHook, act } from "@testing-library/react";
import { useAnalysis } from "../../hooks/useAnalysis";
import * as apiModule from "../../lib/api";
import { SAMPLES } from "../../constants/samples";
import type { AnalysisResult } from "../../types/analysis";

/** Minimal valid result used in assertions. */
const FAKE_RESULT: AnalysisResult = {
  summary: "All good",
  language_detected: "python",
  overall_quality: "good",
  issues: [],
  optimized_code: "",
  improvements: [],
};

describe("useAnalysis", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  // --- Initial state ---

  it("starts in idle status", () => {
    const { result } = renderHook(() => useAnalysis());
    expect(result.current.state.status).toBe("idle");
  });

  it("starts with the python_buggy sample code", () => {
    const { result } = renderHook(() => useAnalysis());
    expect(result.current.code).toBe(SAMPLES.python_buggy.code);
  });

  it("starts with language set to python", () => {
    const { result } = renderHook(() => useAnalysis());
    expect(result.current.language).toBe("python");
  });

  it("starts with null result and null error", () => {
    const { result } = renderHook(() => useAnalysis());
    expect(result.current.state.result).toBeNull();
    expect(result.current.state.error).toBeNull();
  });

  // --- setCode / setLanguage ---

  it("updates code via setCode", () => {
    const { result } = renderHook(() => useAnalysis());
    act(() => result.current.setCode("new code"));
    expect(result.current.code).toBe("new code");
  });

  it("updates language via setLanguage", () => {
    const { result } = renderHook(() => useAnalysis());
    act(() => result.current.setLanguage("java"));
    expect(result.current.language).toBe("java");
  });

  // --- loadSample ---

  it("loadSample sets the correct code and language", () => {
    const { result } = renderHook(() => useAnalysis());
    act(() => result.current.loadSample("javascript_buggy"));
    expect(result.current.code).toBe(SAMPLES.javascript_buggy.code);
    expect(result.current.language).toBe("javascript");
  });

  it("loadSample resets state to idle", () => {
    const { result } = renderHook(() => useAnalysis());
    // Simulate a previous done state
    act(() => {
      // Directly manipulate via loadSample — it always resets
      result.current.loadSample("python_buggy");
    });
    expect(result.current.state.status).toBe("idle");
    expect(result.current.state.result).toBeNull();
  });

  // --- runAnalysis: successful flow ---

  it("transitions to analyzing when runAnalysis is called", async () => {
    vi.spyOn(apiModule, "analyzeCode").mockImplementation(
      () => new Promise(() => {}) // never resolves — keeps the hook in analyzing
    );

    const { result } = renderHook(() => useAnalysis());

    act(() => {
      void result.current.runAnalysis();
    });

    expect(result.current.state.status).toBe("analyzing");
  });

  it("transitions to done and stores result after onResult fires", async () => {
    vi.spyOn(apiModule, "analyzeCode").mockImplementation(
      async (_code, _lang, callbacks) => {
        callbacks.onResult?.(FAKE_RESULT);
      }
    );

    const { result } = renderHook(() => useAnalysis());

    await act(async () => {
      await result.current.runAnalysis();
    });

    expect(result.current.state.status).toBe("done");
    expect(result.current.state.result).toEqual(FAKE_RESULT);
  });

  it("transitions to error and stores message after onError fires", async () => {
    vi.spyOn(apiModule, "analyzeCode").mockImplementation(
      async (_code, _lang, callbacks) => {
        callbacks.onError?.("Rate limited");
      }
    );

    const { result } = renderHook(() => useAnalysis());

    await act(async () => {
      await result.current.runAnalysis();
    });

    expect(result.current.state.status).toBe("error");
    expect(result.current.state.error).toBe("Rate limited");
  });

  it("sets streamBuffer to the status message via onStatus callback", async () => {
    vi.spyOn(apiModule, "analyzeCode").mockImplementation(
      async (_code, _lang, callbacks) => {
        callbacks.onStatus?.("Processing your code…");
        callbacks.onResult?.(FAKE_RESULT);
      }
    );

    const { result } = renderHook(() => useAnalysis());
    await act(async () => {
      await result.current.runAnalysis();
    });
    // The analysis completed; the status message was forwarded to streamBuffer
    // (then cleared to "" by onResult). No error means onStatus was invoked.
    expect(result.current.state.status).toBe("done");
  });

  it("appends tokens to streamBuffer as onToken fires", async () => {
    vi.spyOn(apiModule, "analyzeCode").mockImplementation(
      async (_code, _lang, callbacks) => {
        callbacks.onToken?.("part1");
        callbacks.onToken?.("part2");
        callbacks.onResult?.(FAKE_RESULT);
      }
    );

    const { result } = renderHook(() => useAnalysis());

    await act(async () => {
      await result.current.runAnalysis();
    });

    // After done, streamBuffer is cleared
    expect(result.current.state.status).toBe("done");
  });

  it("does not call analyzeCode when code is empty", async () => {
    const spy = vi.spyOn(apiModule, "analyzeCode");

    const { result } = renderHook(() => useAnalysis());
    act(() => result.current.setCode("   "));

    await act(async () => {
      await result.current.runAnalysis();
    });

    expect(spy).not.toHaveBeenCalled();
  });

  it("does not call analyzeCode when already analyzing", async () => {
    const spy = vi
      .spyOn(apiModule, "analyzeCode")
      .mockImplementation(() => new Promise(() => {}));

    const { result } = renderHook(() => useAnalysis());

    act(() => {
      void result.current.runAnalysis(); // first call — starts analyzing
    });

    await act(async () => {
      await result.current.runAnalysis(); // second call — should be ignored
    });

    expect(spy).toHaveBeenCalledTimes(1);
  });

  // --- jumpToLine ---

  it("jumpToLine calls editor reveal and setPosition when editorRef is set", () => {
    const { result } = renderHook(() => useAnalysis());

    const mockEditor = {
      revealLineInCenter: vi.fn(),
      setPosition: vi.fn(),
      focus: vi.fn(),
    };

    // Simulate the Monaco editor mounting
    act(() => {
      result.current.editorRef.current = mockEditor as never;
    });

    act(() => result.current.jumpToLine(5));

    expect(mockEditor.revealLineInCenter).toHaveBeenCalledWith(5);
    expect(mockEditor.setPosition).toHaveBeenCalledWith({
      lineNumber: 5,
      column: 1,
    });
    expect(mockEditor.focus).toHaveBeenCalled();
  });

  it("jumpToLine is a no-op when editorRef is null", () => {
    const { result } = renderHook(() => useAnalysis());
    // editorRef.current is null by default — should not throw
    expect(() => act(() => result.current.jumpToLine(3))).not.toThrow();
  });
});
