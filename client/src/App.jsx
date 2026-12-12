import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Activity,
  Bell,
  BookOpen,
  Check,
  ChevronDown,
  ChevronRight,
  Clock3,
  Heart,
  HeartHandshake,
  LoaderCircle,
  MessageCircle,
  Moon,
  Send,
  ShieldCheck,
  Sparkles,
  Users,
  X,
} from 'lucide-react';

const FILTERS = [
  { id: 'all', label: 'All students' },
  { id: 'silent', label: 'Silent Strain (High-Functioning)' },
  { id: 'withdrawal', label: 'Early Withdrawal' },
];

const LOAD_OPTIONS = [
  { label: 'Smooth', icon: '☀', tone: 'smooth' },
  { label: 'Busy', icon: '◷', tone: 'busy' },
  { label: 'Heavy', icon: '☁', tone: 'heavy' },
  { label: 'Running on empty', icon: '♡', tone: 'empty' },
];

async function request(path, options) {
  const response = await fetch(path, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(options?.headers || {}),
    },
  });
  const result = await response.json();
  if (!response.ok) {
    throw new Error(result.error || 'Something went wrong. Please try again.');
  }
  return result;
}

function initials(name) {
  return name
    .split(' ')
    .filter(Boolean)
    .map((part) => part[0])
    .slice(0, 2)
    .join('');
}

