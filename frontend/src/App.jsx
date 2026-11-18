import { useEffect, useState } from 'react'
import {
    ArrowRight,
    BookOpen,
    Check,
    ChartNoAxesColumnIncreasing,
    CircleHelp,
    Clock3,
    FileQuestion,
    LayoutDashboard,
    Plus,
    Sparkles,
    Users,
    X
} from 'lucide-react'
import { assignQuiz, createQuiz, getAllQuizzes, getGroupsByTeacher } from './api.js'

const teacherId = 1

const courseFixtures = [
    { courseId: 1, section: 1, name: 'Introduction to Biology · Section 1', shortName: 'Biology · Section 1' },
    { courseId: 1, section: 2, name: 'Introduction to Biology · Section 2', shortName: 'Biology · Section 2' },
    { courseId: 2, section: 1, name: 'World History · Section 1', shortName: 'History · Section 1' },
    { courseId: 3, section: 1, name: 'Computer Science Fundamentals · Section 1', shortName: 'Computer Science · Section 1' }
]

const demoQuestions = [
    {
        prompt: 'Which structure is the primary site of cellular respiration?',
        choices: ['Ribosome', 'Mitochondrion', 'Golgi apparatus', 'Lysosome'],
        answer: 1,
        hint: 'Think of the organelle often called the cell’s power source.'
    },
    {
        prompt: 'Which molecule carries genetic instructions in most living cells?',
        choices: ['ATP', 'Glucose', 'DNA', 'Chlorophyll'],
        answer: 2,
        hint: 'Its double-helix structure stores inherited information.'
    },
    {
        prompt: 'What is the main function of a cell membrane?',
        choices: ['Produce proteins', 'Control what enters and leaves', 'Store genetic material', 'Release energy from food'],
        answer: 1,
        hint: 'This flexible boundary is selectively permeable.'
    }
]

const teacherNavigation = [
    { id: 'overview', label: 'Overview', icon: LayoutDashboard },
    { id: 'groups', label: 'Groups', icon: Users },
    { id: 'quizzes', label: 'Quizzes', icon: FileQuestion },
    { id: 'scores', label: 'Scores', icon: ChartNoAxesColumnIncreasing }
]

function normalizeQuizzes(rows) {
    const quizzesById = new Map()

    for (const row of rows) {
        let quiz = quizzesById.get(row.quiz_id)
        if (!quiz) {
            quiz = {
                quizId: row.quiz_id,
                title: row.quiz_name,
                questions: [],
                assignedClasses: [],
                status: 'Available'
            }
            quizzesById.set(row.quiz_id, quiz)
        }

        let question = quiz.questions.find(item => item.questionId === row.question_id)
        if (!question) {
            question = { questionId: row.question_id, questionText: row.question_text, choices: [] }
            quiz.questions.push(question)
        }
        question.choices.push({ answerText: row.answer_text, isCorrect: Boolean(row.isCorrect) })
    }

    return [...quizzesById.values()]
}

function getQuestionCount(quiz) {
    return Array.isArray(quiz.questions) ? quiz.questions.length : quiz.questions
}

function Button({ children, variant = 'outline', className = '', ...props }) {
    return <button className={`button button-${variant} ${className}`} {...props}>{children}</button>
}

function SectionTitle({ title, description, action }) {
    return <div className="section-title">
        <div><h2>{title}</h2>{description && <p>{description}</p>}</div>
        {action}
    </div>
}

function Modal({ title, subtitle, onClose, children }) {
    return <div className="modal-backdrop" onMouseDown={event => event.target === event.currentTarget && onClose()}>
        <section className="modal" role="dialog" aria-modal="true" aria-labelledby="modal-title">
            <header className="modal-heading">
                <div><h2 id="modal-title">{title}</h2><p>{subtitle}</p></div>
                <button className="icon-button" onClick={onClose} aria-label="Close dialog"><X size={17} /></button>
            </header>
            {children}
        </section>
    </div>
}

function CourseChoices({ courses, selected, onChange }) {
    return <div className="course-choices">
        {courses.map(course => {
            const key = `${course.courseId}:${course.section}`
            return <label className="course-choice" key={key}>
                <input type="checkbox" checked={selected.includes(key)} onChange={() => onChange(key)} />
                <span>{course.name}<small>Course {course.courseId} · Section {course.section}</small></span>
            </label>
        })}
    </div>
}

