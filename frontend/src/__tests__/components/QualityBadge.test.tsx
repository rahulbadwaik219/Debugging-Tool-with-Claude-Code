import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import { QualityBadge } from "../../components/QualityBadge";

describe("QualityBadge", () => {
  it("renders 'No issues' for good quality", () => {
    render(<QualityBadge quality="good" />);
    expect(screen.getByText("No issues")).toBeInTheDocument();
  });

  it("renders 'Warnings found' for fair quality", () => {
    render(<QualityBadge quality="fair" />);
    expect(screen.getByText("Warnings found")).toBeInTheDocument();
  });

  it("renders 'Errors found' for poor quality", () => {
    render(<QualityBadge quality="poor" />);
    expect(screen.getByText("Errors found")).toBeInTheDocument();
  });

  it("applies emerald colour classes for good quality", () => {
    const { container } = render(<QualityBadge quality="good" />);
    expect(container.firstChild).toHaveClass("text-emerald-300");
  });

  it("applies amber colour classes for fair quality", () => {
    const { container } = render(<QualityBadge quality="fair" />);
    expect(container.firstChild).toHaveClass("text-amber-300");
  });

  it("applies red colour classes for poor quality", () => {
    const { container } = render(<QualityBadge quality="poor" />);
    expect(container.firstChild).toHaveClass("text-red-300");
  });

  it("renders an indicator dot element", () => {
    const { container } = render(<QualityBadge quality="good" />);
    // The dot is a sibling <span> inside the badge
    const dot = container.querySelector("span > span");
    expect(dot).toBeInTheDocument();
    expect(dot).toHaveClass("rounded-full");
  });
});
