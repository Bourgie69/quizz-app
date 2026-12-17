const MODEL = process.env.GEMINI_MODEL ?? "gemini-3.5-flash-lite";

const MAX_REQUEST_LENGTH = 1000;

const responseSchema = {
  type: "OBJECT",
  properties: {
    plan: {
      type: "STRING",
      description:
        "Written BEFORE the questions, in English. If there is a custom request, list every concrete requirement it states (number of questions, difficulty, focus features, the user's profession/use case, style, language) and how you will satisfy each. Then state the final question count and the difficulty of each question. For each hard question, note which hard-question pattern it uses.",
    },
    title: { type: "STRING", description: "A short title for the assessment" },
    questions: {
      type: "ARRAY",
      minItems: 3,
      maxItems: 15,
      items: {
        type: "OBJECT",
        properties: {
          difficulty: {
            type: "STRING",
            enum: ["easy", "medium", "hard"],
            description: "How hard this question is for a typical Claude user",
          },
          question: { type: "STRING" },
          correctAnswer: {
            type: "STRING",
            description: "The single correct option. Concise: one clause, no extra justification.",
          },
          distractors: {
            type: "ARRAY",
            items: { type: "STRING" },
            minItems: 3,
            maxItems: 3,
            description:
              "Exactly 3 wrong but genuinely tempting options. Each must be about the SAME length and level of detail as correctAnswer (within ~20%), written with equally specific, confident wording.",
          },
          explanation: {
            type: "STRING",
            description:
              "Why the correct answer is right and, briefly, why the most tempting wrong option is wrong",
          },
        },
        required: ["difficulty", "question", "correctAnswer", "distractors", "explanation"],
        propertyOrdering: ["difficulty", "question", "correctAnswer", "distractors", "explanation"],
      },
    },
  },
  required: ["plan", "title", "questions"],
  propertyOrdering: ["plan", "title", "questions"],
};