function emptyQuestion() {
    return { questionText: '', answerIndex: 0, choices: ['', '', '', ''] }
}

function QuizEditor({ courses, onClose, onCreated, notify }) {
    const [title, setTitle] = useState('')
    const [questions, setQuestions] = useState([emptyQuestion()])
    const [selectedCourses, setSelectedCourses] = useState([])
    const [saving, setSaving] = useState(false)

    function toggleCourse(key) {
        setSelectedCourses(current => current.includes(key) ? current.filter(item => item !== key) : [...current, key])
    }

    function updateQuestion(questionIndex, key, value) {
        setQuestions(current => current.map((question, index) => index === questionIndex ? { ...question, [key]: value } : question))
    }

    function updateChoice(questionIndex, choiceIndex, value) {
        setQuestions(current => current.map((question, index) => index === questionIndex
            ? { ...question, choices: question.choices.map((choice, currentChoice) => currentChoice === choiceIndex ? value : choice) }
            : question))
    }

    async function submit(event) {
        event.preventDefault()
        if (questions.some(question => !question.questionText.trim() || question.choices.some(choice => !choice.trim()))) {
            notify('Add a question and all four answer choices before creating the quiz.')
            return
        }
        setSaving(true)
        let createdQuiz
        try {
            const payload = {
                quizName: title.trim(),
                questions: questions.map(question => ({
                    questionText: question.questionText.trim(),
                    choices: question.choices.map((answerText, index) => ({ answerText: answerText.trim(), isCorrect: index === question.answerIndex }))
                }))
            }
            createdQuiz = await createQuiz(payload)
        } catch (error) {
            notify(error.message)
            setSaving(false)
            return
        }

        const assignedClasses = []
        try {
            for (const key of selectedCourses) {
                const course = courses.find(item => `${item.courseId}:${item.section}` === key)
                await assignQuiz({ quizId: createdQuiz.quizId, classId: course.courseId, section: course.section })
                assignedClasses.push(course)
            }
            onCreated({ quizId: createdQuiz.quizId, title: title.trim(), questions: questions.length, assignedClasses })
            notify(assignedClasses.length ? 'Quiz created and assigned.' : 'Quiz created as a draft.')
        } catch (error) {
            onCreated({ quizId: createdQuiz.quizId, title: title.trim(), questions: questions.length, assignedClasses })
            notify(`Quiz created, but assignment stopped: ${error.message}`)
        }
    }

    return <Modal title="Create a quiz" subtitle="Write the questions, then choose which class sections receive it." onClose={onClose}>
        <form onSubmit={submit}>
            <label className="field-label" htmlFor="quiz-title">Quiz title</label>
            <input className="text-input" id="quiz-title" value={title} onChange={event => setTitle(event.target.value)} maxLength={100} required placeholder="e.g. Cell structure check-in" />
            <div className="editor-section-heading"><div><h3>Questions</h3><p>Select the correct answer for each question.</p></div><span>{questions.length} added</span></div>
            <div className="question-editor-list">
                {questions.map((question, questionIndex) => <fieldset className="question-editor" key={questionIndex}>
                    <legend>Question {questionIndex + 1}</legend>
                    <label className="field-label" htmlFor={`question-${questionIndex}`}>Prompt</label>
                    <textarea className="text-input" id={`question-${questionIndex}`} value={question.questionText} maxLength={300} required onChange={event => updateQuestion(questionIndex, 'questionText', event.target.value)} placeholder="Write your question" />
                    <div className="choice-heading">Answer choices <span>Choose one correct answer</span></div>
                    {question.choices.map((choice, choiceIndex) => <label className="choice-input" key={choiceIndex}>
                        <input type="radio" name={`correct-${questionIndex}`} checked={question.answerIndex === choiceIndex} onChange={() => updateQuestion(questionIndex, 'answerIndex', choiceIndex)} aria-label={`Mark choice ${choiceIndex + 1} correct`} />
                        <span>{String.fromCharCode(65 + choiceIndex)}</span>
                        <input className="text-input" value={choice} maxLength={300} required onChange={event => updateChoice(questionIndex, choiceIndex, event.target.value)} placeholder={`Answer ${choiceIndex + 1}`} />
                    </label>)}
                    {questions.length > 1 && <button className="text-button remove-question" type="button" onClick={() => setQuestions(current => current.filter((_, index) => index !== questionIndex))}>Remove question</button>}
                </fieldset>)}
            </div>
            <Button type="button" onClick={() => setQuestions(current => [...current, emptyQuestion()])}><Plus size={15} /> Add question</Button>
            <div className="editor-section-heading"><div><h3>Assign to sections</h3><p>Leave blank to save this quiz as a draft.</p></div></div>
            <CourseChoices courses={courses} selected={selectedCourses} onChange={toggleCourse} />
            <div className="modal-actions"><Button type="button" onClick={onClose}>Cancel</Button><Button type="submit" variant="primary" disabled={saving}>{saving ? 'Creating…' : 'Create quiz'}</Button></div>
        </form>
    </Modal>
}

