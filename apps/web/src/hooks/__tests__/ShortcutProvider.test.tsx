import React from "react";
import { describe, it, expect } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { ShortcutProvider } from "@/components/navigation/ShortcutProvider";
import { useKeyboardShortcut } from "@/hooks/useKeyboardShortcut";

const ConsumerComponent = () => {
  useKeyboardShortcut({
    combo: "mod+s",
    description: "Save active draft",
    category: "Editing",
    handler: () => {},
  });

  return <div>Shortcut Consumer Mounted</div>;
};

describe("ShortcutProvider component", () => {
  it("renders children and registers child shortcuts", () => {
    render(
      <ShortcutProvider>
        <ConsumerComponent />
      </ShortcutProvider>
    );

    expect(screen.getByText("Shortcut Consumer Mounted")).toBeDefined();
  });

  it("opens cheat sheet modal when '?' is pressed", () => {
    render(
      <ShortcutProvider>
        <ConsumerComponent />
      </ShortcutProvider>
    );

    // Press '?'
    fireEvent.keyDown(window, { key: "?" });

    expect(screen.getByText("Keyboard Shortcuts")).toBeDefined();
    expect(screen.getByText("किबोर्ड सर्टकटहरू")).toBeDefined();
    expect(screen.getByText("Open Global Command Palette")).toBeDefined();
    expect(screen.getByText("Save active draft")).toBeDefined();
  });

  it("closes cheat sheet modal when Close button is clicked", () => {
    render(
      <ShortcutProvider>
        <ConsumerComponent />
      </ShortcutProvider>
    );

    // Open cheat sheet
    fireEvent.keyDown(window, { key: "?" });
    expect(screen.getByText("Keyboard Shortcuts")).toBeDefined();

    // Click Close
    const closeButtons = screen.getAllByRole("button", { name: /Close/i });
    fireEvent.click(closeButtons[0]);

    expect(screen.queryByText("Keyboard Shortcuts")).toBeNull();
  });
});
