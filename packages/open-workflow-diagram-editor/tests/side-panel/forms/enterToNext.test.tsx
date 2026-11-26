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

import { describe, it, expect } from "vitest";
import { createPortal } from "react-dom";
import { fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { handleEnterToNext } from "../../../src/side-panel/forms/enterToNext";
import { Input } from "../../../src/side-panel/forms/ui/input";

function Level() {
  return (
    <form onKeyDown={handleEnterToNext}>
      <Input aria-label="a" />
      <button type="button">b</button>
      <input role="combobox" aria-label="c" />
      <textarea aria-label="d" />
      <Input aria-label="e" disabled />
      <div hidden>
        <Input aria-label="f" />
      </div>
      <Input aria-label="g" />
      {createPortal(<Input aria-label="p" />, document.body)}
    </form>
  );
}

function renderLevel() {
  render(<Level />);
  const field = (name: string) => screen.getByLabelText(name);
  return { field, user: userEvent.setup() };
}

describe("handleEnterToNext", () => {
  it("moves from a text input to the next one, skipping every other control", async () => {
    const { field, user } = renderLevel();
    field("a").focus();
    await user.keyboard("{Enter}");
    expect(field("g")).toHaveFocus();
  });

  it("does nothing on the last text input", () => {
    const { field } = renderLevel();
    field("g").focus();
    expect(fireEvent.keyDown(field("g"), { key: "Enter" })).toBe(true);
    expect(field("g")).toHaveFocus();
  });

  it("claims the key only when it moves focus", () => {
    const { field } = renderLevel();
    field("a").focus();
    expect(fireEvent.keyDown(field("a"), { key: "Enter" })).toBe(false);
  });

  it.each(["shiftKey", "altKey", "ctrlKey", "metaKey"])("ignores Enter with %s", (modifier) => {
    const { field } = renderLevel();
    field("a").focus();
    expect(fireEvent.keyDown(field("a"), { key: "Enter", [modifier]: true })).toBe(true);
    expect(field("a")).toHaveFocus();
  });

  it.each([{ isComposing: true }, { keyCode: 229 }])(
    "ignores Enter during IME composition (%o)",
    (init) => {
      const { field } = renderLevel();
      field("a").focus();
      fireEvent.keyDown(field("a"), { key: "Enter", ...init });
      expect(field("a")).toHaveFocus();
    },
  );

  it("ignores an event already handled", () => {
    render(
      <form onKeyDown={handleEnterToNext}>
        <Input aria-label="a" onKeyDown={(e) => e.preventDefault()} />
        <Input aria-label="b" />
      </form>,
    );
    const a = screen.getByLabelText("a");
    a.focus();
    fireEvent.keyDown(a, { key: "Enter" });
    expect(a).toHaveFocus();
  });

  it("ignores a target outside the container", async () => {
    const { field, user } = renderLevel();
    field("p").focus();
    await user.keyboard("{Enter}");
    expect(field("p")).toHaveFocus();
  });

  it("ignores unmarked targets", async () => {
    const { field, user } = renderLevel();
    field("c").focus();
    await user.keyboard("{Enter}");
    expect(field("c")).toHaveFocus();
  });
});