function AssignmentEditor({ quiz, courses, onClose, onAssign, notify }) {
    const [selected, setSelected] = useState([])
    const [saving, setSaving] = useState(false)

    function toggleCourse(key) {
        setSelected(current => current.includes(key) ? current.filter(item => item !== key) : [...current, key])
    }

    async function submit(event) {
        event.preventDefault()
        if (!selected.length) {
            notify('Choose at least one class section.')
            return
        }
        setSaving(true)
        const completed = []
        try {
            for (const key of selected) {
                const course = courses.find(item => `${item.courseId}:${item.section}` === key)
                await assignQuiz({ quizId: quiz.quizId, classId: course.courseId, section: course.section })
                completed.push(course)
            }
            onAssign(quiz.quizId, completed)
            notify('Quiz assigned to selected sections.')
        } catch (error) {
            onAssign(quiz.quizId, completed)
            notify(`Assignment stopped: ${error.message}`)
        }
    }

    return <Modal title="Assign quiz" subtitle={`Choose the class sections that should receive “${quiz.title}”.`} onClose={onClose}>
        <form onSubmit={submit}>
            <p className="todo-hint">Each assignment sends the quiz to every group in that course section.</p>
            <CourseChoices courses={courses} selected={selected} onChange={toggleCourse} />
            <div className="modal-actions"><Button type="button" onClick={onClose}>Cancel</Button><Button type="submit" variant="primary" disabled={saving}>{saving ? 'Assigning…' : 'Assign quiz'}</Button></div>
        </form>
    </Modal>
}

