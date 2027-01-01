"use client";

import { useEffect, useRef } from "react";

/**
 * What a prop is now, for code that runs later. A page often writes a
 * function prop in place, so it is a new one each time the page draws: with
 * this, that starts nothing over.
 */
export function useLatest<Value>(value: Value) {
  const ref = useRef(value);
  useEffect(() => {
    ref.current = value;
  });
  return ref;
}
