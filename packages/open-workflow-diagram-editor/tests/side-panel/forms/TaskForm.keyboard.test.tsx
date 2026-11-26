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
 * Enter moves to the next text input on the drill level (#297): never onto another kind of
 * control, never into another level, and nothing on the last one.
 */

import { describe, it, expect } from "vitest";
import { screen } from "@testing-library/react";
import { COMMON_FIELDS_WORKFLOW, EMIT_CUSTOM_FIELDS_WORKFLOW } from "../../fixtures/workflows";
import { parseFixture } from "../../test-utils";
import { panel, renderTaskPanel } from "../../test-utils/panel-helpers";
import { markedInputs as markedInputsIn } from "../../../src/side-panel/forms/enterToNext";

const model = parseFixture(COMMON_FIELDS_WORKFLOW);
const PREPARE = "/do/prepare";
const markedInputs = () => markedInputsIn(document.body);

describe("Enter in the task form", () => {
  it("moves from a map key to its value", async () => {
    const { user } = await renderTaskPanel(model, PREPARE);
    screen.getByDisplayValue("greeting").focus();
    await user.keyboard("{Enter}");
    expect(screen.getByDisplayValue("hello")).toHaveFocus();
  });

  it("stays put on the level's last text input and opens nothing", async () => {
    const { user } = await renderTaskPanel(model, PREPARE);
    const last = screen.getByDisplayValue("hello");
    last.focus();
    await user.keyboard("{Enter}");
    expect(last).toHaveFocus();
    expect(screen.queryByRole("button", { name: "Top level of prepare" })).toBeNull();
  });

  it("stays inside a drilled level", async () => {
    const { user } = await renderTaskPanel(model, PREPARE);
    await panel.drillInto(user, "Common fields");
    const last = markedInputs().at(-1)!;
    last.focus();
    await user.keyboard("{Enter}");
    expect(last).toHaveFocus();
    expect(screen.getByRole("button", { name: "Top level of prepare" })).toBeInTheDocument();
  });

  it("has nothing to move between in read-only", async () => {
    await renderTaskPanel(model, PREPARE, { isReadOnly: true });
    expect(markedInputs()).toHaveLength(0);
  });

  it("moves a Custom fields key naming a fixed field, as leaving the row does", async () => {
    const emit = parseFixture(EMIT_CUSTOM_FIELDS_WORKFLOW);
    const { user, form } = await renderTaskPanel(emit, "/do/notifyShipped");
    await panel.drillInto(user, "Custom fields");
    await panel.editFirstEntry(user, "type", "com.acme.order.moved");

    await user.keyboard("{Enter}");

    expect(form().getValues("emit.event.with.type")).toBe("com.acme.order.moved");
    expect(document.activeElement?.isConnected).toBe(true);
    expect(document.activeElement).toBe(screen.getByDisplayValue("traceparent"));
  });
});