function App() {
    const [role, setRole] = useState('teacher')
    const [view, setView] = useState('overview')
    const [quizzes, setQuizzes] = useState([])
    const [quizLoading, setQuizLoading] = useState(true)
    const [quizLoadError, setQuizLoadError] = useState('')
    const [groups, setGroups] = useState([])
    const [groupLoading, setGroupLoading] = useState(true)
    const [groupLoadError, setGroupLoadError] = useState('')
    const [modal, setModal] = useState(null)
    const [notice, setNotice] = useState('')
    const [questionIndex, setQuestionIndex] = useState(0)
    const [score, setScore] = useState(0)
    const [wrongChoice, setWrongChoice] = useState(null)
    const [completed, setCompleted] = useState(false)

    useEffect(() => {
        let active = true
        getAllQuizzes()
            .then(rows => {
                if (active) setQuizzes(normalizeQuizzes(rows))
            })
            .catch(error => {
                if (active) setQuizLoadError(error.message)
            })
            .finally(() => {
                if (active) setQuizLoading(false)
            })

        return () => { active = false }
    }, [])

    useEffect(() => {
        let active = true
        getGroupsByTeacher(teacherId)
            .then(rows => {
                if (active) setGroups(rows.map(group => ({
                    groupId: group.group_id,
                    name: group.group_name,
                    className: `${group.course_title} · Section ${group.section}`
                })))
            })
            .catch(error => {
                if (active) setGroupLoadError(error.message)
            })
            .finally(() => {
                if (active) setGroupLoading(false)
            })

        return () => { active = false }
    }, [])

    function notify(message) {
        setNotice(message)
        window.clearTimeout(notify.timer)
        notify.timer = window.setTimeout(() => setNotice(''), 3500)
    }

    function changeRole(nextRole) {
        setRole(nextRole)
        setView(nextRole === 'teacher' ? 'overview' : 'student-home')
    }

    function startQuiz() {
        setQuestionIndex(0)
        setScore(0)
        setWrongChoice(null)
        setCompleted(false)
        setView('taking-quiz')
    }

    function chooseAnswer(index) {
        if (wrongChoice === 'correct') return
        setScore(current => current + 1)
        setWrongChoice(index === demoQuestions[questionIndex].answer ? 'correct' : index)
    }

    function nextQuestion() {
        if (questionIndex === demoQuestions.length - 1) setCompleted(true)
        else setQuestionIndex(current => current + 1)
        setWrongChoice(null)
    }

    function handleCreated(quiz) {
        setQuizzes(current => [{ ...quiz, status: quiz.assignedClasses.length ? 'Assigned' : 'Draft' }, ...current])
        setModal(null)
        setView('quizzes')
    }

    function handleAssigned(quizId, courses) {
        setQuizzes(current => current.map(quiz => quiz.quizId === quizId
            ? { ...quiz, status: 'Assigned', assignedClasses: [...(quiz.assignedClasses || []), ...courses] }
            : quiz))
        setModal(null)
    }

    const isStudent = role === 'student'
    const navigation = isStudent ? [{ id: 'student-home', label: 'My quizzes', icon: BookOpen }] : teacherNavigation

    return <div className="app-shell">
        <header className="topbar">
            <a className="brand" href="#home" onClick={event => { event.preventDefault(); setView(isStudent ? 'student-home' : 'overview') }}>
                <span className="brand-mark"><Sparkles size={19} strokeWidth={2.2} /></span>
                <span className="brand-name">Lottery<span>Game</span></span>
            </a>
            <div className="topbar-right">
                <div className="role-switch" role="group" aria-label="Preview role">
                    <button aria-pressed={!isStudent} onClick={() => changeRole('teacher')}>Teacher</button>
                    <button aria-pressed={isStudent} onClick={() => changeRole('student')}>Student</button>
                </div>
                <div className="profile"><span className={`avatar ${isStudent ? 'avatar-student' : ''}`}>{isStudent ? 'JL' : 'AM'}</span><span className="profile-copy"><strong>{isStudent ? 'Jordan Lee' : 'Dr. Avery Morgan'}</strong><small>{isStudent ? 'Student account' : 'Teacher account'}</small></span></div>
            </div>
        </header>

        <div className="workspace">
            <aside className="sidebar">
                <div className="side-label">{isStudent ? 'Student' : 'Workspace'}</div>
                <nav className="nav-list" aria-label="Main navigation">
                    {navigation.map(({ id, label, icon: Icon }) => <button key={id} className={`nav-button ${view === id ? 'active' : ''}`} onClick={() => setView(id)} aria-current={view === id ? 'page' : undefined}><Icon size={17} strokeWidth={1.8} /><span>{label}</span></button>)}
                </nav>
                {!isStudent && <div className="sidebar-current"><div className="side-label">Seed courses</div><div><span className="current-mark">01</span><span><strong>Biology</strong><small>2 sections · fixture data</small></span></div></div>}
            </aside>

            <main className="main" key={`${role}-${view}`}>
                {!isStudent && view === 'overview' && <TeacherOverview quizzes={quizzes} quizLoading={quizLoading} quizLoadError={quizLoadError} groups={groups} groupLoading={groupLoading} groupLoadError={groupLoadError} onCreate={() => setModal({ type: 'create' })} onNavigate={setView} />}
                {!isStudent && view === 'groups' && <GroupsView groups={groups} loading={groupLoading} error={groupLoadError} />}
                {!isStudent && view === 'quizzes' && <QuizzesView quizzes={quizzes} quizLoading={quizLoading} quizLoadError={quizLoadError} onCreate={() => setModal({ type: 'create' })} onAssign={quiz => setModal({ type: 'assign', quiz })} onView={quiz => setModal({ type: 'view', quiz })} />}
                {!isStudent && view === 'scores' && <ScoresView groups={groups} />}
                {isStudent && view === 'student-home' && <StudentHome completed={completed} onStart={startQuiz} />}
                {isStudent && view === 'taking-quiz' && (completed
                    ? <ResultView score={score} onBack={() => setView('student-home')} />
                    : <QuizView question={demoQuestions[questionIndex]} questionIndex={questionIndex} score={score} wrongChoice={wrongChoice} onAnswer={chooseAnswer} onNext={nextQuestion} />)}
            </main>
        </div>

        {modal?.type === 'create' && <QuizEditor courses={courseFixtures} onClose={() => setModal(null)} onCreated={handleCreated} notify={notify} />}
        {modal?.type === 'assign' && <AssignmentEditor quiz={modal.quiz} courses={courseFixtures} onClose={() => setModal(null)} onAssign={handleAssigned} notify={notify} />}
        {modal?.type === 'view' && <QuizDetails quiz={modal.quiz} onClose={() => setModal(null)} onAssign={quiz => setModal({ type: 'assign', quiz })} />}
        {notice && <div className="notice" role="status">{notice}</div>}
    </div>
}

