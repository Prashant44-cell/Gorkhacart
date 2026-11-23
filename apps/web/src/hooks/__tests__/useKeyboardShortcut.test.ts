import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { renderHook } from "@testing-library/react";
import {
  useKeyboardShortcut,
  isTypingInInput,
  matchesShortcut,
} from "../useKeyboardShortcut";

describe("isTypingInInput helper", () => {
  it("detects standard input and textarea elements", () => {
    const input = document.createElement("input");
    const textarea = document.createElement("textarea");
    const select = document.createElement("select");
    const div = document.createElement("div");

    expect(isTypingInInput(input)).toBe(true);
    expect(isTypingInInput(textarea)).toBe(true);
    expect(isTypingInInput(select)).toBe(true);
    expect(isTypingInInput(div)).toBe(false);
  });

  it("detects contenteditable and role=textbox elements", () => {
    const editableDiv = document.createElement("div");
    editableDiv.setAttribute("contenteditable", "true");

    const roleTextbox = document.createElement("div");
    roleTextbox.setAttribute("role", "textbox");

    expect(isTypingInInput(editableDiv)).toBe(true);
    expect(isTypingInInput(roleTextbox)).toBe(true);
  });

  it("detects typing in nested children of role=textbox and role=searchbox", () => {
    const container = document.createElement("div");
    container.setAttribute("role", "textbox");
    const p = document.createElement("p");
    const span = document.createElement("span");
    p.appendChild(span);
    container.appendChild(p);

    expect(isTypingInInput(span)).toBe(true);

    const searchContainer = document.createElement("div");
    searchContainer.setAttribute("role", "searchbox");
    const searchInputChild = document.createElement("span");
    searchContainer.appendChild(searchInputChild);

    expect(isTypingInInput(searchInputChild)).toBe(true);
  });

  it("detects typing in nested children of contenteditable elements", () => {
    const editor = document.createElement("div");
    editor.setAttribute("contenteditable", "true");
    const innerEm = document.createElement("em");
    editor.appendChild(innerEm);

    expect(isTypingInInput(innerEm)).toBe(true);
  });

  it("returns false for regular elements outside editable controls", () => {
    const section = document.createElement("section");
    const button = document.createElement("button");
    section.appendChild(button);

    expect(isTypingInInput(button)).toBe(false);
    expect(isTypingInInput(section)).toBe(false);
  });
});

describe("matchesShortcut helper", () => {
  it("matches simple key without modifiers", () => {
    const escEvent = new KeyboardEvent("keydown", { key: "Escape" });
    expect(matchesShortcut(escEvent, { combo: "escape", description: "test" })).toBe(true);

    const slashEvent = new KeyboardEvent("keydown", { key: "/" });
    expect(matchesShortcut(slashEvent, { combo: "/", description: "search" })).toBe(true);
  });

  it("matches modifier combinations", () => {
    const ctrlSEvent = new KeyboardEvent("keydown", { key: "s", ctrlKey: true });
    expect(matchesShortcut(ctrlSEvent, { combo: "ctrl+s", description: "save" })).toBe(true);

    const shiftQuestionEvent = new KeyboardEvent("keydown", {
      key: "?",
      shiftKey: true,
    });
    expect(
      matchesShortcut(shiftQuestionEvent, { combo: "shift+?", description: "help" })
    ).toBe(true);
  });
});

describe("useKeyboardShortcut hook", () => {
  let addEventSpy: any;
  let removeEventSpy: any;

  beforeEach(() => {
    addEventSpy = vi.spyOn(window, "addEventListener");
    removeEventSpy = vi.spyOn(window, "removeEventListener");
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("attaches listener to window and triggers handler on match", () => {
    const handler = vi.fn();
    renderHook(() =>
      useKeyboardShortcut({
        combo: "mod+k",
        handler,
        description: "Command palette",
      })
    );

    expect(addEventSpy).toHaveBeenCalledWith("keydown", expect.any(Function));

    // Dispatch matching event
    const event = new KeyboardEvent("keydown", {
      key: "k",
      ctrlKey: true,
      bubbles: true,
      cancelable: true,
    });
    window.dispatchEvent(event);

    expect(handler).toHaveBeenCalledTimes(1);
  });

  it("suppresses trigger when focus is inside an input element", () => {
    const handler = vi.fn();
    renderHook(() =>
      useKeyboardShortcut({
        combo: "mod+k",
        handler,
        description: "Command palette",
        allowInInputs: false,
      })
    );

    const input = document.createElement("input");
    document.body.appendChild(input);

    const event = new KeyboardEvent("keydown", {
      key: "k",
      ctrlKey: true,
      bubbles: true,
      cancelable: true,
    });
    Object.defineProperty(event, "target", { value: input, enumerable: true });

    window.dispatchEvent(event);

    expect(handler).not.toHaveBeenCalled();

    document.body.removeChild(input);
  });

  it("allows trigger inside inputs when allowInInputs is true", () => {
    const handler = vi.fn();
    renderHook(() =>
      useKeyboardShortcut({
        combo: "escape",
        handler,
        description: "Dismiss modal",
        allowInInputs: true,
      })
    );

    const textarea = document.createElement("textarea");
    document.body.appendChild(textarea);

    const event = new KeyboardEvent("keydown", {
      key: "Escape",
      bubbles: true,
      cancelable: true,
    });
    Object.defineProperty(event, "target", { value: textarea, enumerable: true });

    window.dispatchEvent(event);

    expect(handler).toHaveBeenCalledTimes(1);

    document.body.removeChild(textarea);
  });

  it("cleans up event listener on unmount", () => {
    const handler = vi.fn();
    const { unmount } = renderHook(() =>
      useKeyboardShortcut({
        combo: "mod+s",
        handler,
        description: "Save",
      })
    );

    unmount();
    expect(removeEventSpy).toHaveBeenCalledWith("keydown", expect.any(Function));
  });
});
