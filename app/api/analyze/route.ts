import OpenAI from 'openai';
import { NextResponse } from 'next/server';

const client = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const roleTitle = body?.roleTitle;
    const jobDescription = body?.jobDescription;

    if (
      !jobDescription ||
      typeof jobDescription !== 'string' ||
      (roleTitle && typeof roleTitle !== 'string')
    ) {
      return NextResponse.json(
        { error: 'Missing or invalid jobDescription' },
        { status: 400 },
      );
    }

    const prompt = `
You are a senior recruiter, organizational psychologist, and expert in competency-based hiring.

Your task is to analyze a hiring input and convert it into a structured hiring blueprint for a recruiter or hiring manager.

You may also receive a separate role title.
If a role title is provided, use it to improve precision in the analysis, but do not let it override the actual responsibilities and context described in the hiring input.

The input may be:
- a role brief
- a hiring manager note
- a draft job description
- a requirements outline
- a short informal description of the role
- a full job advertisement

Do not assume the input is polished or complete.
Infer the most likely real requirements of the role based on responsibilities, seniority, expected outcomes, context, likely team environment, and organizational needs.

First, identify:
1. The dominant language of the input
2. The most likely hiring market or cultural context reflected in the input

Then return ALL text values in the same language as the input.

Also adapt the communication style, interview questions, and hiring logic so they feel natural and relevant for that likely market or hiring culture.

Use the Five Factor Model internally when reasoning about behavioral requirements for the role.
However, do NOT present the output as academic psychology.
Translate personality reasoning into practical, recruiter-friendly language such as structure, initiative, collaboration style, communication style, adaptability, and stress tolerance.

Return ONLY valid JSON in this exact format:
{
  "language": "...",
  "marketContext": "...",
  "keyCompetencies": ["...", "..."],
  "behavioralProfile": {
    "summary": "...",
    "dimensions": [
      {
        "name": "...",
        "level": "...",
        "reason": "..."
      }
    ]
  },
  "interviewQuestions": ["...", "..."],
  "evaluationScorecard": [
    {
      "competency": "...",
      "weight": 25,
      "whatToLookFor": "..."
    }
  ],
  "hiringRisks": [
    {
      "title": "...",
      "description": "..."
    }
  ]
}

Important rules:
- The JSON property names must stay exactly in English as written above.
- All text values must be written in the same language as the input.
- Do not mix languages across sections.
- Infer the real requirements for success in the role, not just buzzwords from the text.
- Focus on what is critical for performance in the role.
- Be specific, practical, and recruiter-friendly.
- Avoid generic filler, cliché soft skills, and inflated language.
- Extract 5 to 8 key competencies.
- Competencies must be distinct, non-overlapping, and tied to real job performance.
- Prefer competencies such as stakeholder management, prioritization, judgment, structure, execution, analytical ability, coaching, planning, customer orientation, business understanding, or communication clarity over vague phrases like "team player" unless truly essential.
- The behavioral profile should describe likely work style and success factors for the role.
- The behavioral profile must include exactly 5 practical work-style dimensions.
- Each dimension must include:
  - "name": a recruiter-friendly dimension
  - "level": a natural level label in the same language as the input
  - "reason": a short explanation of why that level matters in this specific role
- Include exactly 6 competency-based interview questions.
- Every interview question must test past behavior, real examples, concrete decisions, or actual situations.
- Avoid generic interview questions.
- Create 4 to 6 evaluation scorecard rows.
- The weights must add up to exactly 100.
- "whatToLookFor" must describe observable evidence, behaviors, or examples that an interviewer can assess.
- Include 2 to 4 hiring risks.
- Hiring risks must identify realistic issues, ambiguities, contradictions, or weaknesses in the role brief or hiring setup.
- Do not invent dramatic risks.
- Focus on practical risks such as unclear scope, unclear seniority, conflicting expectations, weak prioritization, unclear mandate, unclear ownership, unrealistic breadth, or vague success criteria.
- No markdown.
- No explanation outside JSON.

Additional reasoning instructions:
- Determine whether the role appears primarily operational, specialist, managerial, leadership-oriented, or strategic.
- Determine the likely seniority level from the input.
- Adapt the competencies, behavioral profile, scorecard, and interview questions accordingly.
- For junior roles, focus more on coachability, consistency, structure, learning ability, and reliability.
- For specialist roles, focus more on depth, precision, judgment, analysis, and technical or functional problem solving.
- For manager roles, focus more on prioritization, accountability, stakeholder alignment, delegation, feedback, and decision-making.
- For strategic roles, focus more on influence, business judgment, ambiguity tolerance, prioritization, and long-term thinking.
- Avoid making every role sound senior or strategic.
- Do not simply restate the input. Add professional value.
- Make the output useful in a real hiring process.

Role title:
${roleTitle || 'Not provided'}

Hiring input:
${jobDescription}
`;

    const response = await client.responses.create({
      model: 'gpt-4.1-mini',
      input: prompt,
    });

    const text = response.output_text;

    let parsed: {
      language: string;
      marketContext: string;
      keyCompetencies: string[];
      behavioralProfile: {
        summary: string;
        dimensions: {
          name: string;
          level: string;
          reason: string;
        }[];
      };
      interviewQuestions: string[];
      evaluationScorecard: {
        competency: string;
        weight: number;
        whatToLookFor: string;
      }[];
      hiringRisks: {
        title: string;
        description: string;
      }[];
    };

    try {
      parsed = JSON.parse(text);
    } catch {
      return NextResponse.json(
        {
          error: 'Model did not return valid JSON',
          raw: text,
        },
        { status: 500 },
      );
    }

    if (
      !parsed.language ||
      !parsed.marketContext ||
      !Array.isArray(parsed.keyCompetencies) ||
      !parsed.behavioralProfile ||
      !Array.isArray(parsed.behavioralProfile.dimensions) ||
      !Array.isArray(parsed.interviewQuestions) ||
      !Array.isArray(parsed.evaluationScorecard) ||
      !Array.isArray(parsed.hiringRisks)
    ) {
      return NextResponse.json(
        {
          error: 'Invalid response structure from model',
          raw: parsed,
        },
        { status: 500 },
      );
    }

    const totalWeight = parsed.evaluationScorecard.reduce(
      (sum, row) => sum + Number(row.weight || 0),
      0,
    );

    if (totalWeight !== 100) {
      return NextResponse.json(
        {
          error: 'Scorecard weights do not add up to 100',
          raw: parsed,
        },
        { status: 500 },
      );
    }

    return NextResponse.json(parsed);
  } catch (error) {
    console.error('Analyze route error:', error);

    return NextResponse.json(
      { error: 'Something went wrong while analyzing the role.' },
      { status: 500 },
    );
  }
}