function PageHeading({ eyebrow, title, description, action }) {
    return <div className="page-heading"><div><div className="eyebrow">{eyebrow}</div><h1>{title}</h1><p>{description}</p></div>{action}</div>
}

function TeacherOverview({ quizzes, quizLoading, quizLoadError, groups, groupLoading, groupLoadError, onCreate, onNavigate }) {
    return <div className="content-wrap">
        <PageHeading eyebrow="Teacher workspace" title="Good morning, Dr. Morgan" description="Your courses and scratch-off quizzes at a glance." action={<Button variant="primary" onClick={onCreate}><Plus size={16} /> Create quiz</Button>} />
        <div className="stats-grid">
            <Stat icon={Users} value={groups.length} label="Groups" tone="green" />
            <Stat icon={FileQuestion} value={quizzes.length} label="Quizzes in library" tone="gold" />
            <Stat icon={ChartNoAxesColumnIncreasing} value="—" label="Group completion" tone="blue" />
        </div>
        <section className="section-block">
            <SectionTitle title="Recent quizzes" description="Quiz titles and questions are loaded from the database." action={<button className="text-button" onClick={() => onNavigate('quizzes')}>All quizzes <ArrowRight size={14} /></button>} />
            <div className="table-wrap"><table><thead><tr><th>Quiz</th><th>Assigned sections</th><th>Status</th></tr></thead><tbody>
                {quizzes.slice(0, 4).map(quiz => <tr key={quiz.quizId}><td><div className="table-title"><span className="quiz-icon"><FileQuestion size={16} /></span><span><strong>{quiz.title}</strong><small>{getQuestionCount(quiz)} questions</small></span></div></td><td>{quiz.assignedClasses?.map(course => course.shortName).join(', ') || '—'}</td><td><Status>{quiz.status}</Status></td></tr>)}
                {quizLoading && <tr><td colSpan="3" className="empty-row">Loading quizzes…</td></tr>}
                {!quizLoading && quizLoadError && <tr><td colSpan="3" className="empty-row">{quizLoadError}</td></tr>}
                {!quizLoading && !quizLoadError && !quizzes.length && <tr><td colSpan="3" className="empty-row">No quizzes yet. Create the first one.</td></tr>}
            </tbody></table></div>
        </section>
        <section className="section-block">
            <SectionTitle title="Your groups" description="Groups assigned to your courses." action={<button className="text-button" onClick={() => onNavigate('groups')}>All groups <ArrowRight size={14} /></button>} />
            <div className="group-preview-grid">
                {groups.slice(0, 4).map((group, index) => <GroupLine group={group} index={index} key={group.groupId} />)}
                {groupLoading && <p className="empty-row">Loading groups…</p>}
                {!groupLoading && groupLoadError && <p className="empty-row">{groupLoadError}</p>}
                {!groupLoading && !groupLoadError && !groups.length && <p className="empty-row">No groups found for this teacher.</p>}
            </div>
        </section>
    </div>
}

function Stat({ icon: Icon, value, label, tone }) {
    return <div className="stat"><span className={`stat-icon ${tone}`}><Icon size={17} /></span><span><strong>{value}</strong><small>{label}</small></span></div>
}

function GroupLine({ group, index }) {
    return <div className="group-line"><span className={`group-mark shade-${index % 3}`}>{group.name.slice(-1)}</span><span className="group-line-copy"><strong>{group.name}</strong><small>{group.className}</small></span><ArrowRight size={15} className="subtle-arrow" /></div>
}

function GroupsView({ groups, loading, error }) {
    return <div className="content-wrap">
        <PageHeading eyebrow="Class management" title="Groups" description="Groups assigned to your courses." />
        <div className="group-list">
            {groups.map((group, index) => <GroupLine group={group} index={index} key={group.groupId} />)}
            {loading && <p className="empty-row">Loading groups…</p>}
            {!loading && error && <p className="empty-row">{error}</p>}
            {!loading && !error && !groups.length && <p className="empty-row">No groups found for this teacher.</p>}
        </div>
    </div>
}

