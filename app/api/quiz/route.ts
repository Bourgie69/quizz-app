const MODEL = process.env.GEMINI_MODEL ?? "gemini-2.5-flash";

const responseSchema = {
  type: "OBJECT",
  properties: {
    title: { type: "STRING", description: "A short, catchy title for the quiz" },
    questions: {
      type: "ARRAY",
      minItems: 5,
      maxItems: 5,
      items: {
        type: "OBJECT",
        properties: {
          question: { type: "STRING" },
          options: {
            type: "ARRAY",
            items: { type: "STRING" },
            minItems: 4,
            maxItems: 4,
          },
          answerIndex: {
            type: "INTEGER",
            description: "Zero-based index of the correct option",
          },
          explanation: {
            type: "STRING",
            description: "One or two sentences explaining the correct answer",
          },
        },
        required: ["question", "options", "answerIndex", "explanation"],
        propertyOrdering: ["question", "options", "answerIndex", "explanation"],
      },
    },
  },
  required: ["title", "questions"],
  propertyOrdering: ["title", "questions"],
};

export type Quiz = {
  title: string;
  questions: {
    question: string;
    options: string[];
    answerIndex: number;
    explanation: string;
  }[];
};

export async function POST(request: Request) {
  const apiKey = process.env.GEMINI_KEY;
  if (!apiKey) {
    return Response.json({ error: "API түлхүүр тохируулагдаагүй байна (.env дахь GEMINI_KEY)." }, { status: 500 });
  }

  const body = await request.json().catch(() => null);
  const topic = typeof body?.topic === "string" ? body.topic.trim() : "";
  if (!topic || topic.length > 200) {
    return Response.json({ error: "Сэдвээ оруулна уу (200 тэмдэгтээс ихгүй)." }, { status: 400 });
  }

  const res = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-goog-api-key": apiKey },
      body: JSON.stringify({
        contents: [
          {
            role: "user",
            parts: [
              {
                text: `Create a 5-question multiple choice quiz about: "${topic}". Each question must have exactly 4 plausible options with exactly one correct answer. Vary the position of the correct answer. Mix difficulty from easy to challenging. Write ALL text (title, questions, options, explanations) entirely in Mongolian (Cyrillic script), using natural, grammatically correct Mongolian.`,
              },
            ],
          },
        ],
        generationConfig: {
          responseMimeType: "application/json",
          responseSchema,
          temperature: 0.9,
        },
      }),
    },
  );

  if (!res.ok) {
    const detail = await res.text();
    console.error("Gemini error", res.status, detail);
    return Response.json({ error: "Сорил үүсгэж чадсангүй. Дахин оролдоно уу." }, { status: 502 });
  }

  const data = await res.json();
  const text: string | undefined = data?.candidates?.[0]?.content?.parts?.[0]?.text;
  try {
    const quiz = JSON.parse(text ?? "") as Quiz;
    quiz.questions = quiz.questions.filter(
      (q) => q.options.length >= 2 && q.answerIndex >= 0 && q.answerIndex < q.options.length,
    );
    return Response.json(quiz);
  } catch {
    return Response.json({ error: "Буруу хэлбэрийн хариу ирлээ. Дахин оролдоно уу." }, { status: 502 });
  }
}
