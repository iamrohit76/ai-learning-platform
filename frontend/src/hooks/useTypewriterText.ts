import { useEffect, useState } from "react";

export function useTypewriterText(prompts: readonly string[]): string {
  const promptSignature = prompts.join("\u0000");
  const [placeholder, setPlaceholder] = useState(prompts[0] || "");

  useEffect(() => {
    const items = promptSignature.split("\u0000").filter(Boolean);
    if (items.length === 0) return;

    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      const timeoutId = window.setTimeout(() => setPlaceholder(items[0]), 0);
      return () => window.clearTimeout(timeoutId);
    }

    let promptIndex = 0;
    let characterIndex = 0;
    let deleting = false;
    let timeoutId = 0;

    const tick = () => {
      const prompt = items[promptIndex];
      characterIndex += deleting ? -1 : 1;
      setPlaceholder(prompt.slice(0, characterIndex));

      if (!deleting && characterIndex === prompt.length) {
        deleting = true;
        timeoutId = window.setTimeout(tick, 1300);
        return;
      }

      if (deleting && characterIndex === 0) {
        deleting = false;
        promptIndex = (promptIndex + 1) % items.length;
        timeoutId = window.setTimeout(tick, 320);
        return;
      }

      timeoutId = window.setTimeout(tick, deleting ? 28 : 55);
    };

    timeoutId = window.setTimeout(() => {
      setPlaceholder("");
      timeoutId = window.setTimeout(tick, 180);
    }, 0);
    return () => window.clearTimeout(timeoutId);
  }, [promptSignature]);

  return placeholder;
}
