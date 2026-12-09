import PDFDocument from 'pdfkit';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { sanitizeFilename } from './consentFileHelper.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export const OUTREACH_OBJECTIVE =
  'To provide meaningful opportunities to translate theological teachings into concrete acts of service, fostering faith-driven social responsibility and compassionate engagement with partner communities.';

export const OUTREACH_INDICATORS = [
  'Apply life-long learning skill in facing new challenges.',
  'Prioritize others/nature over personal needs despite some personal inconveniences.',
  'Practice corporal works of mercy/environmental stewardship.',
  "Deepen one's relationship with God.",
  "Bring out the best in one's person.",
  'Strengthen Christian and human values.',
  'Participate conscientiously in collaborative team task.',
  'Utilize leadership skills.',
  'Awaken the sense of mission.',
  'Empower others/nature by bringing hope and inspiration.'
];

export const NARRATIVE_QUESTIONS = [
  { key: 'liked_best', label: '1. What did you like best about the program/activity?' },
  { key: 'liked_least', label: '2. What did you like least about the program/activity?' },
  { key: 'learnings_insights', label: '3. What are your learning/s and insight/s?' },
  { key: 'suggestions_recommendations', label: '4. What would you like to suggest or recommend?' }
];

const RATING_LABELS = {
  4: '4 (Strongly Agree / Very High)',
  3: '3 (Agree / High)',
  2: '2 (Disagree / Fair)',
  1: '1 (Strongly Disagree / Low)'
};

function ensureSpace(doc, neededHeight) {
  if (doc.y + neededHeight > doc.page.height - doc.page.margins.bottom) {
    doc.addPage();
  }
}

/**
 * Generates an official A4 Portrait PDF containing all evaluation questions,
 * per-indicator ratings (1-4), overall mean, and narrative answers for an evaluation record.
 */
