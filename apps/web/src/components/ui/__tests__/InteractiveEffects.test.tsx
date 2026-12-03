import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { MorphingButton } from "../MorphingButton";
import { FloatingInput } from "../FloatingInput";
import { TextScramble } from "../TextScramble";

describe("MorphingButton, FloatingInput & TextScramble UI components", () => {
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it("MorphingButton expands from trigger into floating input, submits value, and collapses", async () => {
    const onSubmit = vi.fn();
    render(<MorphingButton buttonText="Notify Me" onSubmit={onSubmit} />);

    const triggerBtn = screen.getByRole("button", { name: "Notify Me" });
    expect(screen.queryByRole("textbox")).toBeNull();

    fireEvent.click(triggerBtn);
    const input = screen.getByPlaceholderText("Enter your email...");
    fireEvent.change(input, { target: { value: "customer@gorkhakart.np" } });
    fireEvent.click(screen.getByRole("button", { name: "Send" }));

    await waitFor(() => {
      expect(onSubmit).toHaveBeenCalledWith("customer@gorkhakart.np");
    });

    expect(screen.getByRole("status").textContent).toContain("customer@gorkhakart.np");
    expect(screen.getByRole("button", { name: "Notify Me" })).toBeDefined();
  });

  it("MorphingButton supports Escape key to collapse without submitting", () => {
    const onSubmit = vi.fn();
    render(<MorphingButton buttonText="Notify Me" onSubmit={onSubmit} />);

    fireEvent.click(screen.getByRole("button", { name: "Notify Me" }));
    const input = screen.getByPlaceholderText("Enter your email...");
    fireEvent.keyDown(input, { key: "Escape" });

    expect(screen.getByRole("button", { name: "Notify Me" })).toBeDefined();
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it("FloatingInput preserves accessible label and placeholder queries while displaying validation errors", () => {
    const onChange = vi.fn();
    render(
      <FloatingInput
        label="Email"
        placeholder="admin@gorkhakart.np"
        value=""
        onChange={onChange}
        error="Invalid email format"
      />
    );

    const byLabel = screen.getByLabelText("Email");
    const byPlaceholder = screen.getByPlaceholderText("admin@gorkhakart.np");
    expect(byLabel).toBe(byPlaceholder);

    fireEvent.change(byLabel, { target: { value: "test@example.com" } });
    expect(onChange).toHaveBeenCalled();
    expect(screen.getByRole("alert").textContent).toBe("Invalid email format");
  });

  it("TextScramble scrambles characters cleanly and settles on final order number", async () => {
    vi.useFakeTimers();
    const { container } = render(
      <TextScramble prefix="#" text="GK-948271" durationMs={300} stepMs={30} />
    );

    const tag = container.firstElementChild as HTMLElement;
    expect(tag.textContent).toContain("#GK-948271");

    await act(async () => {
      await vi.advanceTimersByTimeAsync(20);
    });
    expect(tag.getAttribute("data-scrambling")).toBe("true");
    expect(tag.textContent).toContain("#GK-948271");

    await act(async () => {
      await vi.advanceTimersByTimeAsync(400);
    });
    expect(tag.getAttribute("data-scrambling")).toBe("false");
    expect(tag.textContent).toBe("#GK-948271");
  });

  it("TextScramble skips animation when prefers-reduced-motion is enabled", () => {
    vi.stubGlobal(
      "matchMedia",
      vi.fn().mockImplementation(() => ({
        matches: true,
        addListener: vi.fn(),
        removeListener: vi.fn(),
      }))
    );

    const { container } = render(<TextScramble prefix="#" text="GK-112233" durationMs={500} />);
    const tag = container.firstElementChild as HTMLElement;
    expect(tag.getAttribute("data-scrambling")).toBe("false");
    expect(tag.textContent).toBe("#GK-112233");
  });
});
