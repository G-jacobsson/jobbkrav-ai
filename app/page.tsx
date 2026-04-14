'use client';

import { useState } from 'react';
import { jsPDF } from 'jspdf';

type AnalysisResult = {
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

export default function HomePage() {
  const [roleTitle, setRoleTitle] = useState('');
  const [jobDescription, setJobDescription] = useState('');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<AnalysisResult | null>(null);
  const [error, setError] = useState('');
  const [copiedSection, setCopiedSection] = useState<string | null>(null);

  async function handleAnalyze() {
    setLoading(true);
    setError('');
    setResult(null);

    try {
      const response = await fetch('/api/analyze', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          roleTitle,
          jobDescription,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Something went wrong.');
      }

      setResult(data);
    } catch (err) {
      setError('Could not analyze the role. Please try again.');
      console.error(err);
    } finally {
      setLoading(false);
    }
  }

  async function copyToClipboard(section: string, text: string) {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedSection(section);

      setTimeout(() => {
        setCopiedSection((current) => (current === section ? null : current));
      }, 2000);
    } catch (err) {
      console.error('Copy failed', err);
    }
  }

  function downloadPdf() {
    if (!result) return;

    const doc = new jsPDF();
    const pageWidth = doc.internal.pageSize.getWidth();
    const pageHeight = doc.internal.pageSize.getHeight();
    const margin = 16;
    const contentWidth = pageWidth - margin * 2;

    let y = 20;

    const ensurePageSpace = (needed = 12) => {
      if (y + needed > pageHeight - 20) {
        doc.addPage();
        y = 20;
      }
    };

    const addTitle = (title: string) => {
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(20);
      doc.setTextColor(20, 20, 20);
      doc.text(title, margin, y);
      y += 10;
    };

    const addMeta = (label: string, value: string) => {
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(10);
      doc.setTextColor(60, 60, 60);
      doc.text(`${label}:`, margin, y);

      doc.setFont('helvetica', 'normal');
      doc.text(value, margin + 22, y);
      y += 6;
    };

    const addDivider = () => {
      doc.setDrawColor(220, 220, 220);
      doc.line(margin, y, pageWidth - margin, y);
      y += 8;
    };

    const addSectionTitle = (title: string) => {
      ensurePageSpace(14);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(14);
      doc.setTextColor(15, 15, 15);
      doc.text(title, margin, y);
      y += 8;
    };

    const addParagraph = (text: string) => {
      ensurePageSpace(12);
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(11);
      doc.setTextColor(50, 50, 50);

      const lines = doc.splitTextToSize(text, contentWidth);
      doc.text(lines, margin, y);
      y += lines.length * 6 + 3;
    };

    const addBulletList = (items: string[]) => {
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(11);
      doc.setTextColor(50, 50, 50);

      items.forEach((item) => {
        ensurePageSpace(10);
        const bulletText = `• ${item}`;
        const lines = doc.splitTextToSize(bulletText, contentWidth);
        doc.text(lines, margin, y);
        y += lines.length * 6 + 2;
      });

      y += 2;
    };

    const addNumberedList = (items: string[]) => {
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(11);
      doc.setTextColor(50, 50, 50);

      items.forEach((item, index) => {
        ensurePageSpace(12);
        const numberedText = `${index + 1}. ${item}`;
        const lines = doc.splitTextToSize(numberedText, contentWidth);
        doc.text(lines, margin, y);
        y += lines.length * 6 + 3;
      });

      y += 2;
    };

    const addBehaviorDimensions = (
      dimensions: { name: string; level: string; reason: string }[],
    ) => {
      dimensions.forEach((dimension) => {
        ensurePageSpace(18);

        doc.setFont('helvetica', 'bold');
        doc.setFontSize(11);
        doc.setTextColor(30, 30, 30);
        doc.text(`${dimension.name} — ${dimension.level}`, margin, y);
        y += 6;

        doc.setFont('helvetica', 'normal');
        doc.setFontSize(11);
        doc.setTextColor(60, 60, 60);

        const lines = doc.splitTextToSize(dimension.reason, contentWidth);
        doc.text(lines, margin, y);
        y += lines.length * 6 + 4;
      });
    };

    const addScorecard = (
      rows: { competency: string; weight: number; whatToLookFor: string }[],
    ) => {
      rows.forEach((row) => {
        ensurePageSpace(18);

        doc.setFont('helvetica', 'bold');
        doc.setFontSize(11);
        doc.setTextColor(30, 30, 30);
        doc.text(`${row.competency} (${row.weight}%)`, margin, y);
        y += 6;

        doc.setFont('helvetica', 'normal');
        doc.setFontSize(11);
        doc.setTextColor(60, 60, 60);

        const text = `Vad man ska leta efter: ${row.whatToLookFor}`;
        const lines = doc.splitTextToSize(text, contentWidth);
        doc.text(lines, margin, y);
        y += lines.length * 6 + 4;
      });
    };

    const addRisks = (risks: { title: string; description: string }[]) => {
      risks.forEach((risk) => {
        ensurePageSpace(18);

        doc.setFont('helvetica', 'bold');
        doc.setFontSize(11);
        doc.setTextColor(30, 30, 30);
        doc.text(risk.title, margin, y);
        y += 6;

        doc.setFont('helvetica', 'normal');
        doc.setFontSize(11);
        doc.setTextColor(60, 60, 60);

        const lines = doc.splitTextToSize(risk.description, contentWidth);
        doc.text(lines, margin, y);
        y += lines.length * 6 + 4;
      });
    };

    addTitle('AI Kravprofil');

    if (roleTitle.trim()) {
      addMeta('Roll', roleTitle);
    }

    addMeta('Språk', result.language);
    addMeta('Marknad', result.marketContext);
    y += 2;
    addDivider();

    addSectionTitle('Nyckelkompetenser');
    addBulletList(result.keyCompetencies);

    addSectionTitle('Beteendeprofil');
    addParagraph(result.behavioralProfile.summary);
    addBehaviorDimensions(result.behavioralProfile.dimensions);

    addSectionTitle('Intervjufrågor');
    addNumberedList(result.interviewQuestions);

    addSectionTitle('Utvärderingsmatris');
    addScorecard(result.evaluationScorecard);

    addSectionTitle('Rekryteringsrisker');
    addRisks(result.hiringRisks);

    doc.save('ai-kravprofil.pdf');
  }

  return (
    <main className="min-h-screen bg-gray-50">
      <div className="mx-auto max-w-5xl px-6 py-12 md:py-16">
        <div className="mb-8">
          <h1 className="mt-4 text-4xl font-bold tracking-tight text-gray-900 md:text-5xl">
            AI Kravprofilgenerator
          </h1>

          <p className="mt-4 max-w-3xl text-base leading-7 text-gray-600 md:text-lg">
            Beskriv rollen du ska tillsätta och få en strukturerad kravprofil
            med nyckelkompetenser, beteendeprofil, intervjufrågor,
            utvärderingsmatris och rekryteringsrisker.
          </p>
        </div>

        <div className="rounded-3xl bg-white p-6 shadow-sm ring-1 ring-gray-200 md:p-8">
          <label
            htmlFor="roleTitle"
            className="mb-2 block text-sm font-medium text-gray-700"
          >
            Roll / titel
          </label>

          <input
            id="roleTitle"
            type="text"
            placeholder="Exempel: HR-generalist, Produktchef, Customer Success Manager"
            value={roleTitle}
            onChange={(e) => setRoleTitle(e.target.value)}
            className="mb-5 w-full rounded-2xl border border-gray-300 p-4 text-sm text-gray-900 outline-none transition focus:border-gray-400 focus:ring-2 focus:ring-gray-200"
          />

          <textarea
            id="jobDescription"
            placeholder="Beskriv rollen, ansvarsområden, senioritet och hur framgång ser ut..."
            value={jobDescription}
            onChange={(e) => setJobDescription(e.target.value)}
            className="min-h-64 w-full rounded-2xl border border-gray-300 p-4 text-sm leading-6 text-gray-900 outline-none transition focus:border-gray-400 focus:ring-2 focus:ring-gray-200"
          />

          <button
            type="button"
            onClick={handleAnalyze}
            disabled={!jobDescription.trim() || loading}
            className="mt-5 cursor-pointer rounded-2xl bg-black px-5 py-3 text-sm font-medium text-white transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {loading ? 'Analyserar...' : 'Analysera roll'}
          </button>

          {error && <p className="mt-4 text-sm text-red-600">{error}</p>}
        </div>

        {result && (
          <div className="mt-10 space-y-6">
            <div className="flex justify-end">
              <button
                type="button"
                onClick={downloadPdf}
                className="cursor-pointer rounded-2xl border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-gray-700 transition hover:bg-gray-50"
              >
                Ladda ner PDF
              </button>
            </div>
            <section className="rounded-3xl bg-white p-6 shadow-sm ring-1 ring-gray-200 md:p-8">
              <div className="flex items-center justify-between">
                <h2 className="text-xl font-semibold tracking-tight text-gray-900">
                  Nyckelkompetenser
                </h2>

                <button
                  onClick={() =>
                    copyToClipboard(
                      'competencies',
                      result.keyCompetencies.join('\n'),
                    )
                  }
                  className="cursor-pointer rounded-xl border border-gray-300 bg-white px-3 py-1.5 text-xs font-medium text-gray-700 transition hover:bg-gray-50"
                >
                  {copiedSection === 'competencies' ? 'Kopierat ✓' : 'Kopiera'}
                </button>
              </div>
              <ul className="mt-4 list-disc space-y-3 pl-5 text-sm leading-6 text-gray-700">
                {result.keyCompetencies.map((item, index) => (
                  <li key={index}>{item}</li>
                ))}
              </ul>
            </section>

            <section className="rounded-3xl bg-white p-6 shadow-sm ring-1 ring-gray-200 md:p-8">
              <div className="flex items-center justify-between">
                <h2 className="text-xl font-semibold tracking-tight text-gray-900">
                  Beteendeprofil
                </h2>

                <button
                  onClick={() =>
                    copyToClipboard(
                      'behavior',
                      `${result.behavioralProfile.summary}

Dimensioner:
${result.behavioralProfile.dimensions
  .map(
    (dimension) =>
      `${dimension.name}: ${dimension.level} – ${dimension.reason}`,
  )
  .join('\n')}`,
                    )
                  }
                  className="cursor-pointer rounded-xl border border-gray-300 bg-white px-3 py-1.5 text-xs font-medium text-gray-700 transition hover:bg-gray-50"
                >
                  {copiedSection === 'behavior' ? 'Kopierat ✓' : 'Kopiera'}
                </button>
              </div>
              <p className="mt-4 text-sm text-gray-700">
                {result.behavioralProfile.summary}
              </p>

              <div className="mt-4 space-y-3">
                {result.behavioralProfile.dimensions.map((dimension, index) => (
                  <div
                    key={index}
                    className="rounded-xl bg-gray-50 p-4 ring-1 ring-gray-200"
                  >
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-medium text-gray-900">
                        {dimension.name}
                      </span>
                      <span className="rounded-full bg-white px-2 py-1 text-xs text-gray-700 ring-1 ring-gray-200">
                        {dimension.level}
                      </span>
                    </div>
                    <p className="mt-2 text-sm text-gray-700">
                      {dimension.reason}
                    </p>
                  </div>
                ))}
              </div>
            </section>

            <section className="rounded-3xl bg-white p-6 shadow-sm ring-1 ring-gray-200 md:p-8">
              <div className="flex items-center justify-between">
                <h2 className="text-xl font-semibold tracking-tight text-gray-900">
                  Intervjufrågor
                </h2>

                <button
                  onClick={() =>
                    copyToClipboard(
                      'questions',
                      result.interviewQuestions.join('\n'),
                    )
                  }
                  className="cursor-pointer rounded-xl border border-gray-300 bg-white px-3 py-1.5 text-xs font-medium text-gray-700 transition hover:bg-gray-50"
                >
                  {copiedSection === 'questions' ? 'Kopierat ✓' : 'Kopiera'}
                </button>
              </div>
              <ol className="mt-4 list-decimal space-y-4 pl-5 text-sm leading-6 text-gray-700">
                {result.interviewQuestions.map((question, index) => (
                  <li key={index}>{question}</li>
                ))}
              </ol>
            </section>

            <section className="rounded-3xl bg-white p-6 shadow-sm ring-1 ring-gray-200 md:p-8">
              <div className="flex items-center justify-between">
                <h2 className="text-xl font-semibold tracking-tight text-gray-900">
                  Utvärderingsmatris
                </h2>

                <button
                  onClick={() =>
                    copyToClipboard(
                      'scorecard',
                      result.evaluationScorecard
                        .map(
                          (r) =>
                            `${r.competency} (${r.weight}%): ${r.whatToLookFor}`,
                        )
                        .join('\n'),
                    )
                  }
                  className="cursor-pointer rounded-xl border border-gray-300 bg-white px-3 py-1.5 text-xs font-medium text-gray-700 transition hover:bg-gray-50"
                >
                  {copiedSection === 'scorecard' ? 'Kopierat ✓' : 'Kopiera'}
                </button>
              </div>

              <div className="mt-4 overflow-x-auto">
                <table className="w-full border-collapse text-sm text-gray-700">
                  <thead>
                    <tr className="border-b border-gray-200 text-left text-gray-500">
                      <th className="py-2 pr-4 text-xs font-semibold uppercase tracking-wide">
                        Kompetens
                      </th>
                      <th className="py-2 pr-4 text-xs font-semibold uppercase tracking-wide">
                        Vikt
                      </th>
                      <th className="py-2 pr-4 text-xs font-semibold uppercase tracking-wide">
                        Vad man ska leta efter
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {result.evaluationScorecard.map((row, index) => (
                      <tr
                        key={index}
                        className="border-b border-gray-100 align-top"
                      >
                        <td className="py-3 pr-4">{row.competency}</td>
                        <td className="py-3 pr-4">{row.weight}%</td>
                        <td className="py-3">{row.whatToLookFor}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>

            <section className="rounded-3xl bg-white p-6 shadow-sm ring-1 ring-gray-200 md:p-8">
              <div className="flex items-center justify-between">
                <h2 className="text-xl font-semibold tracking-tight text-gray-900">
                  Rekryteringsrisker
                </h2>

                <button
                  onClick={() =>
                    copyToClipboard(
                      'risks',
                      result.hiringRisks
                        .map((risk) => `${risk.title}: ${risk.description}`)
                        .join('\n'),
                    )
                  }
                  className="cursor-pointer rounded-xl border border-gray-300 bg-white px-3 py-1.5 text-xs font-medium text-gray-700 transition hover:bg-gray-50"
                >
                  {copiedSection === 'risks' ? 'Kopierat ✓' : 'Kopiera'}
                </button>
              </div>

              <div className="mt-4 space-y-3">
                {result.hiringRisks.map((risk, index) => (
                  <div
                    key={index}
                    className="rounded-2xl bg-gray-50 p-4 ring-1 ring-gray-200"
                  >
                    <h3 className="text-sm font-semibold text-gray-900">
                      {risk.title}
                    </h3>
                    <p className="mt-2 text-sm text-gray-700">
                      {risk.description}
                    </p>
                  </div>
                ))}
              </div>
            </section>
          </div>
        )}
      </div>
    </main>
  );
}
