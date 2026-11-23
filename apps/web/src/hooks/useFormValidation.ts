"use client";

import { useState, useCallback, useRef } from "react";
import { z } from "zod";

/**
 * Configuration options for the useFormValidation hook.
 */
export interface UseFormValidationOptions<TSchema extends z.ZodTypeAny> {
  /** Zod schema used to validate form data */
  schema: TSchema;
  /** Initial values for form fields */
  initialValues: z.infer<TSchema>;
  /** When validation should trigger for un-touched fields (default: "onBlur") */
  validateMode?: "onChange" | "onBlur" | "onSubmit";
  /** When validation should re-trigger for already-touched fields (default: "onChange") */
  revalidateMode?: "onChange" | "onBlur";
  /** Optional submit handler */
  onSubmit?: (values: z.infer<TSchema>) => Promise<void> | void;
}

/**
 * Standard props spreadable onto HTML form inputs (<input>, <textarea>, <select>).
 */
export interface FieldProps<TValue = unknown> {
  name: string;
  value: TValue;
  onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => void;
  onBlur: () => void;
  "aria-invalid": boolean;
  "aria-describedby"?: string;
}

/**
 * Return interface for useFormValidation.
 */
export interface UseFormValidationResult<TSchema extends z.ZodTypeAny> {
  /** Current values of all form fields */
  values: z.infer<TSchema>;
  /** Field-level validation error messages */
  errors: Partial<Record<keyof z.infer<TSchema>, string>>;
  /** Tracked touched state for each field */
  touched: Partial<Record<keyof z.infer<TSchema>, boolean>>;
  /** True if there are currently 0 validation errors */
  isValid: boolean;
  /** True if form values differ from initial values */
  isDirty: boolean;
  /** True while the submit handler is executing */
  isSubmitting: boolean;
  /** Set a specific field's value manually */
  setFieldValue: <K extends keyof z.infer<TSchema>>(field: K, value: z.infer<TSchema>[K]) => void;
  /** Set a specific field's touched flag */
  setFieldTouched: (field: keyof z.infer<TSchema>, isTouched?: boolean) => void;
  /** Set a specific field's error message manually */
  setFieldError: (field: keyof z.infer<TSchema>, message?: string) => void;
  /** Get binding props for an input element */
  getFieldProps: (field: keyof z.infer<TSchema>) => FieldProps;
  /** Form submission handler wrapping validation and first-error auto-focus */
  handleSubmit: (
    onValid?: (data: z.infer<TSchema>) => Promise<void> | void
  ) => (e?: React.FormEvent) => Promise<void>;
  /** Reset form values and validation state */
  resetForm: (newValues?: z.infer<TSchema>) => void;
  /** Manually trigger validation across all fields */
  validate: () => boolean;
}

/**
 * Finds and focuses the first invalid form element in the DOM.
 * Applies selector escaping with CSS.escape to support nested field names
 * (e.g., "items[0].name", "user.email", "billing:code") without throwing DOMException.
 */
