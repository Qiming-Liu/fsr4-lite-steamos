// SPDX-License-Identifier: BSD-3-Clause
// React's jsx() with the texts it draws in Steam's language (tsconfig.json's jsxImportSource). In English it is
// React's own.
import {
  ButtonItem, ConfirmModal, DropdownItem, Field, Focusable, PanelSection, SliderField, ToggleField,
} from "@decky/ui";
import * as React from "react/jsx-runtime";
import { translate, translated } from "./translate";

export type { JSX } from "react/jsx-runtime";
export const Fragment = React.Fragment;

type Jsx = typeof React.jsx;
type Props = Record<string, unknown>;

const PROPS = ["label", "title", "description", "strTitle", "strDescription", "strOKButtonText", "strCancelButtonText",
  "onCancelActionDescription"];
/** What Steam draws. The plugin's own components get their props in English: some compare them. */
const STEAM = new Set<unknown>([ButtonItem, ConfirmModal, DropdownItem, Field, Focusable, PanelSection, SliderField,
  ToggleField]);

const isText = (value: unknown): value is string => typeof value === "string";

/** `{count} games` reaches jsx() in pieces: put together first, so it is translated as one text. */
const children = (value: unknown): unknown => {
  if (isText(value)) return translate(value);
  if (!Array.isArray(value) || !value.some(isText)) return value;
  if (value.some(item => typeof item === "object" && item !== null))
    return value.map(item => (isText(item) ? translate(item) : item));
  return translate(value.filter(item => isText(item) || typeof item === "number").join(""));
};

const localized = (type: unknown, props: Props): Props => {
  if (type === "style") return props;
  const out: Props = { ...props };
  if ("children" in out) out.children = children(out.children);
  if (!STEAM.has(type)) return out;
  for (const name of PROPS) if (isText(out[name])) out[name] = translate(out[name] as string);
  if (Array.isArray(out.rgOptions)) out.rgOptions = out.rgOptions.map((option: Props) => ({ ...option,
    label: isText(option.label) ? translate(option.label) : option.label }));
  return out;
};

const wrap = (make: Jsx): Jsx => ((type, props, key) => {
  const shown = localized(type, props as Props);
  // Pieces put together are one child, which only jsx() takes.
  return (Array.isArray(shown.children) ? make : React.jsx)(type, shown, key);
}) as Jsx;

export const jsx: Jsx = translated ? wrap(React.jsx) : React.jsx;
export const jsxs: Jsx = translated ? wrap(React.jsxs) : React.jsxs;
