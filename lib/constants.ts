export type Lang = "english" | "marathi" | "hindi";
export const LANGS: { value: Lang; label: string }[] = [
  { value: "english", label: "English" }, { value: "marathi", label: "Marathi" }, { value: "hindi", label: "Hindi" },
];
/** Examination season presets; anything else is stored as a custom name. */
export const SEASONS = ["Summer", "Winter", "First Term", "Second Term", "Annual"];
export const EXAM_NAMES = ["Unit Test 1", "Unit Test 2", "Class Test", "First Semester Examination", "Second Semester Examination", "Mid-Term Examination", "Preliminary Examination", "Annual Examination"];
export const BOARDS = ["Maharashtra State Board", "CBSE", "ICSE", "Other"];
export const DIFFICULTIES = ["Easy", "Moderate", "Challenging"] as const;
export type Difficulty = (typeof DIFFICULTIES)[number];
export const BLOOMS = ["Remember", "Understand", "Apply", "Analyse", "Evaluate", "Create"] as const;
export type Bloom = (typeof BLOOMS)[number];

export interface QType {
  value: string; label: string; suggested: string; defaultMarks: number;
  objective: boolean; options: boolean; // options => MCQ-like
  minutesPerMark: number; // answering-time heuristic
  heading: Record<Lang, string>; guidance: string;
}
const H = (e: string, m: string, h: string) => ({ english: e, marathi: m, hindi: h });
export const QTYPES: QType[] = [
  { value: "MCQ", label: "MCQ", suggested: "1", defaultMarks: 1, objective: true, options: true, minutesPerMark: 1, heading: H("Choose the correct alternative.", "योग्य पर्याय निवडा.", "सही विकल्प चुनिए।"), guidance: "4 options in `options`; `answer` is the exact text of the single correct option." },
  { value: "FILL", label: "Fill in the blanks", suggested: "1", defaultMarks: 1, objective: true, options: false, minutesPerMark: 1, heading: H("Fill in the blanks.", "रिकाम्या जागा भरा.", "रिक्त स्थान भरिए।"), guidance: "Question contains a blank written as ______ ; `answer` is the missing word/phrase." },
  { value: "TF", label: "True or false", suggested: "1", defaultMarks: 1, objective: true, options: false, minutesPerMark: 0.8, heading: H("State whether the following statements are true or false.", "खालील विधाने बरोबर की चूक ते लिहा.", "निम्नलिखित कथन सही हैं या गलत, लिखिए।"), guidance: "A single statement; `answer` is exactly \"True\" or \"False\" (in the paper language if not English)." },
  { value: "MATCH", label: "Match the following", suggested: "1", defaultMarks: 1, objective: true, options: false, minutesPerMark: 1.5, heading: H("Match the following.", "जोड्या जुळवा.", "सुमेलित कीजिए।"), guidance: "Provide `pairs` (3-5 items of {left,right}); the correct match is left[i] ↔ right[i]. `question` is a short instruction line." },
  { value: "ONE_WORD", label: "One-word answer", suggested: "1", defaultMarks: 1, objective: true, options: false, minutesPerMark: 1, heading: H("Answer in one word.", "एका शब्दात उत्तरे लिहा.", "एक शब्द में उत्तर लिखिए।"), guidance: "Answer is a single word/term." },
  { value: "ONE_LINE", label: "One-line answer", suggested: "1–2", defaultMarks: 1, objective: false, options: false, minutesPerMark: 1.5, heading: H("Answer in one line.", "एका वाक्यात उत्तरे लिहा.", "एक पंक्ति में उत्तर लिखिए।"), guidance: "Answer is one sentence." },
  { value: "SHORT", label: "Short answer", suggested: "2–3", defaultMarks: 2, objective: false, options: false, minutesPerMark: 2.2, heading: H("Answer the following in brief.", "थोडक्यात उत्तरे लिहा.", "संक्षेप में उत्तर लिखिए।"), guidance: "Answerable in 3-4 lines." },
  { value: "DESCRIPTIVE", label: "Descriptive answer", suggested: "4–6", defaultMarks: 5, objective: false, options: false, minutesPerMark: 2.6, heading: H("Answer the following in detail.", "सविस्तर उत्तरे लिहा.", "विस्तार से उत्तर लिखिए।"), guidance: "Requires a detailed, structured answer." },
  { value: "REASONS", label: "Give scientific reasons", suggested: "2–3", defaultMarks: 2, objective: false, options: false, minutesPerMark: 2.2, heading: H("Give scientific reasons.", "वैज्ञानिक कारणे लिहा.", "वैज्ञानिक कारण लिखिए।"), guidance: "Question is a statement whose reason must be explained." },
  { value: "NUMERICAL", label: "Numerical", suggested: "2–5", defaultMarks: 3, objective: false, options: false, minutesPerMark: 3, heading: H("Solve the following numerical problems.", "खालील गणिते सोडवा.", "निम्नलिखित गणनात्मक प्रश्न हल कीजिए।"), guidance: "Give all data with units. Marking steps: formula, substitution, calculation, final answer with units." },
  { value: "DIAGRAM", label: "Diagram-based", suggested: "2–5", defaultMarks: 3, objective: false, options: false, minutesPerMark: 3, heading: H("Draw a neat labelled diagram.", "आकृती काढा.", "चित्र बनाइए।"), guidance: "Ask the student to draw/label/explain a diagram. Do not embed images." },
  { value: "CASE_STUDY", label: "Case study", suggested: "3–6", defaultMarks: 4, objective: false, options: false, minutesPerMark: 2.8, heading: H("Read the passage and answer the questions.", "परिच्छेद वाचून प्रश्नांची उत्तरे लिहा.", "गद्यांश पढ़कर प्रश्नों के उत्तर लिखिए।"), guidance: "Include a short passage followed by the question(s) in `question`." },
  { value: "ASSERTION_REASON", label: "Assertion and reason", suggested: "1–2", defaultMarks: 1, objective: true, options: true, minutesPerMark: 1.5, heading: H("Assertion and Reason.", "विधान व कारण.", "अभिकथन और कारण।"), guidance: "`question` has 'Assertion (A): ...' and 'Reason (R): ...'. Provide the 4 standard options in `options`; `answer` is the exact correct option text." },
  { value: "APPLICATION", label: "Application-based", suggested: "Configurable", defaultMarks: 3, objective: false, options: false, minutesPerMark: 2.6, heading: H("Answer the following application-based questions.", "उपयोजित प्रश्नांची उत्तरे लिहा.", "अनुप्रयोग आधारित प्रश्नों के उत्तर लिखिए।"), guidance: "Real-life application of a concept." },
  { value: "CUSTOM", label: "Custom", suggested: "Configurable", defaultMarks: 2, objective: false, options: false, minutesPerMark: 2.2, heading: H("Answer the following.", "खालील प्रश्नांची उत्तरे लिहा.", "निम्नलिखित प्रश्नों के उत्तर लिखिए।"), guidance: "Follow the row label." },
];
export const qtype = (v: string) => QTYPES.find(t => t.value === v) ?? QTYPES[QTYPES.length - 1];

