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

/*
 * ⌘/Ctrl+Enter runs Apply from anywhere in the panel (#297). The editor is embedded, so the key is
 * claimed only when Apply runs; otherwise the host gets it.
 */

import { describe, it, expect } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import type { Specification } from "@openworkflowspec/sdk";
import { COMMON_FIELDS_WORKFLOW, EMIT_CUSTOM_FIELDS_WORKFLOW } from "../fixtures/workflows";
import { parseFixture } from "../test-utils";
import { panel, renderTaskPanel } from "../test-utils/panel-helpers";

const model = parseFixture(COMMON_FIELDS_WORKFLOW);
const PREPARE = "/do/prepare";
const greetingOf = (task: Specification.Task) =>
  (task as Specification.SetTask).set as Record<string, unknown>;

async function renderWithEdit() {
  const p = await renderTaskPanel(model, PREPARE);
  const value = screen.getByDisplayValue("hello");
  await p.user.clear(value);
  await p.user.type(value, "hi");
  return { ...p, value };
}

describe("Apply shortcut", () => {
  it.each(["{Meta>}{Enter}{/Meta}", "{Control>}{Enter}{/Control}"])(
    "%s applies from a field",
    async (chord) => {
      const p = await renderWithEdit();
      await p.user.keyboard(chord);
      expect(p.commitWorkflow).toHaveBeenCalledTimes(1);
      expect(greetingOf(p.committedTask()).greeting).toBe("hi");
    },
  );

  it("does nothing and lets the key through with no changes", async () => {
    const p = await renderTaskPanel(model, PREPARE);
    const value = screen.getByDisplayValue("hello");
    expect(fireEvent.keyDown(value, { key: "Enter", metaKey: true })).toBe(true);
    expect(p.commitWorkflow).not.toHaveBeenCalled();
  });

  it("claims the key when it applies", async () => {
    const p = await renderWithEdit();
    expect(fireEvent.keyDown(p.value, { key: "Enter", metaKey: true })).toBe(false);
  });

  it("does nothing while the navigate-away dialog is open", async () => {
    const p = await renderWithEdit();
    act(() => {
      p.session().requestNavigation(() => {});
    });
    fireEvent.keyDown(p.value, { key: "Enter", metaKey: true });
    expect(p.commitWorkflow).not.toHaveBeenCalled();
  });

  it.each(["shiftKey", "altKey"])("ignores the chord with %s", async (modifier) => {
    const p = await renderWithEdit();
    fireEvent.keyDown(p.value, { key: "Enter", metaKey: true, [modifier]: true });
    expect(p.commitWorkflow).not.toHaveBeenCalled();
  });

  it("ignores the chord during IME composition", async () => {
    const p = await renderWithEdit();
    fireEvent.keyDown(p.value, { key: "Enter", metaKey: true, isComposing: true });
    expect(p.commitWorkflow).not.toHaveBeenCalled();
  });

  it("is advertised on Apply", async () => {
    await renderTaskPanel(model, PREPARE);
    expect(panel.apply()).toHaveAttribute("aria-keyshortcuts", "Control+Enter Meta+Enter");
  });

  it("moves a held fixed-key row before applying, as clicking Apply does", async () => {
    const p = await renderTaskPanel(parseFixture(EMIT_CUSTOM_FIELDS_WORKFLOW), "/do/notifyShipped");
    await panel.drillInto(p.user, "Custom fields");
    await panel.editFirstEntry(p.user, "type", "com.acme.order.moved");

    await p.user.keyboard("{Meta>}{Enter}{/Meta}");

    expect(p.commitWorkflow).toHaveBeenCalledTimes(1);
    const task = p.committedTask() as Specification.EmitTask;
    expect(task.emit?.event?.with?.type).toBe("com.acme.order.moved");
  });

  it("keeps focus in the panel after applying from a map value", async () => {
    const p = await renderWithEdit();
    await p.user.keyboard("{Meta>}{Enter}{/Meta}");
    expect(p.commitWorkflow).toHaveBeenCalledTimes(1);
    await waitFor(() => expect(document.activeElement).toBe(screen.getByDisplayValue("hi")));
  });
});
