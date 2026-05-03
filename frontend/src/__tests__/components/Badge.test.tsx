import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import { SeverityBadge, TypeBadge } from "../../components/Badge";

describe("SeverityBadge", () => {
  it("renders the 'error' label for error severity", () => {
    render(<SeverityBadge severity="error" />);
    expect(screen.getByText("error")).toBeInTheDocument();
  });

  it("renders the 'warning' label for warning severity", () => {
    render(<SeverityBadge severity="warning" />);
    expect(screen.getByText("warning")).toBeInTheDocument();
  });

  it("renders the 'info' label for info severity", () => {
    render(<SeverityBadge severity="info" />);
    expect(screen.getByText("info")).toBeInTheDocument();
  });

  it("applies red colour classes for error severity", () => {
    const { container } = render(<SeverityBadge severity="error" />);
    expect(container.firstChild).toHaveClass("text-red-300");
  });

  it("applies amber colour classes for warning severity", () => {
    const { container } = render(<SeverityBadge severity="warning" />);
    expect(container.firstChild).toHaveClass("text-amber-300");
  });

  it("applies blue colour classes for info severity", () => {
    const { container } = render(<SeverityBadge severity="info" />);
    expect(container.firstChild).toHaveClass("text-blue-300");
  });
});

describe("TypeBadge", () => {
  it("renders the 'syntax' label for syntax type", () => {
    render(<TypeBadge type="syntax" />);
    expect(screen.getByText("syntax")).toBeInTheDocument();
  });

  it("renders the 'runtime' label for runtime type", () => {
    render(<TypeBadge type="runtime" />);
    expect(screen.getByText("runtime")).toBeInTheDocument();
  });

  it("renders the 'logical' label for logical type", () => {
    render(<TypeBadge type="logical" />);
    expect(screen.getByText("logical")).toBeInTheDocument();
  });

  it("applies purple colour classes for syntax type", () => {
    const { container } = render(<TypeBadge type="syntax" />);
    expect(container.firstChild).toHaveClass("text-purple-300");
  });

  it("applies orange colour classes for runtime type", () => {
    const { container } = render(<TypeBadge type="runtime" />);
    expect(container.firstChild).toHaveClass("text-orange-300");
  });

  it("applies cyan colour classes for logical type", () => {
    const { container } = render(<TypeBadge type="logical" />);
    expect(container.firstChild).toHaveClass("text-cyan-300");
  });
});
