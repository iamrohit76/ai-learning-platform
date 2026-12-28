import { jsPDF } from "jspdf";
import type { AIConversation } from "./ai";

export function createChatPdf(chat: AIConversation, course = "") {
  const pdf = new jsPDF({ unit: "pt", format: "a4", compress: true });
  pdf.setProperties({ title: chat.title, author: "LearnSphere" });
  const { width, height } = pdf.internal.pageSize;
  const margin = 36;
  const bottom = height - 58;
  const span = width - margin * 2;
  let y = 0;

  function page() {
    if (y) pdf.addPage();
    pdf.setFillColor("#292565").rect(0, 0, width, 54, "F");
    pdf.setFillColor("#2DD4BF").rect(0, 54, width, 3, "F");
    pdf.setFont("helvetica", "bold").setFontSize(16).setTextColor("#FFFFFF");
    pdf.text("LearnSphere", margin, 33);
    pdf.setFontSize(10).setTextColor("#CCFBF1");
    pdf.text("AI LEARNING ASSISTANT", width - margin, 32, { align: "right" });
    y = 78;
  }

  // Use browser fonts for scripts and symbols outside the standard PDF font.
  function lines(text: string, size: number, max: number, bold = false) {
    pdf.setFont("helvetica", bold ? "bold" : "normal").setFontSize(size);
    return text.replace(/\t/g, "    ").split(/\r\n?|\n/).flatMap(line => {
      if (/^[\x20-\x7e]*$/.test(line)) {
        return (pdf.splitTextToSize(line, max - 6) as string[]).map(part =>
          (x: number, baseline: number, color: string) => {
            pdf.setFont("helvetica", bold ? "bold" : "normal").setFontSize(size);
            pdf.setTextColor(color).text(part, x, baseline);
          });
      }
      const canvas = document.createElement("canvas");
      canvas.width = Math.ceil(max * 3);
      canvas.height = size * 5;
      const ctx = canvas.getContext("2d")!;
      ctx.font = `${bold ? "bold " : ""}${size * 3}px Arial, sans-serif`;
      const parts = [""];
      for (const { segment } of new Intl.Segmenter().segment(line)) {
        const last = parts.length - 1;
        if (ctx.measureText(parts[last] + segment).width > canvas.width) parts.push(segment);
        else parts[last] += segment;
      }
      return parts.map(part => (x: number, baseline: number, color: string) => {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        ctx.fillStyle = color;
        ctx.fillText(part, 0, size * 3.5);
        pdf.addImage(canvas.toDataURL("image/png"), "PNG", x, baseline - size * 3.5 / 3, max, canvas.height / 3);
      });
    });
  }

  page();
  for (const [text, size] of [[chat.title, 20], [course, 12]] as const) {
    if (!text) continue;
    for (const draw of lines(text, size, span, true)) {
      if (y + size + 8 > bottom) page();
      draw(margin, y + size, size === 20 ? "#1E1B4B" : "#5145CD");
      y += size + 8;
    }
  }
  y += 12;
  for (const message of chat.messages) {
    const user = message.role === "user";
    const accent = user ? "#5145CD" : "#08786D";
    const x = margin + (user ? 28 : 0);
    const card = span - 28;
    const rows = lines(message.content, 11, card - 36);
    const source = !user && typeof message.material === "object" && message.material?.title;
    const bodyCount = rows.length;
    if (source) rows.push(...lines("Source: " + source, 10, card - 36, true));
    const time = new Date(message.createdAt).toLocaleString("en-US", { dateStyle: "medium", timeStyle: "short" });
    for (let i = 0; i < rows.length;) {
      if (bottom - y < 44 + 18 * Math.min(3, rows.length - i)) page();
      const count = Math.min(rows.length - i, Math.floor((bottom - y - 44) / 18));
      const h = 44 + count * 18;
      pdf.setFillColor(user ? "#EEF2FF" : "#EFFBF8").roundedRect(x, y, card, h, 9, 9, "F");
      pdf.setFillColor(accent).roundedRect(x, y + 12, 4, h - 24, 2, 2, "F");
      pdf.setFont("helvetica", "bold").setFontSize(11).setTextColor(accent);
      pdf.text((user ? "You" : "LearnSphere AI") + (i ? "  (continued)" : ""), x + 18, y + 21);
      pdf.setFont("helvetica", "normal").setFontSize(9).setTextColor("#475569");
      pdf.text(time, x + card - 18, y + 21, { align: "right" });
      for (let j = 0; j < count; j++) {
        rows[i + j](x + 18, y + 42 + j * 18, i + j >= bodyCount ? accent : "#192640");
      }
      i += count;
      y += h + 13;
    }
  }

  const total = pdf.getNumberOfPages();
  for (let n = 1; n <= total; n++) {
    pdf.setPage(n);
    pdf.setDrawColor("#CDD5E7").line(margin, height - 43, width - margin, height - 43);
    pdf.setFont("helvetica", "normal").setFontSize(9).setTextColor("#475569");
    pdf.text(`Conversation  /  ${chat.messages.length} messages`, margin, height - 25);
    pdf.text(`Page ${n} of ${total}`, width - margin, height - 25, { align: "right" });
  }
  return pdf;
}
