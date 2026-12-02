import {
    ArrowLeft,
    ArrowRight,
    ChartNoAxesColumnIncreasing,
    CircleHelp,
    FileQuestion,
    GripVertical,
    Pencil,
    Plus,
    Users,
    Trash2
} from 'lucide-react'
import { useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { Button, GroupLine, PageHeading, SectionTitle, Status, getQuestionCount } from '../components/shared.jsx'

function Stat({ icon: Icon, value, label, tone }) {
    return <div className="stat"><span className={`stat-icon ${tone}`}><Icon size={17} /></span><span><strong>{value}</strong><small>{label}</small></span></div>
}

export function TeacherOverviewPage({ quizzes, quizLoading, quizLoadError, groups, groupLoading, groupLoadError, onCreate, onNavigate }) {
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

export function GroupsPage({ groups, loading, error, onCreateGroup, onMoveStudent }) {
    const [selectedCourseKey, setSelectedCourseKey] = useState('')
    const [draggedStudent, setDraggedStudent] = useState(null)
    const [movingStudentId, setMovingStudentId] = useState(null)
    const courseSections = [...new Map(groups.map(group => {
        const key = `${group.courseId}:${group.section}`
        return [key, { key, label: group.className }]
    })).values()]
    const activeCourseKey = courseSections.some(course => course.key === selectedCourseKey)
        ? selectedCourseKey
        : courseSections[0]?.key || ''
    const courseGroups = groups.filter(group => `${group.courseId}:${group.section}` === activeCourseKey)

    async function moveStudent(studentId, sourceGroupId, destinationGroupId) {
        if (!destinationGroupId || Number(destinationGroupId) === sourceGroupId || movingStudentId !== null) return
        setMovingStudentId(studentId)
        try {
            await onMoveStudent({ studentId, sourceGroupId, destinationGroupId: Number(destinationGroupId) })
        } finally {
            setMovingStudentId(null)
            setDraggedStudent(null)
        }
    }

    function handleDrop(event, destinationGroupId) {
        event.preventDefault()
        const transferData = event.dataTransfer.getData('application/json')
        let student = draggedStudent
        if (transferData) {
            try { student = JSON.parse(transferData) } catch { student = null }
        }
        if (student) moveStudent(student.studentId, student.sourceGroupId, destinationGroupId)
    }

    return <div className="content-wrap">
        <PageHeading eyebrow="Class management" title="Groups" description="Choose a course section, then move students between groups." action={<Button variant="primary" onClick={onCreateGroup}><Plus size={16} /> Create group</Button>} />
        {loading && <p className="empty-row">Loading groups…</p>}
        {!loading && error && <p className="empty-row">{error}</p>}
        {!loading && !error && !groups.length && <p className="empty-row">No groups found for this teacher.</p>}
        {!loading && !error && Boolean(groups.length) && <>
            <div className="group-board-toolbar">
                <label className="field-label" htmlFor="group-course-filter">Course section</label>
                <select className="text-input" id="group-course-filter" value={activeCourseKey} onChange={event => setSelectedCourseKey(event.target.value)}>
                    {courseSections.map(course => <option key={course.key} value={course.key}>{course.label}</option>)}
                </select>
            </div>
            <div className="group-board">
                {courseGroups.map((group, index) => <section className="group-board-column" key={group.groupId} onDragOver={event => event.preventDefault()} onDrop={event => handleDrop(event, group.groupId)}>
                    <header className="group-board-heading">
                        <span className={`group-mark shade-${index % 3}`}>{group.name.slice(-1)}</span>
                        <span className="group-line-copy"><strong>{group.name}</strong><small>{group.students.length} student{group.students.length === 1 ? '' : 's'}</small></span>
                    </header>
                    {group.studentsLoading && <p className="empty-row">Loading students…</p>}
                    {group.studentsError && <p className="empty-row" role="alert">{group.studentsError}</p>}
                    {!group.studentsLoading && !group.studentsError && <div className="group-drop-list">
                        {group.students.map(student => <article className={`student-drag-card ${movingStudentId === student.studentId ? 'is-moving' : ''}`} key={student.studentId} draggable={movingStudentId === null} onDragStart={event => {
                            const payload = { studentId: student.studentId, sourceGroupId: group.groupId }
                            setDraggedStudent(payload)
                            event.dataTransfer.setData('application/json', JSON.stringify(payload))
                            event.dataTransfer.effectAllowed = 'move'
                        }} onDragEnd={() => setDraggedStudent(null)}>
                            <span className="student-drag-name"><GripVertical size={15} aria-hidden="true" />{student.name}</span>
                            <select className="student-move-select" aria-label={`Move ${student.name} to another group`} value="" disabled={movingStudentId !== null} onChange={event => moveStudent(student.studentId, group.groupId, event.target.value)}>
                                <option value="" disabled>Move to…</option>
                                {courseGroups.filter(target => target.groupId !== group.groupId).map(target => <option key={target.groupId} value={target.groupId}>{target.name}</option>)}
                            </select>
                        </article>)}
                        {!group.students.length && <p className="group-drop-empty">Drop students here</p>}
                    </div>}
                </section>)}
            </div>
        </>}
    </div>
}

export function QuizzesPage({ quizzes, quizLoading, quizLoadError, onCreate, onEdit, onAssign, onView, onDelete }) {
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
                    <Button className="row-action" onClick={() => onEdit(quiz)}><Pencil size={13} /> Edit</Button>
                    <Button className="row-action" onClick={() => onView(quiz)}>View</Button>
                    <Button className="row-action" onClick={() => onAssign(quiz)}>Assign</Button>
                    <Button className="row-action" onClick={() => onDelete(quiz.quizId)} aria-label={`Delete ${quiz.title}`} title="Delete quiz"><Trash2 size={13} /></Button>
                </div>
            </div>)}
            {quizLoading && <div className="empty-row">Loading quizzes…</div>}
            {!quizLoading && quizLoadError && <div className="empty-row">{quizLoadError}</div>}
            {!quizLoading && !quizLoadError && !quizzes.length && <div className="empty-row">No quizzes in the library yet.</div>}
        </div>
        <p className="data-todo"><CircleHelp size={15} /> Assignment status and section details are not included in the quiz-list response.</p>
    </div>
}

