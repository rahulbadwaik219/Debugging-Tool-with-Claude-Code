import { vi, describe, it, expect, beforeEach } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import App from "../../App";
import * as useAnalysisModule from "../../hooks/useAnalysis";
import { SAMPLES } from "../../constants/samples";
import type { AnalysisResult } from "../../types/analysis";

// Monaco Editor is a heavy native dependency that can't run in jsdom.
// The mock calls onMount synchronously (so editorRef is populated) and
// exposes onChange via a click on the mock div so we can exercise that path.
vi.mock("@monaco-editor/react", () => ({
  default: ({
    onChange,
    onMount,
  }: {
    value?: string;
    onChange?: (v: string | undefined) => void;
    onMount?: (editor: unknown) => void;
    [k: string]: unknown;
  }) => {
    // Simulate the editor mounting immediately
    onMount?.({
      revealLineInCenter: () => {},
      setPosition: () => {},
      focus: () => {},
    });
    return (
      <div
        data-testid="monaco-editor"
        onClick={() => onChange?.("edited code")}
      />
    );
  },
}));

/** Minimal AnalysisResult for done-state tests. */
const FAKE_RESULT: AnalysisResult = {
  summary: "One error found",
  language_detected: "python",
  overall_quality: "poor",
  issues: [
    {
      id: 1,
      type: "syntax",
      severity: "error",
      line_start: 3,
      line_end: 3,
      title: "Missing colon",
      description: "Colon required",
      fix_code: "def foo():",
      explanation: "Python syntax",
    },
  ],
  optimized_code: "def foo():\n    pass",
  improvements: ["Add type hints"],
};

/** Factory for the default hook return value. Override per test. */
function makeHook(
  overrides?: Partial<ReturnType<typeof useAnalysisModule.useAnalysis>>
): ReturnType<typeof useAnalysisModule.useAnalysis> {
  return {
    code: "x = 1",
    setCode: vi.fn(),
    language: "python",
    setLanguage: vi.fn(),
    state: { status: "idle", streamBuffer: "", result: null, error: null },
    editorRef: { current: null },
    runAnalysis: vi.fn().mockResolvedValue(undefined),
    loadSample: vi.fn(),
    jumpToLine: vi.fn(),
    ...overrides,
  };
}