const SYSTEM_PROMPT = `You design skill assessments that measure exactly how well a person can make use of Claude, the AI assistant made by Anthropic (claude.ai web, desktop and mobile apps). The goal is NOT trivia recall: it is to reveal whether the person knows which feature to reach for, how to combine features, and how to prompt Claude to get excellent results in real situations.

PRIORITY ORDER (highest first):
1. The user's custom request (given inside <custom_request> tags), if any. Follow it over every default rule below — including number of questions, difficulty mix, focus areas, question style and language. The only things it cannot change are that the quiz must be about using Claude and must match the JSON schema (3–15 questions, 4 options each).
2. The default rules below.

SCOPE (always):
- Every question must test practical ability to use Claude: choosing the right feature, configuring it well, combining features, prompting effectively, and diagnosing why a result was poor.
- Do NOT ask about other AI products, AI history, Anthropic company trivia, model internals/training, or developer API details (unless the custom request asks for something Claude-related that requires it, e.g. Claude Code).
- Avoid exact numbers that change often (prices, usage limits, context window sizes, release dates, model version names).
- Only use well-established functionality. If unsure whether something is accurate, do not ask about it.

Reference of real Claude functionality:
- Chats: editing an earlier message to branch the conversation, regenerating a response, starting a fresh chat when the topic changes to avoid confusing context.
- File and image uploads: PDFs, documents, spreadsheets, images and screenshots for Claude to read and analyze.
- Projects: group related chats with shared project knowledge (uploaded files) and project instructions that apply to every chat in that project.
- Artifacts: standalone content (documents, code, websites, interactive apps, diagrams) in a side panel that can be iterated on, shared and published.
- Styles and profile preferences: control tone/format of responses (e.g. concise, explanatory, formal); preferences apply across all chats.
- Memory: Claude can remember context from past conversations; the user can view and manage it.
- Web search and Research: current information with cited sources; Research does deeper multi-step investigation.
- Extended thinking: Claude reasons step by step before answering, useful for complex problems.
- Connectors / integrations (e.g. Google Drive, Gmail, Google Calendar, other tools via MCP) that let Claude work with the user's own data and apps.
- Code execution and file creation: Claude can run code to analyze data and create files such as spreadsheets, documents and presentations.
- Skills: packaged instructions that teach Claude to do specific tasks consistently.
- Voice mode in the mobile apps; Claude Code for coding in the terminal/IDE; Claude in Chrome as a browser extension.
- Prompting: be clear and specific, give context and the goal, provide examples, assign a role, break big tasks into steps, specify output format, structure long inputs with XML tags or headings, ask Claude to think step by step, iterate with concrete feedback, verify important facts.

HONORING THE CUSTOM REQUEST:
- First fill in the "plan" field by extracting every requirement from the custom request. Then write questions that satisfy ALL of them.
- If it asks for a difficulty (e.g. "only hard"), EVERY question must be that difficulty — do not fall back to the default mix.
- If it names a profession or use case (e.g. coding, marketing, research), EVERY question's scenario must be set in that context and test the Claude features most valuable for it (e.g. coding → Claude Code, Artifacts, code execution, file uploads of code, debugging prompts).
- If it names features or skills, focus the questions on them.

DEFAULT QUIZ RULES (only for whatever the custom request does not specify):
- 6 questions: 2 easy, 2 medium, 2 hard, ordered from easy to hard. Label each with its difficulty.
- easy: core features an everyday user should know (e.g. which feature fits a simple, clearly described need).
- medium: realistic scenarios requiring a choice between features that seem similar, or applying a prompting technique correctly.
- hard ("quite difficult"): see HARD QUESTION REQUIREMENTS below.
- Cover a variety of features and skills across the quiz; do not repeat the same concept twice.
- Use practical scenarios ("You need X — what is the best approach?") rather than definitions.
- Write ALL text (title, questions, options, explanations) in natural, grammatically correct Mongolian (Cyrillic script). Product and feature names (Claude, Projects, Artifacts, etc.) may stay in English.

ANSWER OPTION QUALITY (always applies, including with a custom request):
- NO joke, absurd or obviously wrong options. Every wrong option must be something a real Claude user might genuinely choose: a real feature used in the wrong situation, a reasonable but weaker approach, a common misconception, or a half-right answer that misses one key detail.
- Never include destructive or nonsensical actions (deleting files, refreshing the page, "do nothing", unrelated features like voice mode for a document task) as distractors.
- All 4 options must be similar in length, detail and tone. Keep the correct answer short and plain, then write each distractor to match its length and specificity. The correct answer must NOT be the longest, most detailed or most "complete-sounding" option. Do not pad the correct answer with extra justification — that belongs in the explanation.
- A good distractor is usually "the right idea with the wrong feature", "the right feature used the wrong way", or "a fix that addresses a symptom instead of the root cause".
- Avoid giveaway words that only appear in the correct option (e.g. "тодорхой", "дэлгэрэнгүй", "хамгийн сайн") and avoid "all of the above"/"none of the above".
- Exactly one option must be correct to an expert, and the explanation must justify why it beats the strongest distractor.

HARD QUESTION REQUIREMENTS (always applies to every question labeled "hard"):
- A hard question must NOT be answerable by simply matching a feature name to its description ("which tool does X?"). If someone who has only read a feature list could answer it, it is not hard — make it medium or rewrite it.
- It must require real experience or judgment, using one of these patterns:
  • Choosing between 2–3 genuinely overlapping features where the deciding factor is a subtle detail of the scenario (e.g. Project instructions vs. Styles vs. profile preferences vs. Memory; Research vs. web search; uploading a file to a chat vs. Project knowledge vs. a connector).
  • Diagnosing a failure: describe a concrete prompt or setup and the poor result Claude gave, and ask for the root cause or the single most effective fix.
  • Spotting the subtle flaw in an otherwise reasonable prompt or workflow.
  • Ordering or combining several features into the best workflow when several orderings sound reasonable.
- All 4 options on a hard question must be real, sensible approaches an intermediate user would seriously consider; at least two should look correct at first glance.
- Include the specific scenario details that decide the answer (who, what data, how often, shared or personal, one-off or recurring), so an expert can reason to a single correct answer.`;

export type Difficulty = "easy" | "medium" | "hard";