export function QuizDetailsPage({ quizzes, loading, onAssign }) {
    const { quizId } = useParams()
    const navigate = useNavigate()
    const quiz = quizzes.find(item => String(item.quizId) === quizId)

    if (!quiz && loading) return <div className="content-wrap"><p className="empty-row">Loading quiz…</p></div>
    if (!quiz) return <div className="content-wrap"><PageHeading eyebrow="Quiz library" title="Quiz not found" description="This quiz may have been deleted or the link is invalid." action={<Button onClick={() => navigate('/teacher/quizzes')}><ArrowLeft size={15} /> Back to quizzes</Button>} /></div>

    return <div className="content-wrap">
        <PageHeading eyebrow="Quiz details" title={quiz.title} description={`Quiz ID ${quiz.quizId} · ${getQuestionCount(quiz)} questions`} action={<Button variant="primary" onClick={() => onAssign(quiz)}>Assign quiz</Button>} />
        <div className="quiz-details-list">
            {Array.isArray(quiz.questions) ? quiz.questions.map((question, questionIndex) => <section className="quiz-detail-question" key={question.questionId ?? questionIndex}>
                <div className="quiz-detail-heading"><span>Question {questionIndex + 1}</span></div>
                <h3>{question.questionText}</h3>
                <div className="quiz-detail-choices">
                    {question.choices.map((choice, choiceIndex) => <div className={`quiz-detail-choice ${choice.isCorrect ? 'correct-choice' : ''}`} key={`${question.questionId ?? questionIndex}-${choiceIndex}`}>
                        <span>{String.fromCharCode(65 + choiceIndex)}</span><p>{choice.answerText}</p>{choice.isCorrect && <small>Correct</small>}
                    </div>)}
                </div>
            </section>) : <p className="empty-row">No question details available.</p>}
        </div>
    </div>
}