export function focusFirstInvalidField(fieldName: string): void {
  if (typeof document === "undefined" || !fieldName) return;

  try {
    const escape = (val: string): string => {
      const cssObj =
        typeof CSS !== "undefined"
          ? CSS
          : typeof window !== "undefined" && (window as unknown as { CSS?: { escape?: (s: string) => string } }).CSS
          ? (window as unknown as { CSS: { escape: (s: string) => string } }).CSS
          : undefined;

      if (cssObj && typeof cssObj.escape === "function") {
        return cssObj.escape(val);
      }
      return val.replace(/["\\]/g, "\\$&");
    };

    const escaped = escape(fieldName);
    const selector = `[name="${escaped}"], [id="${escaped}"], [data-field="${escaped}"]`;
    const element = document.querySelector<HTMLElement>(selector);

    if (element) {
      if (typeof element.scrollIntoView === "function") {
        element.scrollIntoView({ behavior: "smooth", block: "center" });
      }
      if (typeof element.focus === "function") {
        element.focus({ preventScroll: true });
      }
    }
  } catch {
    // Graceful no-op if selector parsing fails under pathological environments
  }
}

/**
 * Hook providing schema-driven form validation using Zod, field-level error messages,
 * touch tracking, and automated DOM focus on the first invalid field upon submission.
 */
export function useFormValidation<TSchema extends z.ZodTypeAny>(
  options: UseFormValidationOptions<TSchema>
): UseFormValidationResult<TSchema> {
  const {
    schema,
    initialValues,
    validateMode = "onBlur",
    revalidateMode = "onChange",
    onSubmit,
  } = options;

  type FormData = z.infer<TSchema>;
  type FieldName = keyof FormData;

  const [values, setValues] = useState<FormData>(initialValues);
  const [errors, setErrors] = useState<Partial<Record<FieldName, string>>>({});
  const [touched, setTouched] = useState<Partial<Record<FieldName, boolean>>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);

  const initialValuesRef = useRef<FormData>(initialValues);
  const schemaRef = useRef(schema);
  schemaRef.current = schema;

  const onSubmitRef = useRef(onSubmit);
  onSubmitRef.current = onSubmit;

  // Validate entire object and return issues dictionary
  const validateObject = useCallback(
    (dataToValidate: FormData): { isValid: boolean; issues: Partial<Record<FieldName, string>>; firstKey?: string } => {
      const result = schemaRef.current.safeParse(dataToValidate);
      if (result.success) {
        return { isValid: true, issues: {} };
      }

      const issuesDict: Partial<Record<FieldName, string>> = {};
      let firstKey: string | undefined;

      for (const issue of result.error.issues) {
        const key = issue.path[0] as FieldName;
        if (key !== undefined) {
          if (!issuesDict[key]) {
            issuesDict[key] = issue.message;
          }
          if (!firstKey) {
            firstKey = String(key);
          }
        }
      }

      return { isValid: false, issues: issuesDict, firstKey };
    },
    []
  );

  const validate = useCallback((): boolean => {
    const { isValid, issues } = validateObject(values);
    setErrors(issues);
    return isValid;
  }, [validateObject, values]);

  const setFieldValue = useCallback(
    <K extends FieldName>(field: K, value: FormData[K]) => {
      setValues((prev) => {
        const next = { ...prev, [field]: value };
        const isFieldTouched = !!touched[field];

        const shouldValidate =
          validateMode === "onChange" ||
          (isFieldTouched && revalidateMode === "onChange");

        if (shouldValidate) {
          const { issues } = validateObject(next);
          setErrors((prevErrors) => {
            const nextErrors = { ...prevErrors };
            if (issues[field]) {
              nextErrors[field] = issues[field];
            } else {
              delete nextErrors[field];
            }
            return nextErrors;
          });
        }

        return next;
      });
    },
    [revalidateMode, touched, validateMode, validateObject]
  );

  const setFieldTouched = useCallback(
    (field: FieldName, isTouched = true) => {
      setTouched((prev) => ({ ...prev, [field]: isTouched }));

      if (isTouched && (validateMode === "onBlur" || revalidateMode === "onBlur")) {
        const { issues } = validateObject(values);
        setErrors((prevErrors) => {
          const nextErrors = { ...prevErrors };
          if (issues[field]) {
            nextErrors[field] = issues[field];
          } else {
            delete nextErrors[field];
          }
          return nextErrors;
        });
      }
    },
    [revalidateMode, validateMode, validateObject, values]
  );

  const setFieldError = useCallback((field: FieldName, message?: string) => {
    setErrors((prev) => {
      const next = { ...prev };
      if (message) {
        next[field] = message;
      } else {
        delete next[field];
      }
      return next;
    });
  }, []);

  const resetForm = useCallback((newValues?: FormData) => {
    const nextVals = newValues !== undefined ? newValues : initialValuesRef.current;
    setValues(nextVals);
    setErrors({});
    setTouched({});
    setIsSubmitting(false);
  }, []);

  const getFieldProps = useCallback(
    (field: FieldName): FieldProps => {
      const fieldStr = String(field);
      return {
        name: fieldStr,
        value: values[field] ?? "",
        onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
          let val: unknown = e.target.value;
          if (e.target.type === "checkbox") {
            val = (e.target as HTMLInputElement).checked;
          } else if (e.target.type === "number") {
            val = e.target.value === "" ? "" : Number(e.target.value);
          }
          setFieldValue(field, val as FormData[typeof field]);
        },
        onBlur: () => {
          setFieldTouched(field, true);
        },
        "aria-invalid": !!errors[field],
        "aria-describedby": errors[field] ? `${fieldStr}-error` : undefined,
      };
    },
    [errors, setFieldTouched, setFieldValue, values]
  );

  const handleSubmit = useCallback(
    (onValid?: (data: FormData) => Promise<void> | void) => {
      return async (e?: React.FormEvent) => {
        if (e && typeof e.preventDefault === "function") {
          e.preventDefault();
        }

        const { isValid, issues, firstKey } = validateObject(values);

        // Mark all fields as touched on submit
        const allTouched: Partial<Record<FieldName, boolean>> = {};
        for (const k of Object.keys(values as Record<string, unknown>)) {
          allTouched[k as FieldName] = true;
        }
        setTouched(allTouched);
        setErrors(issues);

        if (!isValid) {
          if (firstKey) {
            focusFirstInvalidField(firstKey);
          }
          return;
        }

        const targetFn = onValid || onSubmitRef.current;
        if (targetFn) {
          setIsSubmitting(true);
          try {
            await targetFn(values);
          } finally {
            setIsSubmitting(false);
          }
        }
      };
    },
    [validateObject, values]
  );

  const isDirty = JSON.stringify(values) !== JSON.stringify(initialValuesRef.current);
  const isValid = Object.keys(errors).length === 0;

  return {
    values,
    errors,
    touched,
    isValid,
    isDirty,
    isSubmitting,
    setFieldValue,
    setFieldTouched,
    setFieldError,
    getFieldProps,
    handleSubmit,
    resetForm,
    validate,
  };
}