function App() {
  const [students, setStudents] = useState([]);
  const [activeFilter, setActiveFilter] = useState('all');
  const [selectedId, setSelectedId] = useState(null);
  const [showPulse, setShowPulse] = useState(false);
  const [loading, setLoading] = useState(true);
  const [sourceCount, setSourceCount] = useState(12);
  const [error, setError] = useState('');
  const [toast, setToast] = useState('');

  const loadStudents = useCallback(async () => {
    try {
      setError('');
      const data = await request('/api/students/flagged');
      setStudents(data.students);
      setSourceCount(data.sourceCount);
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setLoading(false);
    }
  }, []);

  const initializeDemo = useCallback(async () => {
    try {
      await request('/api/demo/reset', { method: 'POST' });
      await loadStudents();
    } catch (requestError) {
      setError(requestError.message);
      setLoading(false);
    }
  }, [loadStudents]);

  useEffect(() => {
    initializeDemo();
  }, [initializeDemo]);

  useEffect(() => {
    if (!toast) return undefined;
    const timer = window.setTimeout(() => setToast(''), 3500);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const visibleStudents = useMemo(() => {
    if (activeFilter === 'silent') return students.filter((student) => student.riskType === 'Silent Strain');
    if (activeFilter === 'withdrawal') return students.filter((student) => student.riskType === 'Early Withdrawal');
    return students;
  }, [activeFilter, students]);

  const selectedStudent = students.find((student) => student.id === selectedId);
  const silentCount = students.filter((student) => student.riskType === 'Silent Strain').length;
  const withdrawalCount = students.filter((student) => student.riskType === 'Early Withdrawal').length;
  const today = new Intl.DateTimeFormat('en-US', { weekday: 'long', month: 'long', day: 'numeric' }).format(new Date());
  const todayShort = new Intl.DateTimeFormat('en-US', { weekday: 'long' }).format(new Date());

  const handlePulse = async (response) => {
    const result = await request('/api/signals/pulse', {
      method: 'POST',
      body: JSON.stringify({ studentId: 'riya-shah', response }),
    });
    await loadStudents();
    if (result.flagged) {
      setSelectedId('riya-shah');
      setToast('Riya is now at the top of your priority queue.');
    } else {
      setToast('Load check saved. Thank you for checking in.');
    }
    setShowPulse(false);
  };

  return (
    <div className="app-shell min-h-screen bg-ink text-cream">
      <aside className="sidebar">
        <a className="brand" href="#" aria-label="Haven home">
          <span className="brand-mark"><Heart size={19} strokeWidth={1.7} /></span>
          <span className="brand-name">haven<span>.</span></span>
        </a>
        <div className="workspace-label">ADVISOR WORKSPACE</div>
        <nav className="side-nav" aria-label="Main navigation">
          <a className="nav-item active" href="#queue"><Activity size={17} /> Priority queue <span className="nav-count">{students.length}</span></a>
          <a className="nav-item" href="#queue"><Users size={17} /> My students</a>
          <a className="nav-item" href="#queue"><HeartHandshake size={17} /> Outreach log</a>
        </nav>
        <div className="sidebar-note">
          <span className="note-icon"><ShieldCheck size={17} /></span>
          <p>Early support, not surveillance.</p>
          <span>Signals help you notice who may need a little more care.</span>
        </div>
        <div className="advisor-profile">
          <div className="advisor-avatar">AM</div>
          <div><strong>Alex Morgan</strong><span>Academic Advisor</span></div>
          <ChevronDown size={15} className="profile-chevron" />
        </div>
      </aside>

      <main className="main-content" id="queue">
        <header className="topbar">
          <div className="breadcrumb">Student success <ChevronRight size={14} /> <span>Overview</span></div>
          <div className="topbar-actions">
            <span className="today-label"><span className="online-dot" /> Today, {todayShort}</span>
            <button className="icon-button notification-button" aria-label="Notifications"><Bell size={17} /><i /></button>
            <button className="simulate-button" onClick={() => setShowPulse(true)}>
              <span className="simulate-heart"><Heart size={15} /></span>
              <span>Simulate Student Load Check</span>
            </button>
          </div>
        </header>

        <div className="page-content">
          <section className="welcome-row">
            <div>
              <div className="eyebrow"><span className="eyebrow-line" /> {today.toUpperCase()}</div>
              <h1>A little care goes<br className="mobile-break" /> a long way<span>.</span></h1>
              <p className="welcome-copy">Here’s where a thoughtful check-in could make all the difference.</p>
            </div>
            <div className="queue-summary">
              <div className="summary-icon"><HeartHandshake size={19} /></div>
              <div><strong>{students.length} students</strong><span>could use a check-in today</span></div>
              <span className="summary-divider" />
              <div className="summary-breakdown">
                <span><i className="dot dot-rose" /> {withdrawalCount} withdrawal</span>
                <span><i className="dot dot-amber" /> {silentCount} silent strain</span>
              </div>
            </div>
          </section>

          <section className="signal-banner" aria-label="Today's insight">
            <div className="banner-sparkle"><Sparkles size={19} /></div>
            <div className="banner-copy">
              <strong>Some of the hardest weeks look perfectly fine on paper.</strong>
              <span>Look beyond grades. A small, human check-in can open a door.</span>
            </div>
            <div className="banner-illustration" aria-hidden="true">
              <span className="sun-halo" /><span className="sun-core" /><span className="banner-leaf leaf-one" /><span className="banner-leaf leaf-two" />
            </div>
          </section>

          <section className="queue-section">
            <div className="section-heading">
              <div>
                <div className="eyebrow section-eyebrow">YOUR DAILY PRIORITY QUEUE</div>
                <h2>Students to check in on <span className="heading-count">{visibleStudents.length}</span></h2>
              </div>
              <button className="sort-button" onClick={loadStudents}><Clock3 size={15} /> Most urgent <ChevronDown size={14} /></button>
            </div>
            <div className="filter-row" role="tablist" aria-label="Filter students">
              {FILTERS.map((filter) => (
                <button
                  key={filter.id}
                  role="tab"
                  aria-selected={activeFilter === filter.id}
                  className={`filter-pill ${activeFilter === filter.id ? 'selected' : ''}`}
                  onClick={() => setActiveFilter(filter.id)}
                >
                  {filter.label}
                  {filter.id !== 'all' && <span className={`filter-count ${filter.id}`}>{filter.id === 'silent' ? silentCount : withdrawalCount}</span>}
                </button>
              ))}
            </div>
            {error && <div className="error-banner" role="alert">{error}<button onClick={loadStudents}>Try again</button></div>}
            {loading ? (
              <div className="loading-state"><LoaderCircle className="spin" size={23} /> Gathering today’s signals…</div>
            ) : visibleStudents.length ? (
              <div className="student-list">
                {visibleStudents.map((student, index) => (
                  <StudentCard key={student.id} student={student} index={index} onClick={() => setSelectedId(student.id)} />
                ))}
              </div>
            ) : (
              <div className="empty-state"><Heart size={20} /><strong>Nothing to worry about here.</strong><span>No students match this filter right now.</span></div>
            )}
            <div className="privacy-footnote"><ShieldCheck size={14} /> A signal is a reason to reach out, never a diagnosis.</div>
          </section>

          <footer className="page-footer"><span>HAVEN · EARLY SUPPORT, WITH CARE</span><span>Built for the moments that matter.</span></footer>
        </div>
      </main>

      {selectedStudent && (
        <StudentDrawer
          key={selectedStudent.id}
          student={selectedStudent}
          sourceCount={sourceCount}
          onClose={() => setSelectedId(null)}
          onSent={(updatedStudent) => {
            setStudents((current) => current.map((student) => student.id === updatedStudent.id ? updatedStudent : student));
            setToast('Check-in sent. A five-day follow-up is on your list.');
          }}
        />
      )}
      {showPulse && <PulseModal onClose={() => setShowPulse(false)} onSubmit={handlePulse} />}
      {toast && <div className="toast"><span><Check size={15} /></span>{toast}</div>}
    </div>
  );
}

function StudentCard({ student, index, onClick }) {
  const isSilent = student.riskType === 'Silent Strain';
  return (
    <button className="student-card" onClick={onClick} style={{ '--card-index': index }}>
      <div className={`student-avatar ${isSilent ? 'avatar-silent' : 'avatar-withdrawal'}`}>{initials(student.name)}</div>
      <div className="student-main">
        <div className="student-name-row">
          <strong>{student.name}</strong>
          <span className={`status-badge ${isSilent ? 'badge-silent' : 'badge-withdrawal'}`}>
            <i />{student.riskType}
          </span>
        </div>
        <div className="student-meta">{student.year} Year <span>·</span> {student.major}</div>
        {student.outreachState && <div className="outreach-state"><Check size={12} /> {student.outreachState}</div>}
      </div>
      <div className="student-reasons">
        {student.reasons.slice(0, 2).map((reason) => <span key={reason}><i />{reason}</span>)}
      </div>
      <div className={`student-arrow ${isSilent ? 'arrow-silent' : ''}`}><ChevronRight size={17} /></div>
    </button>
  );
}

function StudentDrawer({ student, sourceCount, onClose, onSent }) {
  const [draft, setDraft] = useState('');
  const [drafting, setDrafting] = useState(false);
  const [sending, setSending] = useState(false);
  const [actionError, setActionError] = useState('');
  const [draftReady, setDraftReady] = useState(false);
  const isSilent = student.riskType === 'Silent Strain';

  const makeDraft = async () => {
    setDrafting(true);
    setActionError('');
    try {
      const result = await request('/api/outreach/draft', {
        method: 'POST',
        body: JSON.stringify({ studentId: student.id }),
      });
      setDraft(result.message);
      setDraftReady(true);
    } catch (requestError) {
      setActionError(requestError.message);
    } finally {
      setDrafting(false);
    }
  };

  const sendCheckIn = async () => {
    if (!draft.trim()) {
      setActionError('Add a personal note before sending.');
      return;
    }
    setSending(true);
    setActionError('');
    try {
      const result = await request('/api/outreach/send', {
        method: 'POST',
        body: JSON.stringify({ studentId: student.id, message: draft.trim() }),
      });
      onSent(result.student);
    } catch (requestError) {
      setActionError(requestError.message);
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="drawer-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}>
      <aside className="detail-drawer" role="dialog" aria-modal="true" aria-labelledby="drawer-title">
        <div className="drawer-topline"><span>STUDENT SIGNALS</span><button className="close-button" onClick={onClose} aria-label="Close student details"><X size={19} /></button></div>
        <div className="drawer-student-heading">
          <div className={`student-avatar large ${isSilent ? 'avatar-silent' : 'avatar-withdrawal'}`}>{initials(student.name)}</div>
          <div>
            <h2 id="drawer-title">{student.name}</h2>
            <span>{student.year} Year · {student.major}</span>
          </div>
        </div>
        <div className={`detail-status ${isSilent ? 'badge-silent' : 'badge-withdrawal'}`}><i />{student.riskType}</div>
        <p className="drawer-intro">{student.summary}</p>

        <div className="signal-insight">
          <Sparkles size={16} />
          <div><strong>Why this student surfaced</strong><span>{student.explanation}</span></div>
        </div>

        <section className="timeline-section">
          <div className="drawer-section-title"><span>UNIFIED SIGNAL TIMELINE · {sourceCount} CAMPUS SYSTEMS</span><span>LAST 30 DAYS</span></div>
          <div className="timeline">
            {student.timeline.map((event) => (
              <div className="timeline-item" key={`${event.date}-${event.title}`}>
                <div className={`timeline-marker ${event.tone || ''}`}>{event.icon === 'moon' ? <Moon size={13} /> : event.icon === 'book' ? <BookOpen size={13} /> : event.icon === 'pulse' ? <Heart size={13} /> : event.icon === 'outreach' ? <MessageCircle size={13} /> : <Activity size={13} />}</div>
                <div className="timeline-copy"><span className="timeline-date">{event.date} <i>·</i> {event.department}</span><strong>{event.title}</strong><p>{event.detail}</p></div>
              </div>
            ))}
          </div>
        </section>

        <section className="outreach-section">
          <div className="outreach-heading"><div className="outreach-sparkle"><Sparkles size={15} /></div><div><strong>AI-drafted check-in</strong><span>Warm, personal, and easy to make your own.</span></div></div>
          {student.outreachState ? (
            <div className="sent-confirmation"><Check size={16} /><div><strong>{student.outreachState}</strong><span>Your message is in the timeline above.</span></div></div>
          ) : (
            <>
              <textarea
                className="draft-textarea"
                placeholder={draftReady ? '' : 'Create a gentle, personal check-in based on these signals…'}
                value={draft}
                onChange={(event) => setDraft(event.target.value)}
                aria-label="Editable check-in message"
              />
              {actionError && <p className="action-error" role="alert">{actionError}</p>}
              <div className="outreach-actions">
                <button className="draft-button" onClick={makeDraft} disabled={drafting || sending}>
                  {drafting ? <LoaderCircle size={15} className="spin" /> : <Sparkles size={15} />}
                  {draft ? 'Regenerate draft' : 'Draft a check-in'}
                </button>
                <button className="send-button" onClick={sendCheckIn} disabled={sending || drafting}>
                  {sending ? <LoaderCircle size={15} className="spin" /> : <Send size={14} />}
                  Send Check-In
                </button>
              </div>
            </>
          )}
        </section>
        <div className="drawer-privacy"><ShieldCheck size={14} /> Handle with care. These signals are private and for support only.</div>
      </aside>
    </div>
  );
}

function PulseModal({ onClose, onSubmit }) {
  const [selected, setSelected] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const submit = async () => {
    if (!selected) return;
    setSubmitting(true);
    setError('');
    try {
      await onSubmit(selected);
    } catch (submitError) {
      setError(submitError.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget && !submitting) onClose(); }}>
      <div className="pulse-modal" role="dialog" aria-modal="true" aria-labelledby="pulse-title">
        <button className="close-button modal-close" onClick={onClose} aria-label="Close load check"><X size={18} /></button>
        <div className="pulse-icon"><Heart size={20} /></div>
        <div className="eyebrow pulse-eyebrow">A ONE-TAP LOAD CHECK</div>
        <h2 id="pulse-title">How heavy did<br />this week feel?</h2>
        <p className="pulse-subtitle">A small check-in for a student who usually has it all together.</p>
        <div className="pulse-student"><div className="student-avatar avatar-silent">RS</div><div><strong>Riya S.</strong><span>3rd Year · Computer Science</span></div><div className="riya-stats"><span>94%</span><small>attendance</small></div></div>
        <div className="pulse-options">
          {LOAD_OPTIONS.map((option) => (
            <button key={option.label} className={`pulse-option ${selected === option.label ? 'chosen' : ''} ${option.tone}`} onClick={() => setSelected(option.label)}>
              <span className="option-symbol">{option.icon}</span><span>{option.label}</span>{selected === option.label && <Check size={15} />}
            </button>
          ))}
        </div>
        {error && <p className="action-error" role="alert">{error}</p>}
        <button className="pulse-submit" disabled={!selected || submitting} onClick={submit}>
          {submitting ? <LoaderCircle className="spin" size={16} /> : <Heart size={16} />}
          Save load check
        </button>
        <p className="pulse-fineprint">This is a demo. Your response is used only to offer a supportive check-in.</p>
      </div>
    </div>
  );
}

export default App;
