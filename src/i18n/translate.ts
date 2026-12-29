// SPDX-License-Identifier: BSD-3-Clause
// Shows the plugin in Steam's language. The code keeps its English texts, and they are what it compares and stores:
// they are looked up here only when they are drawn (jsx-runtime.ts) or shown in a notification (notify.ts).
import { patterns, texts } from "./zh-CN";

/** Steam's own language, as it lists it for its interface ("zh-cn"). */
const language = () => {
  try {
    const steam = (globalThis as { LocalizationManager?: { m_rgLocalesToUse?: string[] } }).LocalizationManager;
    return (steam?.m_rgLocalesToUse?.[0] ?? navigator.language).toLowerCase();
  } catch {
    return "";
  }
};
const chinese = ["zh-cn", "zh-hans", "zh-sg", "zh"].includes(language());

/** Longest first: a message of several sentences goes before its parts. */
const sentences = Object.keys(texts).filter(text => text.length > 19 && /[.!?]$/.test(text))
  .sort((a, b) => b.length - a.length);

const upscalers = (list: string) => list.replace(/, not its own FSR$/, "（不要选游戏自带的 FSR）")
  .replace(/ on (DirectX \d+)/g, "（$1）").replace(/ or /g, " 或 ").replace(/, /g, "、");

const whole = (text: string): string | undefined => {
  if (Object.prototype.hasOwnProperty.call(texts, text)) return texts[text];
  for (const [pattern, chineseText] of patterns) {
    const match = pattern.exec(text);
    if (match) return chineseText.replace(/\{(\d)(p?)\}|\$(\d)/g, (_, part, list, asIs) =>
      asIs ? match[asIs] ?? "" : list ? upscalers(match[part]) : toChinese(match[part] ?? ""));
  }
  return undefined;
};

/** The text in Chinese; what has no translation (a game's name, a file name) stays as it is. */
export function toChinese(text: string): string {
  if (!/[A-Za-z]{2}/.test(text)) return text;
  const [, before, body, after] = /^(\s*)([\s\S]*?)(\s*)$/.exec(text)!;
  const known = whole(body);
  if (known !== undefined) return before + known + after;
  let rest = body, found = false;
  for (const sentence of sentences) if (rest.includes(sentence)) {
    rest = rest.split(sentence).join(texts[sentence]);
    found = true;
  }
  const parts = rest.split(/(?<=[.!?。！？])\s+(?=\S)/).map(part => {
    const shown = whole(part);
    if (shown !== undefined) found = true;
    return shown ?? part;
  });
  return found ? before + parts.join("") + after : text;
}

/** The text in Steam's language. */
export const translate = (text: string): string => (chinese ? toChinese(text) : text);
export const translated = chinese;