function QuizzesView({ quizzes, quizLoading, quizLoadError, onCreate, onAssign, onView }) {
    return <div className="content-wrap">
        <PageHeading eyebrow="Quiz library" title="Quizzes" description="Create multiple-choice quizzes and assign them to one or more course sections." action={<Button variant="primary" onClick={onCreate}><Plus size={16} /> Create quiz</Button>} />
        <div className="quiz-list">
            <div className="quiz-list-header"><span>Quiz</span><span>Assigned sections</span><span>Status</span><span></span></div>
            {quizzes.map(quiz => <div className="quiz-row" key={quiz.quizId}>
                <button className="table-title quiz-title-button" onClick={() => onView(quiz)}>
                    <span className="quiz-icon"><FileQuestion size={16} /></span>
                    <span><strong>{quiz.title}</strong><small>{getQuestionCount(quiz)} questions · ID {quiz.quizId}</small></span>
                </button>
                <span className="quiz-class-list">{quiz.assignedClasses?.map(course => course.shortName).join(', ') || '—'}</span>
                <Status>{quiz.status}</Status>
                <div className="quiz-row-actions">
                    <Button className="row-action" onClick={() => onView(quiz)}>View</Button>
                    {quiz.status !== 'Assigned' ? <Button className="row-action" onClick={() => onAssign(quiz)}>Assign</Button> : <span className="assignment-locked">—</span>}
                </div>
            </div>)}
            {quizLoading && <div className="empty-row">Loading quizzes…</div>}
            {!quizLoading && quizLoadError && <div className="empty-row">{quizLoadError}</div>}
            {!quizLoading && !quizLoadError && !quizzes.length && <div className="empty-row">No quizzes in the library yet.</div>}
        </div>
        <p className="data-todo"><CircleHelp size={15} /> Assignment status and section details are not included in the quiz-list response.</p>
    </div>
}

function QuizDetails({ quiz, onClose, onAssign }) {
    return <Modal title={quiz.title} subtitle={`Quiz ID ${quiz.quizId} · ${getQuestionCount(quiz)} questions`} onClose={onClose}>
        <div className="quiz-details-list">
            {Array.isArray(quiz.questions) ? quiz.questions.map((question, questionIndex) => <section className="quiz-detail-question" key={question.questionId ?? questionIndex}>
                <div className="quiz-detail-heading"><span>Question {questionIndex + 1}</span></div>
                <h3>{question.questionText}</h3>
                <div className="quiz-detail-choices">
                    {question.choices.map((choice, choiceIndex) => <div className={`quiz-detail-choice ${choice.isCorrect ? 'correct-choice' : ''}`} key={`${question.questionId ?? questionIndex}-${choiceIndex}`}>
                        <span>{String.fromCharCode(65 + choiceIndex)}</span>
                        <p>{choice.answerText}</p>
                        {choice.isCorrect && <small>Correct</small>}
                    </div>)}
                </div>
            </section>) : <p className="empty-row">No question details available.</p>}
        </div>
        <div className="modal-actions">
            <Button type="button" onClick={onClose}>Close</Button>
            {quiz.status !== 'Assigned' && <Button type="button" variant="primary" onClick={() => onAssign(quiz)}>Assign quiz</Button>}
        </div>
    </Modal>
}

function Status({ children }) {
    return <span className={`status ${children === 'Draft' ? 'draft' : ''}`}><span />{children}</span>
}

function ScoresView({ groups }) {
    return <div className="content-wrap">
        <PageHeading eyebrow="Results" title="Group scores" description="Completion and score summaries will appear here when the results API is available." />
        <SectionTitle title="Performance by group" description="Scores count every answer selected; a lower score means fewer tries were needed." />
        <div className="score-table">
            <div className="score-header"><span>Group</span><span>Average score</span><span>Completed</span><span>Best score</span></div>
            {groups.slice(0, 6).map((group, index) => <div className="score-row" key={group.groupId}>
                <span><strong>{group.name}</strong><small>{group.className}</small></span><span className="score-placeholder">TODO</span><span className="score-placeholder">TODO</span><span className="score-placeholder">TODO</span>
            </div>)}
        </div>
        <p className="data-todo"><CircleHelp size={15} /> TODO: Add score, completion, and student-result read endpoints.</p>
    </div>
}

