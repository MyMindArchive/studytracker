import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { SettingsView } from "../components/settings/SettingsView";
import { Field } from "../components/ui/Field";
import { cycleBlocks } from "../lib/cycle";
import { DEFAULT_SETTINGS } from "../types";

describe("the settings", () => {
  const html = renderToStaticMarkup(createElement(SettingsView));

  it("never press a button when the words beside it are clicked", () => {
    // a label presses the first button inside it: the word "Theme" once changed the theme
    const labels = [...html.matchAll(/<label.*?<\/label>/gs)].map((m) => m[0]);
    expect(labels.length).toBeGreaterThan(5);
    for (const l of labels) expect(l.match(/<button(?![^>]*role="switch")/g) ?? [], l.slice(0, 200)).toEqual([]);
    const field = (group: boolean) => renderToStaticMarkup(createElement(Field, { label: "Color", group, children: null }));
    expect(field(true)).toMatch(/^<div [^>]*role="group"[^>]*aria-label="Color"/);
    expect(field(false)).toMatch(/^<label/);
  });

  it("say which choice is taken, and not by colour alone", () => {
    for (const [tag] of html.matchAll(/<button[^>]*class="(?:seg-item|choice|skin-card)"[^>]*>/g)) expect(tag).toMatch(/aria-pressed="(true|false)"/);
    expect(html).toMatch(/>On<\/span><button role="switch" aria-checked="true"/);
  });

  it("leave out what a browser cannot do, and the words of the engine room", () => {
    expect(html).not.toContain("Keep the CSV files up to date");
    expect(html.replace(/<[^>]*>/g, " ")).not.toMatch(/IndexedDB|schema|SQLite|\bnodes\b(?!\.csv)/);
  });
});

describe("the blocks of a cycle", () => {
  const cycle = { ...DEFAULT_SETTINGS.cycle_defaults, workMinutes: 25, breakMinutes: 5, rounds: 4, longBreakEvery: 2, longBreakMinutes: 15 };
  it("run as the timer runs them, with no break after the last round", () => {
    expect(cycleBlocks(cycle).map((b) => b.minutes)).toEqual([25, 5, 25, 15, 25, 5, 25]);
    expect(cycleBlocks({ ...cycle, longBreakEvery: 4 }).some((b) => b.kind === "longbreak")).toBe(false);
    expect(cycleBlocks({ ...cycle, longBreakEvery: 0, rounds: 2 }).map((b) => b.kind)).toEqual(["work", "break", "work"]);
  });
});