export const UI: Record<Lang, Record<string, string>> = {
  english: { time: "Time", max: "Maximum marks", pass: "Passing marks", date: "Date", roll: "Roll No.", instr: "General instructions", std: "Standard", set: "Set", or: "OR", page: "Page", anyN: "Attempt any {n} of the following ({m}).", key: "ANSWER KEY", scheme: "MARKING SCHEME", total: "Total", colA: "Column A", colB: "Column B", answerSpace: "Answer:" },
  marathi: { time: "वेळ", max: "कमाल गुण", pass: "उत्तीर्ण गुण", date: "दिनांक", roll: "परीक्षा क्रमांक", instr: "सर्वसाधारण सूचना", std: "इयत्ता", set: "संच", or: "किंवा", page: "पृष्ठ", anyN: "खालीलपैकी कोणतेही {n} सोडवा ({m} पैकी).", key: "उत्तरसूची", scheme: "गुणदान योजना", total: "एकूण", colA: "स्तंभ अ", colB: "स्तंभ ब", answerSpace: "उत्तर:" },
  hindi: { time: "समय", max: "पूर्णांक", pass: "उत्तीर्ण अंक", date: "दिनांक", roll: "अनुक्रमांक", instr: "सामान्य निर्देश", std: "कक्षा", set: "सेट", or: "अथवा", page: "पृष्ठ", anyN: "निम्नलिखित में से किन्हीं {n} को हल कीजिए ({m} में से).", key: "उत्तर कुंजी", scheme: "अंक योजना", total: "कुल", colA: "स्तंभ क", colB: "स्तंभ ख", answerSpace: "उत्तर:" },
};
export const DEFAULT_INSTRUCTIONS: Record<Lang, string[]> = {
  english: ["All questions are compulsory unless an internal choice is provided.", "Figures to the right indicate marks.", "Draw labelled diagrams wherever necessary."],
  marathi: ["अंतर्गत पर्याय दिल्याशिवाय सर्व प्रश्न सोडवणे आवश्यक आहे.", "उजवीकडील अंक पूर्ण गुण दर्शवतात.", "आवश्यक तेथे नामनिर्देशित आकृत्या काढा."],
  hindi: ["आंतरिक विकल्प दिए जाने के अतिरिक्त सभी प्रश्न अनिवार्य हैं।", "दाईं ओर के अंक पूर्णांक दर्शाते हैं।", "जहाँ आवश्यक हो नामांकित चित्र बनाइए।"],
};
export const DEFAULT_SHARES: Record<Difficulty, number> = { Easy: 30, Moderate: 50, Challenging: 20 };

export const DEFAULT_BLOOM: Record<Bloom, number> = { Remember: 25, Understand: 25, Apply: 20, Analyse: 15, Evaluate: 10, Create: 5 };
