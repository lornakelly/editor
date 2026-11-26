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

import { useEditSession } from "./EditSession";
import { isComposing, markedInputs } from "./forms/enterToNext";

/** `aria-keyshortcuts` for Apply. Both modifiers work on every platform. */
export const APPLY_KEYSHORTCUTS = "Control+Enter Meta+Enter";

/** ⌘ or Ctrl + Enter, with no other modifier, not mid-composition, not already handled. */
export function isApplyShortcut(event: React.KeyboardEvent): boolean {
  return (
    event.key === "Enter" &&
    (event.metaKey || event.ctrlKey) &&
    !event.shiftKey &&
    !event.altKey &&
    !event.defaultPrevented &&
    !isComposing(event)
  );
}

/**
 * Where focus goes once Apply has reset the draft. Apply can unmount the focused input (map and
 * list rows rebuild from the new defaults, an empty added field turns back into a chip), so keep
 * it if it survived, else the text input at the same place on its level, else Apply. Never the
 * page body: the next Tab would start from the top of the host page.
 */
function focusAfterApply(target: HTMLElement | null, region: HTMLElement): () => void {
  const level = target?.closest("form") ?? null;
  const index =
    level !== null && target instanceof HTMLInputElement ? markedInputs(level).indexOf(target) : -1;
  return () => {
    if (target?.isConnected) return target.focus();
    const inputs = level?.isConnected && index >= 0 ? markedInputs(level) : [];
    const fallback = region.querySelector<HTMLElement>("[aria-keyshortcuts]");
    (inputs[Math.min(index, inputs.length - 1)] ?? fallback)?.focus();
  };
}

/**
 * Runs the footer's Apply on ⌘/Ctrl+Enter from anywhere inside it (the panel's content and
 * footer). The editor is embedded, so the key is claimed only when Apply runs; otherwise it
 * reaches the host. `display: contents`, so it leaves the panel's layout alone.
 */
export function ApplyShortcutRegion({ children }: { children: React.ReactNode }) {
  const { canApply, runApply } = useEditSession();
  const handleKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    // No Apply here (workflow info, read-only, discard dialog open): leave focus alone.
    if (!isApplyShortcut(event) || !canApply()) return;
    const target = event.target instanceof HTMLElement ? event.target : null;
    const restoreFocus = focusAfterApply(target, event.currentTarget);
    // Settle the focused field the way clicking Apply does (a click blurs it first): a held
    // Custom fields row moves to its field on blur, and Apply must see it there.
    target?.blur();
    if (!runApply()) {
      target?.focus();
      return;
    }
    event.preventDefault();
    event.stopPropagation();
    // After the reset has rendered and the rows have rebuilt.
    setTimeout(restoreFocus, 0);
  };
  return (
    // oxlint-disable-next-line jsx-a11y/no-static-element-interactions -- a keyboard shortcut scope around real controls, not a control itself
    <div className="dec-apply-shortcut-region" onKeyDown={handleKeyDown}>
      {children}
    </div>
  );
}