function StudentHome({ completed, onStart }) {
    return <div className="content-wrap student-content">
        <section className="student-banner"><div><div className="eyebrow">Your classroom</div><h1>Ready when you are, Jordan.</h1><p>Start your assigned scratch-off quiz and keep working until you reveal the right answer.</p></div><span className="class-tag"><Users size={16} /> Introduction to Biology</span></section>
        <SectionTitle title="Assigned to you" description="Assignment information shown here is a local example." action={<Status>1 active</Status>} />
        <div className="student-assignment"><span className="quiz-icon"><FileQuestion size={17} /></span><div className="assignment-copy"><h3>Cell Structure Check-in</h3><p>3 questions · Multiple choice · Scratch-off</p><div className="progress-track"><span style={{ width: completed ? '100%' : '0%' }} /></div></div><div className="due-copy"><strong>{completed ? 'Completed' : 'Due today'}</strong><small>{completed ? 'Score available' : '3:00 PM'}</small></div><Button variant="primary" onClick={onStart}>{completed ? 'Try demo again' : 'Start quiz'} <ArrowRight size={15} /></Button></div>
        <section className="scoring-note"><span><Sparkles size={17} /></span><div><strong>How scoring works</strong><p>Every answer you select adds one point, whether it is right or wrong. The goal is the lowest score, so take your time and scratch off each answer.</p></div></section>
        <p className="data-todo"><CircleHelp size={15} /> TODO: Add student identity, assigned-quiz, and progress read endpoints.</p>
    </div>
}

function QuizView({ question, questionIndex, score, wrongChoice, onAnswer, onNext }) {
    return <div className="quiz-stage">
        <div className="quiz-topline"><span>Introduction to Biology <i>/</i> Cell Structure Check-in</span><span className="quiz-score">Score so far <strong>{score}</strong></span></div>
        <div className="progress-track quiz-progress"><span style={{ width: `${Math.round(questionIndex / demoQuestions.length * 100)}%` }} /></div>
        <section className="question-card">
            <div className="question-index">Question {questionIndex + 1} of {demoQuestions.length}</div>
            <h1>{question.prompt}</h1>
            <div className="answer-list">{question.choices.map((choice, index) => {
                const isWrong = wrongChoice === index
                const isCorrect = wrongChoice === 'correct' && index === question.answer
                return <button key={choice} className={`answer-option ${isWrong ? 'wrong' : ''} ${isCorrect ? 'correct' : ''}`} disabled={wrongChoice === 'correct'} onClick={() => onAnswer(index)}><span className="answer-letter">{String.fromCharCode(65 + index)}</span>{choice}</button>
            })}</div>
            <p className={`answer-feedback ${wrongChoice === 'correct' ? 'success' : ''}`} aria-live="polite">{wrongChoice === 'correct' ? 'That’s right. Nice work.' : wrongChoice !== null ? question.hint : 'Choose an answer to reveal whether it is correct.'}</p>
            <div className="quiz-foot"><span>Every pick counts as one point. <strong>Lowest score wins.</strong></span>{wrongChoice === 'correct' && <Button variant="primary" onClick={onNext}>{questionIndex === demoQuestions.length - 1 ? 'See my score' : 'Next question'} <ArrowRight size={15} /></Button>}</div>
        </section>
        <p className="data-todo"><CircleHelp size={15} /> TODO: Load the assigned quiz and save attempts through quiz-taking endpoints.</p>
    </div>
}

function ResultView({ score, onBack }) {
    return <section className="result-panel"><span className="result-mark"><Check size={23} /></span><div className="eyebrow">Quiz complete</div><h1>You found every answer.</h1><p>Cell Structure Check-in · Introduction to Biology</p><div className="result-score"><strong>{score}</strong><span>points total</span></div><div className="result-breakdown"><div><strong>{demoQuestions.length}</strong>Questions</div><div><strong>{score}</strong>Total tries</div><div><strong>{(score / demoQuestions.length).toFixed(1)}</strong>Tries per question</div></div><p className="result-note">Your score includes every answer you selected, including incorrect tries. The goal is the lowest score.</p><Button onClick={onBack}>Back to my quizzes</Button></section>
}

export default App