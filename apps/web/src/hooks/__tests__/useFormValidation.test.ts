import { describe, it, expect, vi } from "vitest";
import { renderHook, act } from "@testing-library/react";
import { z } from "zod";
import { useFormValidation, focusFirstInvalidField } from "../useFormValidation";

const testSchema = z.object({
  fullName: z.string().min(3, "Full name must be at least 3 characters"),
  email: z.string().email("Invalid email address"),
  age: z.number().min(18, "Must be at least 18"),
});

describe("useFormValidation hook", () => {
  it("initializes with provided values and empty errors", () => {
    const { result } = renderHook(() =>
      useFormValidation({
        schema: testSchema,
        initialValues: { fullName: "", email: "", age: 0 },
      })
    );

    expect(result.current.values.fullName).toBe("");
    expect(result.current.errors).toEqual({});
    expect(result.current.touched).toEqual({});
    expect(result.current.isDirty).toBe(false);
  });

  it("updates field value and marks dirty", () => {
    const { result } = renderHook(() =>
      useFormValidation({
        schema: testSchema,
        initialValues: { fullName: "", email: "", age: 20 },
      })
    );

    act(() => {
      result.current.setFieldValue("fullName", "Bikash Gurung");
    });

    expect(result.current.values.fullName).toBe("Bikash Gurung");
    expect(result.current.isDirty).toBe(true);
  });

  it("validates on blur when validateMode is 'onBlur'", () => {
    const { result } = renderHook(() =>
      useFormValidation({
        schema: testSchema,
        initialValues: { fullName: "A", email: "bad-email", age: 10 },
        validateMode: "onBlur",
      })
    );

    act(() => {
      result.current.setFieldTouched("fullName", true);
    });

    expect(result.current.touched.fullName).toBe(true);
    expect(result.current.errors.fullName).toBe(
      "Full name must be at least 3 characters"
    );
    // email hasn't been blurred yet
    expect(result.current.errors.email).toBeUndefined();
  });

  it("prevents submit on invalid values, marks all touched, and auto-focuses first invalid field", async () => {
    const onSubmit = vi.fn();
    const mockFocus = vi.fn();
    const mockScrollIntoView = vi.fn();

    // Create a dummy DOM input element for first invalid field
    const dummyInput = document.createElement("input");
    dummyInput.setAttribute("name", "fullName");
    dummyInput.focus = mockFocus;
    dummyInput.scrollIntoView = mockScrollIntoView;
    document.body.appendChild(dummyInput);

    const { result } = renderHook(() =>
      useFormValidation({
        schema: testSchema,
        initialValues: { fullName: "", email: "invalid", age: 10 },
        onSubmit,
      })
    );

    await act(async () => {
      await result.current.handleSubmit()();
    });

    expect(onSubmit).not.toHaveBeenCalled();
    expect(result.current.touched.fullName).toBe(true);
    expect(result.current.touched.email).toBe(true);
    expect(result.current.errors.fullName).toBe(
      "Full name must be at least 3 characters"
    );

    expect(mockFocus).toHaveBeenCalled();
    expect(mockScrollIntoView).toHaveBeenCalled();

    document.body.removeChild(dummyInput);
  });

  it("executes submit callback when all fields are valid", async () => {
    const onSubmit = vi.fn();

    const { result } = renderHook(() =>
      useFormValidation({
        schema: testSchema,
        initialValues: {
          fullName: "Sita Sharma",
          email: "sita@gorkhakart.com",
          age: 25,
        },
        onSubmit,
      })
    );

    await act(async () => {
      await result.current.handleSubmit()();
    });

    expect(onSubmit).toHaveBeenCalledWith({
      fullName: "Sita Sharma",
      email: "sita@gorkhakart.com",
      age: 25,
    });
    expect(result.current.errors).toEqual({});
  });

  it("generates correct field props via getFieldProps", () => {
    const { result } = renderHook(() =>
      useFormValidation({
        schema: testSchema,
        initialValues: { fullName: "Aashish", email: "", age: 22 },
      })
    );

    const props = result.current.getFieldProps("fullName");
    expect(props.name).toBe("fullName");
    expect(props.value).toBe("Aashish");
    expect(props["aria-invalid"]).toBe(false);

    // Trigger simulated change
    act(() => {
      props.onChange({
        target: { name: "fullName", value: "Aashish Shrestha", type: "text" },
      } as React.ChangeEvent<HTMLInputElement>);
    });

    expect(result.current.values.fullName).toBe("Aashish Shrestha");
  });

  it("escapes complex field names with CSS.escape without throwing DOMException", () => {
    const inputWithBrackets = document.createElement("input");
    inputWithBrackets.setAttribute("name", "items[0].name");
    const mockFocus = vi.fn();
    inputWithBrackets.focus = mockFocus;
    document.body.appendChild(inputWithBrackets);

    expect(() => {
      focusFirstInvalidField("items[0].name");
    }).not.toThrow();

    expect(mockFocus).toHaveBeenCalled();
    document.body.removeChild(inputWithBrackets);
  });

  it("handles pathological field names with quotes gracefully", () => {
    expect(() => {
      focusFirstInvalidField('pathological"field\'test');
    }).not.toThrow();
  });
});
