"use client";

import React, { useEffect, useState } from "react";

const DEFAULT_CHARSET = "ABCDEFGHJKLMNPQRSTUVWXYZ0123456789";

export interface TextScrambleProps {
  text: string;
  prefix?: string;
  className?: string;
  durationMs?: number;
  stepMs?: number;
  characterSet?: string;
  triggerKey?: string | number;
  as?: "span" | "p" | "div" | "strong" | "code";
}

function generateScrambledFrame(
  target: string,
  progress: number,
  characterSet: string
): string {
  const lockedCount = Math.floor(progress * target.length);
  let out = "";
  for (let i = 0; i < target.length; i += 1) {
    const ch = target[i];
    if (i < lockedCount || !/[a-zA-Z0-9]/.test(ch)) {
      out += ch;
    } else {
      const idx = Math.floor(Math.random() * characterSet.length);
      out += characterSet[idx] || ch;
    }
  }
  return out;
}

/**
 * Animated random character-scramble reveal for generated Order Numbers & Tracking IDs.
 * Keeps `prefix + text` accessible and intact during animation and respects reduced motion.
 */
export function TextScramble({
  text,
  prefix = "",
  className,
  durationMs = 600,
  stepMs = 35,
  characterSet = DEFAULT_CHARSET,
  triggerKey,
  as: Tag = "span",
}: TextScrambleProps) {
  const [animState, setAnimState] = useState<{
    source: string;
    display: string;
    scrambling: boolean;
  }>({
    source: text,
    display: text,
    scrambling: false,
  });

  useEffect(() => {
    const prefersReducedMotion =
      typeof window !== "undefined" &&
      typeof window.matchMedia === "function" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    if (!text || prefersReducedMotion || durationMs <= 0) {
      return;
    }

    const totalSteps = Math.max(1, Math.round(durationMs / Math.max(16, stepMs)));
    let step = 0;
    let intervalId: ReturnType<typeof setInterval> | null = null;

    const startTimeout = setTimeout(() => {
      setAnimState({
        source: text,
        display: generateScrambledFrame(text, 0, characterSet),
        scrambling: true,
      });

      intervalId = setInterval(() => {
        step += 1;
        if (step >= totalSteps) {
          if (intervalId) clearInterval(intervalId);
          setAnimState({
            source: text,
            display: text,
            scrambling: false,
          });
          return;
        }
        setAnimState({
          source: text,
          display: generateScrambledFrame(text, step / totalSteps, characterSet),
          scrambling: true,
        });
      }, Math.max(16, stepMs));
    }, 0);

    return () => {
      clearTimeout(startTimeout);
      if (intervalId) clearInterval(intervalId);
    };
  }, [text, durationMs, stepMs, characterSet, triggerKey]);

  const isScrambling = animState.source === text && animState.scrambling;
  const shownText = animState.source === text ? animState.display : text;

  if (!isScrambling) {
    return (
      <Tag className={className} data-scrambling="false">
        {prefix}
        {shownText}
      </Tag>
    );
  }

  return (
    <Tag className={className} data-scrambling="true" aria-label={`${prefix}${text}`}>
      <span aria-hidden="true">
        {prefix}
        {shownText}
      </span>
      <span className="sr-only">
        {prefix}
        {text}
      </span>
    </Tag>
  );
}