describe("App", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  // --- Idle state ---

  it("shows the 'Ready to Debug' heading in idle state", () => {
    vi.spyOn(useAnalysisModule, "useAnalysis").mockReturnValue(makeHook());
    render(<App />);
    expect(screen.getByText("Ready to Debug")).toBeInTheDocument();
  });

  it("renders the editor", () => {
    vi.spyOn(useAnalysisModule, "useAnalysis").mockReturnValue(makeHook());
    render(<App />);
    expect(screen.getByTestId("monaco-editor")).toBeInTheDocument();
  });

  it("renders sample buttons", () => {
    vi.spyOn(useAnalysisModule, "useAnalysis").mockReturnValue(makeHook());
    render(<App />);
    expect(screen.getByText("python example")).toBeInTheDocument();
    expect(screen.getByText("javascript example")).toBeInTheDocument();
  });

  it("calls loadSample when a sample button is clicked", async () => {
    const hook = makeHook();
    vi.spyOn(useAnalysisModule, "useAnalysis").mockReturnValue(hook);
    render(<App />);
    await userEvent.click(screen.getByText("python example"));
    expect(hook.loadSample).toHaveBeenCalledWith("python_buggy");
  });

  it("renders the Analyze button", () => {
    vi.spyOn(useAnalysisModule, "useAnalysis").mockReturnValue(makeHook());
    render(<App />);
    expect(screen.getByRole("button", { name: /Analyze/i })).toBeInTheDocument();
  });

  it("calls runAnalysis when Analyze is clicked", async () => {
    const hook = makeHook();
    vi.spyOn(useAnalysisModule, "useAnalysis").mockReturnValue(hook);
    render(<App />);
    await userEvent.click(screen.getByRole("button", { name: /Analyze/i }));
    expect(hook.runAnalysis).toHaveBeenCalled();
  });

  it("renders the language selector", () => {
    vi.spyOn(useAnalysisModule, "useAnalysis").mockReturnValue(makeHook());
    render(<App />);
    expect(screen.getByRole("combobox")).toBeInTheDocument();
  });

  // --- Analyzing state ---

  it("shows 'Analyzing…' button text and spinner while analyzing", () => {
    vi.spyOn(useAnalysisModule, "useAnalysis").mockReturnValue(
      makeHook({
        state: { status: "analyzing", streamBuffer: "thinking…", result: null, error: null },
      })
    );
    render(<App />);
    expect(screen.getByText("Analyzing…")).toBeInTheDocument();
  });

  it("renders the stream buffer content while analyzing", () => {
    vi.spyOn(useAnalysisModule, "useAnalysis").mockReturnValue(
      makeHook({
        state: {
          status: "analyzing",
          streamBuffer: "partial json here",
          result: null,
          error: null,
        },
      })
    );
    render(<App />);
    expect(screen.getByText("partial json here")).toBeInTheDocument();
  });

  it("shows 'Connecting to API…' when streamBuffer is empty during analysis", () => {
    vi.spyOn(useAnalysisModule, "useAnalysis").mockReturnValue(
      makeHook({
        state: { status: "analyzing", streamBuffer: "", result: null, error: null },
      })
    );
    render(<App />);
    expect(screen.getByText("Connecting to API…")).toBeInTheDocument();
  });

  // --- Error state ---

  it("shows the error message in error state", () => {
    vi.spyOn(useAnalysisModule, "useAnalysis").mockReturnValue(
      makeHook({
        state: {
          status: "error",
          streamBuffer: "",
          result: null,
          error: "Rate limited",
        },
      })
    );
    render(<App />);
    expect(screen.getByText("Rate limited")).toBeInTheDocument();
  });

  it("shows the Retry button in error state", () => {
    vi.spyOn(useAnalysisModule, "useAnalysis").mockReturnValue(
      makeHook({
        state: {
          status: "error",
          streamBuffer: "",
          result: null,
          error: "Oops",
        },
      })
    );
    render(<App />);
    expect(screen.getByRole("button", { name: /Retry/i })).toBeInTheDocument();
  });

  it("calls runAnalysis when Retry is clicked", async () => {
    const hook = makeHook({
      state: { status: "error", streamBuffer: "", result: null, error: "Oops" },
    });
    vi.spyOn(useAnalysisModule, "useAnalysis").mockReturnValue(hook);
    render(<App />);
    await userEvent.click(screen.getByRole("button", { name: /Retry/i }));
    expect(hook.runAnalysis).toHaveBeenCalled();
  });

  // --- Done state: Issues tab ---

  it("renders the Issues tab with the correct count in done state", () => {
    vi.spyOn(useAnalysisModule, "useAnalysis").mockReturnValue(
      makeHook({
        state: { status: "done", streamBuffer: "", result: FAKE_RESULT, error: null },
      })
    );
    render(<App />);
    expect(screen.getByText("Issues (1)")).toBeInTheDocument();
  });

  it("renders the issue title on the Issues tab", () => {
    vi.spyOn(useAnalysisModule, "useAnalysis").mockReturnValue(
      makeHook({
        state: { status: "done", streamBuffer: "", result: FAKE_RESULT, error: null },
      })
    );
    render(<App />);
    expect(screen.getByText("Missing colon")).toBeInTheDocument();
  });

  it("renders improvement suggestions on the Issues tab", () => {
    vi.spyOn(useAnalysisModule, "useAnalysis").mockReturnValue(
      makeHook({
        state: { status: "done", streamBuffer: "", result: FAKE_RESULT, error: null },
      })
    );
    render(<App />);
    expect(screen.getByText("Add type hints")).toBeInTheDocument();
  });

  it("shows 'Your code looks clean!' when issues array is empty", () => {
    const cleanResult: AnalysisResult = {
      ...FAKE_RESULT,
      issues: [],
      overall_quality: "good",
    };
    vi.spyOn(useAnalysisModule, "useAnalysis").mockReturnValue(
      makeHook({
        state: { status: "done", streamBuffer: "", result: cleanResult, error: null },
      })
    );
    render(<App />);
    expect(screen.getByText("Your code looks clean!")).toBeInTheDocument();
  });

  // --- Done state: Optimized Code tab ---

  it("switches to Optimized Code tab on click", async () => {
    vi.spyOn(useAnalysisModule, "useAnalysis").mockReturnValue(
      makeHook({
        state: { status: "done", streamBuffer: "", result: FAKE_RESULT, error: null },
      })
    );
    render(<App />);
    await userEvent.click(screen.getByText(/Optimized Code/));
    // pre element contains multiline content; use regex to match substring
    expect(screen.getByText(/def foo\(\):/)).toBeInTheDocument();
  });

  it("shows the Copy button on the Optimized Code tab", async () => {
    vi.spyOn(useAnalysisModule, "useAnalysis").mockReturnValue(
      makeHook({
        state: { status: "done", streamBuffer: "", result: FAKE_RESULT, error: null },
      })
    );
    render(<App />);
    await userEvent.click(screen.getByText(/Optimized Code/));
    expect(screen.getByText("Copy")).toBeInTheDocument();
  });

  it("calls clipboard.writeText when Copy is clicked", async () => {
    vi.spyOn(useAnalysisModule, "useAnalysis").mockReturnValue(
      makeHook({
        state: { status: "done", streamBuffer: "", result: FAKE_RESULT, error: null },
      })
    );
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.assign(navigator, { clipboard: { writeText } });

    render(<App />);
    await userEvent.click(screen.getByText(/Optimized Code/));
    await userEvent.click(screen.getByText("Copy"));
    expect(writeText).toHaveBeenCalledWith(FAKE_RESULT.optimized_code);
  });

  it("shows '// No changes needed' when optimized_code is empty", async () => {
    const noOptResult = { ...FAKE_RESULT, optimized_code: "" };
    vi.spyOn(useAnalysisModule, "useAnalysis").mockReturnValue(
      makeHook({
        state: { status: "done", streamBuffer: "", result: noOptResult, error: null },
      })
    );
    render(<App />);
    await userEvent.click(screen.getByText(/Optimized Code/));
    expect(screen.getByText("// No changes needed")).toBeInTheDocument();
  });

  // --- Language selector ---

  it("renders all LANGUAGES as options", () => {
    vi.spyOn(useAnalysisModule, "useAnalysis").mockReturnValue(makeHook());
    render(<App />);
    const options = screen.getAllByRole("option");
    // There are 13 languages defined in SAMPLES/LANGUAGES
    expect(options.length).toBeGreaterThanOrEqual(13);
  });

  it("calls setLanguage when the language selector changes", async () => {
    const hook = makeHook();
    vi.spyOn(useAnalysisModule, "useAnalysis").mockReturnValue(hook);
    render(<App />);
    await userEvent.selectOptions(screen.getByRole("combobox"), "java");
    expect(hook.setLanguage).toHaveBeenCalledWith("java");
  });

  it("calls setCode when the editor content changes", async () => {
    const hook = makeHook();
    vi.spyOn(useAnalysisModule, "useAnalysis").mockReturnValue(hook);
    render(<App />);
    await userEvent.click(screen.getByTestId("monaco-editor"));
    expect(hook.setCode).toHaveBeenCalledWith("edited code");
  });

  // Ensure samples constant is used (exercises SAMPLES import)
  it("renders one button per sample", () => {
    vi.spyOn(useAnalysisModule, "useAnalysis").mockReturnValue(makeHook());
    render(<App />);
    const sampleCount = Object.keys(SAMPLES).length;
    // Each sample has a "<language> example" button
    const buttons = screen
      .getAllByRole("button")
      .filter((b) => b.textContent?.includes("example"));
    expect(buttons.length).toBe(sampleCount);
  });
});
