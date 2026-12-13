// Converts database rows into the JSON shape the frontend uses.
const { db } = require('./db');
const { dateOnly } = require('./middleware/helpers');

const bool = (v) => v === true || v === 1 || v === '1';

function user(u) {
  if (!u) return null;
  return {
    id: u.id,
    name: u.name,
    email: u.email,
    phone: u.phone || '',
    state: u.state || '',
    role: u.role,
    isBlocked: bool(u.is_blocked),
    createdAt: u.created_at,
  };
}

function test(t, questionCount) {
  return {
    id: t.id,
    slug: t.slug,
    title: t.title,
    examType: t.exam_type,
    kind: t.kind,
    durationMinutes: t.duration_minutes,
    negativeMarking: Number(t.negative_marking),
    difficulty: t.difficulty || '',
    tags: db.fromJson(t.tags, []),
    description: t.description || '',
    isPublished: bool(t.is_published),
    isFeatured: bool(t.is_featured),
    sortOrder: t.sort_order,
    attemptsCount: Number(t.attempts_count || 0),
    totalQuestions: questionCount !== undefined ? Number(questionCount) : Number(t.question_count || 0),
    createdAt: t.created_at,
  };
}

// withAnswers=false hides the correct answer and the explanations.
function question(q, withAnswers = true) {
  const base = {
    id: q.id,
    testId: q.test_id,
    qNum: q.q_num,
    exam: q.exam_ref || '',
    subject: q.subject || '',
    topic: q.topic || '',
    level: q.level || 'Moderate',
    question: q.question,
    options: db.fromJson(q.options, []),
  };
  if (!withAnswers) return base;
  return {
    ...base,
    correctAnswer: q.correct_answer,
    explanation: db.fromJson(q.explanation, []),
    whyOtherOptionsWrong: db.fromJson(q.why_wrong, []),
    priorityNursingTip: q.nursing_tip || '',
    examTip: q.exam_tip || '',
    highYieldKeyPoints: db.fromJson(q.key_points, []),
  };
}

function questionToRow(body, testId) {
  return {
    test_id: testId,
    q_num: body.qNum,
    exam_ref: body.exam || '',
    subject: body.subject || '',
    topic: body.topic || '',
    level: body.level || 'Moderate',
    question: body.question,
    options: db.toJson(body.options),
    correct_answer: body.correctAnswer,
    explanation: db.toJson(body.explanation || []),
    why_wrong: db.toJson(body.whyOtherOptionsWrong || []),
    nursing_tip: body.priorityNursingTip || '',
    exam_tip: body.examTip || '',
    key_points: db.toJson(body.highYieldKeyPoints || []),
  };
}

function note(n) {
  return {
    id: n.id,
    title: n.title,
    subject: n.subject || '',
    chapter: n.chapter || '',
    category: n.category,
    content: n.content || '',
    keyPoints: db.fromJson(n.key_points, []),
    pdfUrl: n.pdf_url || '',
    pdfName: n.pdf_name || '',
    pdfSize: Number(n.pdf_size || 0),
    isFree: n.is_free === undefined ? true : bool(n.is_free),
    isPublished: bool(n.is_published),
    sortOrder: n.sort_order,
    createdAt: n.created_at,
  };
}

function classItem(c, withLinks = true) {
  return {
    id: c.id,
    title: c.title,
    subject: c.subject || '',
    chapter: c.chapter || '',
    instructor: c.instructor || '',
    type: c.type || 'recorded',
    status: c.status || 'recorded',
    videoUrl: withLinks ? c.video_url || '' : '',
    pdfUrl: withLinks ? c.pdf_url || '' : '',
    pdfName: c.pdf_name || '',
    locked: !withLinks,
    description: c.description || '',
    scheduledAt: c.scheduled_at || '',
    durationMinutes: Number(c.duration_minutes || 0),
    isFree: c.is_free === undefined ? true : bool(c.is_free),
    isPublished: bool(c.is_published),
    sortOrder: Number(c.sort_order || 0),
    createdAt: c.created_at,
  };
}

function job(j) {
  const today = new Date().toISOString().slice(0, 10);
  const last = dateOnly(j.last_date);
  return {
    id: j.id,
    title: j.title,
    organization: j.organization,
    description: j.description || '',
    location: j.location || '',
    vacancies: j.vacancies || '',
    qualification: j.qualification || '',
    salary: j.salary || '',
    startDate: dateOnly(j.start_date),
    lastDate: last,
    examDate: dateOnly(j.exam_date),
    links: db.fromJson(j.links, []),
    tags: db.fromJson(j.tags, []),
    isImportant: bool(j.is_important),
    isPublished: bool(j.is_published),
    isOpen: !last || last >= today,
    createdAt: j.created_at,
  };
}

function notification(n) {
  return {
    id: n.id,
    type: n.type,
    title: n.title,
    message: n.message || '',
    link: n.link || '',
    linkLabel: n.link_label || '',
    jobId: n.job_id,
    createdAt: n.created_at,
  };
}

module.exports = { user, test, question, questionToRow, note, classItem, job, notification, bool };
