/*
 * Copyright 2021-Present The Open Workflow Specification Authors
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 * http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */

import type * as React from "react";

/** Marks a single-line text input that Enter moves on from. Set by the form's `Input`. */
export const ENTER_NEXT_ATTR = "data-enter-next";

/** IME composition: Enter confirms the character being composed (Safari reports keyCode 229). */
export function isComposing(event: React.KeyboardEvent): boolean {
  return event.nativeEvent.isComposing || event.keyCode === 229;
}

/** The marked text inputs inside `container`, in screen order. */
export function markedInputs(container: ParentNode): HTMLInputElement[] {
  return Array.from(container.querySelectorAll<HTMLInputElement>(`input[${ENTER_NEXT_ATTR}]`));
}

function canTakeFocus(input: HTMLInputElement): boolean {
  return !input.disabled && !input.readOnly && input.closest("[hidden],[inert]") === null;
}

/**
 * Enter in a marked text input moves focus to the next marked input inside the container (the
 * drill level), in screen order. On the last one it does nothing. The editor is embedded, so the
 * key is claimed only when focus moves; otherwise it reaches the host untouched.
 */
export function handleEnterToNext(event: React.KeyboardEvent<HTMLElement>): void {
  if (event.key !== "Enter" || event.defaultPrevented || isComposing(event)) return;
  if (event.shiftKey || event.altKey || event.ctrlKey || event.metaKey) return;

  const container = event.currentTarget;
  const target = event.target;
  // React bubbles events out of portals, so the target may not be inside the container.
  if (!(target instanceof HTMLInputElement) || !target.hasAttribute(ENTER_NEXT_ATTR)) return;
  if (!container.contains(target)) return;

  const inputs = markedInputs(container).filter((input) => input === target || canTakeFocus(input));
  const next = inputs[inputs.indexOf(target) + 1];
  if (next === undefined) return;

  event.preventDefault();
  event.stopPropagation();
  next.focus();
}
