import fs from "fs"; import { buildPaper } from "../lib/paper"; import { renderPdf } from "../services/export/pdf"; import { renderDocx } from "../services/export/docx";
const rows = [{ id: "a", type: "MCQ", count: 2, attempt: 2, marksEach: 1 }, { id: "b", type: "MATCH", count: 1, attempt: 1, marksEach: 1 }, { id: "c", type: "NUMERICAL", count: 2, attempt: 1, marksEach: 3, orAlternatives: true }, { id: "d", type: "SHORT", count: 3, attempt: 2, marksEach: 2 }];
const mk = (o: any) => ({ exam: "e1", options: [], pairs: [], altAnswers: [], explanation: "", marking: [], difficulty: "Easy", bloom: "Remember", chapter: "Gravitation", topic: "", locked: false, edited: false, ...o });
const qs = [
  mk({ _id: "1", rowId: "a", order: 0, type: "MCQ", text: "The SI unit of gravitational force is:", options: ["Joule", "Newton", "Watt", "Pascal"], answer: "Newton", marks: 1 }),
  mk({ _id: "2", rowId: "a", order: 1, type: "MCQ", text: "g ≈ 9.8 m/s² near Earth's surface. Water is H₂O; reaction: 2H₂ + O₂ → 2H₂O. Which is correct?", options: ["Δx = v×t", "F = G m₁m₂/r²", "E = mc²", "None of these long options to force vertical layout"], answer: "F = G m₁m₂/r²", marks: 1 }),
  mk({ _id: "3", rowId: "b", order: 0, type: "MATCH", text: "Match the following.", pairs: [{ left: "Force", right: "Newton" }, { left: "Energy", right: "Joule" }, { left: "Power", right: "Watt" }], answer: "", marks: 1 }),
  mk({ _id: "4", rowId: "c", order: 0, type: "NUMERICAL", text: "गुरुत्वीय बल काढा जेव्हा m₁ = 5 kg, m₂ = 10 kg आणि r = 2 m.", answer: "8.34 × 10⁻⁹ N", marks: 3, marking: [{ step: "सूत्र", marks: 1 }, { step: "आकडेमोड", marks: 1 }, { step: "उत्तर एककासह", marks: 1 }], altAnswers: ["8.3e-9 N"] }),
  mk({ _id: "5", rowId: "c", order: 1, type: "NUMERICAL", text: "Calculate weight of a 60 kg person on Earth (g = 9.8 m/s²).", answer: "588 N", marks: 3, marking: [{ step: "Formula W = mg", marks: 1 }, { step: "Substitution", marks: 1 }, { step: "Answer with unit", marks: 1 }] }),
  ...[0, 1, 2].map(i => mk({ _id: "s" + i, rowId: "d", order: i, type: "SHORT", text: `Explain short concept number ${i + 1} of gravitation in brief.`, answer: "Model answer", marks: 2, marking: [{ step: "Point 1", marks: 1 }, { step: "Point 2", marks: 1 }] })),
];
const exam: any = { _id: "e1", name: "First Unit Test", standard: "10", subject: "Science Part 1", academicYear: "2026–27", durationMin: 90, maxMarks: 40, date: "2026-12-15", rows, sets: ["A", "B"], instructions: [], paperLanguage: "marathi", keyLanguage: "english", layout: "standard", answerSpace: true };
(async () => {
  for (const [kind, set] of [["paper", "A"], ["key", "B"], ["scheme", "A"]] as const) {
    const d = buildPaper({ ...exam, paperLanguage: kind === "paper" ? "marathi" : "english" }, { name: "ABC हायस्कूल, नागपूर", address: "Nagpur, Maharashtra" } as any, qs as any, set, kind);
    fs.writeFileSync(`/tmp/${kind}.pdf`, await renderPdf(d, null)); fs.writeFileSync(`/tmp/${kind}.docx`, await renderDocx(d, null));
  }
  console.log("exports ok");
})();