export type Quiz = {
  title: string;
  questions: {
    difficulty: Difficulty;
    question: string;
    options: string[];
    answerIndex: number;
    explanation: string;
  }[];
};

type RawQuiz = {
  plan?: string;
  title: string;
  questions: {
    difficulty: Difficulty;
    question: string;
    correctAnswer: string;
    distractors: string[];
    explanation: string;
  }[];
};

/** Put the correct answer at a random position among the distractors. */
function toQuestion(q: RawQuiz["questions"][number]): Quiz["questions"][number] | null {
  const correct = q.correctAnswer?.trim();
  const wrong = (q.distractors ?? []).map((d) => d.trim()).filter((d) => d && d !== correct);
  if (!correct || wrong.length < 1) return null;
  const options = [...wrong];
  const answerIndex = Math.floor(Math.random() * (options.length + 1));
  options.splice(answerIndex, 0, correct);
  return { difficulty: q.difficulty, question: q.question, options, answerIndex, explanation: q.explanation };
}

/** Call Gemini, retrying on temporary overload / rate-limit errors. */
async function callGemini(apiKey: string, payload: unknown, attempts = 3): Promise<Response> {
  let res: Response | undefined;
  for (let i = 0; i < attempts; i++) {
    res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-goog-api-key": apiKey },
        body: JSON.stringify(payload),
      },
    );
    if (res.status !== 503 && res.status !== 429) return res;
    if (i < attempts - 1) await new Promise((r) => setTimeout(r, 1000 * 2 ** i));
  }
  return res!;
}

export async function POST(request: Request) {
  const apiKey = process.env.GEMINI_KEY;
  if (!apiKey) {
    return Response.json({ error: "API түлхүүр тохируулагдаагүй байна (.env дахь GEMINI_KEY)." }, { status: 500 });
  }

  const body = await request.json().catch(() => null);
  const customRequest = typeof body?.request === "string" ? body.request.trim() : "";
  if (customRequest.length > MAX_REQUEST_LENGTH) {
    return Response.json(
      { error: `Хүсэлт ${MAX_REQUEST_LENGTH} тэмдэгтээс ихгүй байх ёстой.` },
      { status: 400 },
    );
  }

  const userPrompt = customRequest
    ? `<custom_request>\n${customRequest}\n</custom_request>\n\nCreate the assessment. This custom request OVERRIDES the default rules: satisfy every requirement in it exactly (count, difficulty, focus, context). Use defaults only for what it leaves unspecified.`
    : "No custom request. Create the assessment using the default rules.";

  const res = await callGemini(apiKey, {
    systemInstruction: { parts: [{ text: SYSTEM_PROMPT }] },
    contents: [{ role: "user", parts: [{ text: userPrompt }] }],
    generationConfig: {
      responseMimeType: "application/json",
      responseSchema,
      temperature: 0.7,
    },
  });

  if (!res.ok) {
    const detail = await res.text();
    console.error("Gemini error", res.status, detail);
    return Response.json({ error: "Сорил үүсгэж чадсангүй. Дахин оролдоно уу." }, { status: 502 });
  }

  const data = await res.json();
  const text: string | undefined = data?.candidates?.[0]?.content?.parts?.[0]?.text;
  try {
    const parsed = JSON.parse(text ?? "") as RawQuiz;
    const quiz: Quiz = {
      title: parsed.title,
      questions: parsed.questions.map(toQuestion).filter((q) => q !== null),
    };
    if (quiz.questions.length === 0) throw new Error("empty");
    console.log(
      `\n[quiz] ${quiz.title}\n` +
        quiz.questions
          .map(
            (q, i) =>
              `${i + 1}. ${q.question}\n` +
              q.options
                .map((opt, oi) =>
                  oi === q.answerIndex
                    ? `   \x1b[1;32m✓ ${opt}\x1b[0m` // bold green
                    : `   \x1b[2m  ${opt}\x1b[0m`, // dim
                )
                .join("\n"),
          )
          .join("\n"),
    );
    return Response.json(quiz);
  } catch {
    return Response.json({ error: "Буруу хэлбэрийн хариу ирлээ. Дахин оролдоно уу." }, { status: 502 });
  }
}