export function ScoresPage({ classAverages, studentScores, studentAverageScores, loading, error, selectedGroupId = '', onSelectGroup, onBack }) {
    const completedScores = studentScores.filter(score => score.score !== null && score.score !== undefined)
    const quizNames = [...new Set(completedScores.map(score => score.quiz_name))]
    const selectedGroupScores = completedScores.filter(score => String(score.group_id) === String(selectedGroupId))

    if (loading || error) {
        return <div className="content-wrap"><PageHeading eyebrow="Results" title="Scores" description="Review quiz performance across courses and groups." /><p className="empty-row">{loading ? 'Loading scores…' : error}</p></div>
    }

    if (selectedGroupId) {
        const selectedGroup = selectedGroupScores[0]
        const selectedGroupName = selectedGroup?.group_name || 'Group'
        const selectedGroupLabel = selectedGroup
            ? `${selectedGroup.course_title || 'Course'} · Section ${selectedGroup.section} · ${selectedGroupName}`
            : 'Group'
        const quizResults = [...new Set(selectedGroupScores.map(score => score.quiz_name))]
        return <div className="content-wrap">
            <PageHeading eyebrow="Group results" title={selectedGroupLabel} description="Scores for quizzes completed by this group." action={<Button onClick={onBack}><ArrowLeft size={15} /> All scores</Button>} />
            {quizResults.length ? quizResults.map(quizName => {
                const scoresForQuiz = selectedGroupScores.filter(score => score.quiz_name === quizName)
                const classAverage = classAverages.find(average => average.title && scoresForQuiz[0]?.section === average.section)
                return <section className="score-detail-section" key={quizName}>
                    <SectionTitle title={quizName} description={classAverage ? `Class average: ${Number(classAverage.class_average).toFixed(2)}` : 'Class average unavailable'} />
                    <div className="score-table">
                        <div className="score-header score-detail-header"><span>Student</span><span>Quiz score</span><span>All-quizzes average</span></div>
                        {scoresForQuiz.map((score, index) => {
                            const average = studentAverageScores.find(item => item.student_name === score.student_name)?.average_score
                            return <div className="score-row score-detail-row" key={`${score.student_name}-${index}`}>
                                <span><strong>{score.student_name}</strong></span><span><strong>{score.score}</strong></span>
                                <span><strong>{average == null ? '—' : Number(average).toFixed(2)}</strong></span>
                            </div>
                        })}
                    </div>
                </section>
            }) : <p className="empty-row">No completed quizzes found for this group.</p>}
        </div>
    }

    return <div className="content-wrap">
        <PageHeading eyebrow="Results" title="Scores" description="A high-level view of quiz performance, with drill-down by group." />
        <SectionTitle title="Quiz overview" description="Select a group to view student scores for each completed quiz." />
        <div className="score-table">
            <div className="score-header score-overview-header"><span>Quiz</span><span>Class average</span><span>Groups completed</span></div>
            {quizNames.length ? quizNames.map(quizName => {
                const quizScores = completedScores.filter(score => score.quiz_name === quizName)
                const completedGroups = [...new Map(quizScores.map(score => [String(score.group_id), score])).values()]
                const quizSections = [...new Set(quizScores.map(score => score.section))]
                const matchingAverages = classAverages.filter(average => quizSections.includes(average.section))
                const classAverage = matchingAverages.length
                    ? matchingAverages.reduce((sum, average) => sum + Number(average.class_average), 0) / matchingAverages.length
                    : null
                return <div className="score-row score-overview-row" key={quizName}>
                    <span><strong>{quizName}</strong><small>{quizScores.length} student results</small></span>
                    <span><strong>{classAverage === null ? '—' : classAverage.toFixed(2)}</strong></span><span>{completedGroups.length}</span>
                </div>
            }) : <p className="empty-row">No quiz scores found.</p>}
        </div>
        <SectionTitle title="Groups" description="Choose a group to drill into its quiz results." />
        <div className="group-list">
            {[...new Map(completedScores.map(score => [String(score.group_id), score])).values()].map((group, index) => {
                const groupId = String(group.group_id)
                const groupScores = completedScores.filter(score => String(score.group_id) === groupId)
                const completedQuizzes = [...new Set(groupScores.map(score => score.quiz_name))]
                const groupLabel = `${group.course_title || 'Course'} · Section ${group.section} · ${group.group_name}`
                return <button className="group-line score-group-line" key={groupId} onClick={() => onSelectGroup(groupId)}>
                    <span className={`group-mark shade-${index % 3}`}>{group.group_name.slice(-1)}</span>
                    <span className="group-line-copy"><strong>{groupLabel}</strong><small>{completedQuizzes.length} quiz{completedQuizzes.length === 1 ? '' : 'zes'} completed</small></span>
                    <ArrowRight size={15} className="subtle-arrow" />
                </button>
            })}
            {!completedScores.length && <p className="empty-row">No groups with completed quizzes found.</p>}
        </div>
    </div>
}
