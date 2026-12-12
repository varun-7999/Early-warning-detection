import 'dotenv/config';
import cors from 'cors';
import express from 'express';
import { demoStudent, departments, students } from './data.js';

const app = express();
const port = Number(process.env.PORT) || 4000;
const initialStudents = structuredClone([...students, demoStudent]);
let allStudents = structuredClone(initialStudents);
const pulseOptions = new Set(['Smooth', 'Busy', 'Heavy', 'Running on empty']);

app.use(cors());
app.use(express.json({ limit: '20kb' }));

function priorityQueue() {
  return allStudents
    .filter((student) => student.flagged)
    .sort((left, right) => right.urgency - left.urgency);
}

function findStudent(studentId) {
  return allStudents.find((student) => student.id === studentId);
}

function localDraft(student) {
  const isSilent = student.riskType === 'Silent Strain';
  const opening = student.signals.loadChecks.includes('Running on empty')
    ? `I noticed you shared that things have felt heavy lately, ${student.name.split(' ')[0]}`
    : `I wanted to check in and see how things have been feeling for you, ${student.name.split(' ')[0]}`;
  const context = isSilent
    ? `You’ve been showing up and keeping up with your work, even with those late-night study hours.`
    : `I noticed a few classes and coursework have been harder to keep up with lately.`;
  return `${opening}.\n${context}\nNo pressure to reply right away — I’m here if a conversation or a little support would help.`;
}

async function draftWithOpenAI(student) {
  const response = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${process.env.OPENAI_API_KEY}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      model: process.env.OPENAI_MODEL || 'gpt-4o-mini',
      temperature: 0.7,
      max_tokens: 160,
      messages: [
        {
          role: 'system',
          content: 'Write exactly three short lines for a warm, non-intrusive academic advisor check-in. Be specific to the provided student signals, avoid diagnosis, pressure, or judgment, and invite a conversation. Do not mention monitoring or surveillance.',
        },
        {
          role: 'user',
          content: JSON.stringify({
            name: student.name,
            year: student.year,
            major: student.major,
            riskType: student.riskType,
            reasons: student.reasons,
            signals: student.signals,
          }),
        },
      ],
    }),
  });
  const data = await response.json();
  if (!response.ok) {
    const error = new Error(data.error?.message || 'The configured draft service could not create a message.');
    error.status = 502;
    throw error;
  }
  const message = data.choices?.[0]?.message?.content?.trim();
  if (!message) {
    const error = new Error('The configured draft service returned an empty message.');
    error.status = 502;
    throw error;
  }
  return message;
}

app.get('/api/health', (_request, response) => {
  response.json({ status: 'ok' });
});

app.post('/api/demo/reset', (_request, response) => {
  allStudents = structuredClone(initialStudents);
  response.json({ status: 'ok' });
});

app.get('/api/students/flagged', (_request, response) => {
  response.json({ students: priorityQueue(), sourceCount: departments.length });
});

app.post('/api/signals/pulse', (request, response) => {
  const { studentId, response: loadResponse } = request.body || {};
  const student = findStudent(studentId);
  if (!student) return response.status(404).json({ error: 'Student not found.' });
  if (!pulseOptions.has(loadResponse)) {
    return response.status(400).json({ error: 'Choose a valid load check response.' });
  }

  student.signals.loadChecks.push(loadResponse);
  const now = new Date();
  const time = now.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
  student.timeline.unshift({
    date: `Today · ${time}`,
    department: '1-Tap Load Check',
    title: `“${loadResponse}”`,
    detail: 'Shared in a private weekly student check-in.',
    icon: 'pulse',
    tone: loadResponse === 'Running on empty' || loadResponse === 'Heavy' ? 'rose' : 'green',
  });

  if (loadResponse === 'Running on empty' && student.signals.attendance >= 85 && student.signals.lateSubmissions >= 3) {
    student.flagged = true;
    student.urgency = 100;
    student.riskType = 'Silent Strain';
    student.reasons = [
      `${student.signals.lateSubmissions} submissions around 3:00 AM`,
      `${student.signals.attendance}% attendance; load check: running on empty`,
    ];
    student.explanation = `Strong ${student.signals.attendance}% attendance and on-time submissions sit alongside ${student.signals.lateSubmissions} late-night study sessions and a “Running on empty” load check.`;
    student.summary = 'Riya is doing well by every traditional measure. Her load check suggests this may be a good moment to ask how she is really doing.';
  }

  return response.json({ flagged: Boolean(student.flagged), student, students: priorityQueue() });
});

app.post('/api/outreach/draft', async (request, response, next) => {
  const student = findStudent(request.body?.studentId);
  if (!student) return response.status(404).json({ error: 'Student not found.' });

  try {
    const message = process.env.OPENAI_API_KEY
      ? await draftWithOpenAI(student)
      : localDraft(student);
    return response.json({ message, source: process.env.OPENAI_API_KEY ? 'openai' : 'template' });
  } catch (error) {
    return next(error);
  }
});

app.post('/api/outreach/send', (request, response) => {
  const { studentId, message } = request.body || {};
  const student = findStudent(studentId);
  if (!student) return response.status(404).json({ error: 'Student not found.' });
  if (typeof message !== 'string' || !message.trim()) {
    return response.status(400).json({ error: 'A check-in message is required.' });
  }

  const sentAt = new Date();
  const followUpAt = new Date(sentAt);
  followUpAt.setDate(followUpAt.getDate() + 5);
  student.outreachState = 'Outreach Sent — 5-Day Follow-Up Set';
  student.followUpAt = followUpAt.toISOString();
  student.timeline.unshift({
    date: `Today · ${sentAt.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })}`,
    department: 'Advisor outreach',
    title: 'Check-in sent; follow-up in 5 days',
    detail: message.trim(),
    icon: 'outreach',
    tone: 'green',
  });

  return response.json({ student, followUpAt: student.followUpAt });
});

app.use((error, _request, response, _next) => {
  console.error('API request failed:', error.message);
  response.status(error.status || 500).json({ error: error.message || 'An unexpected server error occurred.' });
});

app.listen(port, () => {
  console.log(`Early Warning API listening on http://localhost:${port}`);
});