export function generateOutreachEvaluationPDF(record, res) {
  const safeIdent = sanitizeFilename(
    record.student_code || record.evaluator_name || `eval-${record.id}`,
    `eval-${record.id}`
  ).replace(/\s+/g, '-');
  const filename = `Outreach-Evaluation-${safeIdent}-${record.id}.pdf`;

  const doc = new PDFDocument({
    size: 'A4',
    layout: 'portrait',
    margins: { top: 36, bottom: 40, left: 40, right: 40 }
  });

  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
  res.setHeader('Cache-Control', 'no-store');
  doc.pipe(res);

  const pageWidth = doc.page.width;
  const contentWidth = pageWidth - doc.page.margins.left - doc.page.margins.right;
  const leftX = doc.page.margins.left;

  // Header Banner
  doc.rect(leftX, 32, contentWidth, 64).fillColor('#0B2545').fill();

  const logoPath = path.join(__dirname, '../assets/ua-logo.png');
  if (fs.existsSync(logoPath)) {
    try {
      doc.image(logoPath, leftX + 12, 38, { width: 50, height: 50 });
    } catch {
      // Skip logo if unreadable
    }
  }

  doc
    .fillColor('#FFFFFF')
    .font('Helvetica-Bold')
    .fontSize(14)
    .text('UNIVERSITY OF THE ASSUMPTION', leftX + 68, 42, {
      width: contentWidth - 80,
      align: 'center'
    });

  doc
    .fillColor('#F59E0B')
    .font('Helvetica-Bold')
    .fontSize(8.5)
    .text('COMMUNITY EXTENSION AND VOLUNTEER SERVICES OFFICE (CEVSO)', leftX + 68, 60, {
      width: contentWidth - 80,
      align: 'center'
    });

  doc
    .fillColor('#E2E8F0')
    .font('Helvetica')
    .fontSize(8)
    .text('Community Extension & Outreach Evaluation Instrument (Questions & Answers)', leftX + 68, 74, {
      width: contentWidth - 80,
      align: 'center'
    });

  doc.y = 108;

  // Respondent & Activity Metadata Box
  const metaTop = doc.y;
  doc
    .roundedRect(leftX, metaTop, contentWidth, 84, 6)
    .fillColor('#F8FAFC')
    .fill()
    .lineWidth(0.75)
    .strokeColor('#CBD5E1')
    .stroke();

  const colMid = leftX + contentWidth / 2;
  doc.fillColor('#0F172A').fontSize(8.5);

  const writeMetaLine = (label, value, x, y, maxW) => {
    doc.font('Helvetica-Bold').fillColor('#475569').text(`${label}: `, x, y, { continued: true, width: maxW });
    doc.font('Helvetica').fillColor('#0F172A').text(value || 'N/A', { width: maxW });
  };

  writeMetaLine('Respondent', record.evaluator_name, leftX + 10, metaTop + 10, contentWidth / 2 - 18);
  writeMetaLine('Student / Account ID', record.student_code || record.account_email, colMid + 6, metaTop + 10, contentWidth / 2 - 16);

  writeMetaLine('Dept / Course & Section', record.department || record.course_section, leftX + 10, metaTop + 26, contentWidth / 2 - 18);
  writeMetaLine('Involvement / Role', `${record.involvement} (${record.classification})`, colMid + 6, metaTop + 26, contentWidth / 2 - 16);

  writeMetaLine('Activity Title', record.activity_name, leftX + 10, metaTop + 42, contentWidth / 2 - 18);
  writeMetaLine('Date & Venue', `${record.activity_date || 'N/A'} • ${record.location || 'N/A'}`, colMid + 6, metaTop + 42, contentWidth / 2 - 16);

  writeMetaLine('Submitted At', record.submitted_at, leftX + 10, metaTop + 62, contentWidth / 2 - 18);
  doc
    .font('Helvetica-Bold')
    .fillColor('#0B2545')
    .text(`Overall Mean Rating: ${Number(record.average_rating || 0).toFixed(2)} / 4.00`, colMid + 6, metaTop + 62, {
      width: contentWidth / 2 - 16
    });

  doc.y = metaTop + 96;

  // Section I: Objective
  doc
    .font('Helvetica-Bold')
    .fontSize(9.5)
    .fillColor('#0B2545')
    .text('I. DESCRIPTION OF OUTREACH / EXTENSION SERVICE', leftX, doc.y);
  doc.moveDown(0.25);
  doc
    .font('Helvetica')
    .fontSize(8.2)
    .fillColor('#334155')
    .text(`Objective: ${OUTREACH_OBJECTIVE}`, leftX, doc.y, { width: contentWidth, lineGap: 2 });

  doc.moveDown(0.75);

  // Section II: Indicators Table (Questions & Ratings)
  doc
    .font('Helvetica-Bold')
    .fontSize(9.5)
    .fillColor('#0B2545')
    .text('II. EVALUATION INDICATORS (Scale: 1 to 4, 4 being the highest)', leftX, doc.y);
  doc.moveDown(0.3);

  const colNoW = 24;
  const colRatingW = 138;
  const colQuestionW = contentWidth - colNoW - colRatingW;

  // Table Header
  const headerY = doc.y;
  doc.rect(leftX, headerY, contentWidth, 20).fillColor('#0B2545').fill();
  doc.fillColor('#FFFFFF').font('Helvetica-Bold').fontSize(8);
  doc.text('#', leftX + 6, headerY + 6, { width: colNoW - 8 });
  doc.text('Question ("The activity avails opportunity to:")', leftX + colNoW + 4, headerY + 6, { width: colQuestionW - 8 });
  doc.text('Student Rating / Answer', leftX + colNoW + colQuestionW + 4, headerY + 6, {
    width: colRatingW - 8,
    align: 'center'
  });
  doc.y = headerY + 20;

  OUTREACH_INDICATORS.forEach((question, idx) => {
    const score = Number(record[`ind_${idx + 1}`]) || 0;
    const textHeight = doc.font('Helvetica').fontSize(8.2).heightOfString(question, {
      width: colQuestionW - 10
    });
    const rowH = Math.max(22, textHeight + 10);
    ensureSpace(doc, rowH + 6);

    const rowY = doc.y;
    doc
      .rect(leftX, rowY, contentWidth, rowH)
      .fillColor(idx % 2 === 0 ? '#FFFFFF' : '#F8FAFC')
      .fill()
      .lineWidth(0.5)
      .strokeColor('#E2E8F0')
      .stroke();

    doc.fillColor('#0F172A').font('Helvetica-Bold').fontSize(8.2).text(`${idx + 1}`, leftX + 6, rowY + 6, {
      width: colNoW - 8
    });

    doc.fillColor('#1E293B').font('Helvetica').fontSize(8.2).text(question, leftX + colNoW + 4, rowY + 6, {
      width: colQuestionW - 10
    });

    doc
      .fillColor('#0B2545')
      .font('Helvetica-Bold')
      .fontSize(8.2)
      .text(RATING_LABELS[score] || `${score} / 4`, leftX + colNoW + colQuestionW + 4, rowY + 6, {
        width: colRatingW - 8,
        align: 'center'
      });

    doc.y = rowY + rowH;
  });

  // Table Mean Summary Row
  ensureSpace(doc, 26);
  const totalY = doc.y;
  doc
    .rect(leftX, totalY, contentWidth, 22)
    .fillColor('#EFF6FF')
    .fill()
    .lineWidth(0.75)
    .strokeColor('#BFDBFE')
    .stroke();
  doc
    .fillColor('#0B2545')
    .font('Helvetica-Bold')
    .fontSize(8.5)
    .text('Computed Overall Indicator Mean Score', leftX + 8, totalY + 6, { width: colNoW + colQuestionW - 12 });
  doc.text(`${Number(record.average_rating || 0).toFixed(2)} / 4.00`, leftX + colNoW + colQuestionW + 4, totalY + 6, {
    width: colRatingW - 8,
    align: 'center'
  });
  doc.y = totalY + 32;

  // Section III: Narrative Evaluation Questions & Answers
  ensureSpace(doc, 40);
  doc
    .font('Helvetica-Bold')
    .fontSize(9.5)
    .fillColor('#0B2545')
    .text('III. NARRATIVE EVALUATION (Questions & Answers)', leftX, doc.y);
  doc.moveDown(0.4);

  NARRATIVE_QUESTIONS.forEach(({ key, label }) => {
    const answerText = (record[key] && String(record[key]).trim()) || 'No response provided.';
    const answerH = doc.font('Helvetica').fontSize(8.5).heightOfString(answerText, {
      width: contentWidth - 20,
      lineGap: 2
    });
    const blockH = Math.max(40, answerH + 26);
    ensureSpace(doc, blockH + 8);

    const boxY = doc.y;
    doc
      .roundedRect(leftX, boxY, contentWidth, blockH, 5)
      .fillColor('#F8FAFC')
      .fill()
      .lineWidth(0.6)
      .strokeColor('#CBD5E1')
      .stroke();

    doc
      .font('Helvetica-Bold')
      .fontSize(8.2)
      .fillColor('#0B2545')
      .text(label, leftX + 10, boxY + 7, { width: contentWidth - 20 });

    doc
      .font(record[key] && String(record[key]).trim() ? 'Helvetica' : 'Helvetica-Oblique')
      .fontSize(8.5)
      .fillColor(record[key] && String(record[key]).trim() ? '#1E293B' : '#64748B')
      .text(answerText, leftX + 10, boxY + 20, { width: contentWidth - 20, lineGap: 2 });

    doc.y = boxY + blockH + 8;
  });

  // Footer
  ensureSpace(doc, 26);
  doc.moveDown(0.5);
  doc
    .font('Helvetica')
    .fontSize(7.5)
    .fillColor('#64748B')
    .text(
      `Evaluation ID: EVAL-${record.id}  |  Generated: ${new Date().toISOString().split('T')[0]}  |  University of the Assumption CEVSO Volunteer System`,
      leftX,
      doc.y,
      { width: contentWidth, align: 'center' }
    );

  doc.end();
}
