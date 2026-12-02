import { useEffect, useState } from 'react'
import {
    BookOpen,
    ChartNoAxesColumnIncreasing,
    FileQuestion,
    LayoutDashboard,
    Plus,
    Sparkles,
    Trash2,
    Users
} from 'lucide-react'
import { assignQuiz, createQuiz, deleteQuiz, deleteQuizQuestion, getAllQuizzes, getGroupsByTeacher, getQuiz, getQuizAssignments, getStudentQuizAssignments, getStudentsInGroup, addStudentToGroup, removeStudentFromGroup, createGroup, addQuizQuestion, updateQuizAnswerChoice, updateQuizQuestion, updateQuizTitle } from './api.js'
import { getClassAverages, getStudentAverageScores, getStudentScores } from './api.js'
import { Navigate, Route, Routes, useLocation, useNavigate, useParams } from 'react-router-dom'
import { TeacherOverviewPage, GroupsPage, QuizzesPage, QuizDetailsPage, ScoresPage } from './pages/TeacherPages.jsx'
import { StudentHomePage, StudentQuizPage, demoQuestions } from './pages/StudentPages.jsx'
import { Button, Modal, SectionTitle } from './components/shared.jsx'

const teacherId = 1
const studentId = 1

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
        question.choices.push({ answerId: row.answer_id, answerText: row.answer_text, isCorrect: Boolean(row.isCorrect) })
    }

    return [...quizzesById.values()]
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
    return { questionId: null, questionText: '', answerIndex: 0, choices: ['', '', '', ''], choiceIds: [] }
}

function QuizEditor({ courses, quiz, onClose, onCreated, onUpdated, notify }) {
    const [title, setTitle] = useState(quiz?.title || '')
    const [questions, setQuestions] = useState(quiz?.questions.map(question => ({
        questionId: question.questionId,
        questionText: question.questionText,
        answerIndex: Math.max(0, question.choices.findIndex(choice => choice.isCorrect)),
        choices: question.choices.map(choice => choice.answerText),
        choiceIds: question.choices.map(choice => choice.answerId)
    })) || [emptyQuestion()])
    const [selectedCourses, setSelectedCourses] = useState([])
    const [saving, setSaving] = useState(false)
    const [deletedQuestionIds, setDeletedQuestionIds] = useState([])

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

    function removeQuestion(questionIndex) {
        const removed = questions[questionIndex]
        if (removed.questionId != null) {
            setDeletedQuestionIds(current => [...current, removed.questionId])
        }
        setQuestions(current => current.filter((_, index) => index !== questionIndex))
    }

    async function submit(event) {
        event.preventDefault()
        if (questions.some(question => !question.questionText.trim() || question.choices.some(choice => !choice.trim()))) {
            notify('Add a question and complete every answer choice before saving.')
            return
        }
        setSaving(true)
        if (quiz) {
            try {
                const updatedTitle = title.trim()
                const updatedQuestions = []
                await updateQuizTitle({ quizId: quiz.quizId, quizName: updatedTitle })

                for (const questionId of deletedQuestionIds) {
                    await deleteQuizQuestion({ quizId: quiz.quizId, questionId })
                }

                for (const question of questions) {
                    if (question.questionId == null) {
                        const created = await addQuizQuestion({
                            quizId: quiz.quizId,
                            question: {
                                questionText: question.questionText.trim(),
                                choices: question.choices.map((answerText, index) => ({
                                    answerText: answerText.trim(),
                                    isCorrect: index === question.answerIndex
                                }))
                            }
                        })
                        updatedQuestions.push({
                            questionId: created.questionId,
                            questionText: question.questionText.trim(),
                            choices: question.choices.map((answerText, index) => ({
                                answerId: created.choiceIds[index],
                                answerText: answerText.trim(),
                                isCorrect: index === question.answerIndex
                            }))
                        })
                        continue
                    }

                    await updateQuizQuestion({ quizId: quiz.quizId, questionId: question.questionId, questionText: question.questionText.trim() })
                    const updatedChoices = []
                    for (let index = 0; index < question.choices.length; index += 1) {
                        await updateQuizAnswerChoice({
                            answerId: question.choiceIds[index],
                            questionId: question.questionId,
                            answerText: question.choices[index].trim(),
                            isCorrect: index === question.answerIndex
                        })
                        updatedChoices.push({
                            answerId: question.choiceIds[index],
                            answerText: question.choices[index].trim(),
                            isCorrect: index === question.answerIndex
                        })
                    }
                    updatedQuestions.push({
                        questionId: question.questionId,
                        questionText: question.questionText.trim(),
                        choices: updatedChoices
                    })
                }
                onUpdated({
                    ...quiz,
                    title: updatedTitle,
                    questions: updatedQuestions
                })
                notify('Quiz updated.')
            } catch (error) {
                notify(error.message)
                setSaving(false)
            }
            return
        }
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

    return <Modal title={quiz ? 'Edit quiz' : 'Create a quiz'} subtitle={quiz ? `Update questions and answer choices for “${quiz.title}”.` : 'Write the questions, then choose which class sections receive it.'} onClose={onClose}>
        <form onSubmit={submit}>
            <label className="field-label" htmlFor="quiz-title">Quiz title</label>
            <input className="text-input" id="quiz-title" value={title} onChange={event => setTitle(event.target.value)} maxLength={100} required placeholder="e.g. Cell structure check-in" />
            <div className="editor-section-heading"><div><h3>Questions</h3><p>Select the correct answer for each question.</p></div><span>{questions.length} {quiz ? 'total' : 'added'}</span></div>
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
                    {!quiz && questions.length > 1 && <button className="text-button remove-question" type="button" onClick={() => setQuestions(current => current.filter((_, index) => index !== questionIndex))}>Remove question</button>}
                    {quiz && questions.length > 1 && <button className="text-button remove-question" type="button" onClick={() => removeQuestion(questionIndex)} aria-label={`Remove question ${questionIndex + 1}`} title="Remove question"><Trash2 size={13} /></button>}
                </fieldset>)}
            </div>
            <Button type="button" onClick={() => setQuestions(current => [...current, emptyQuestion()])}><Plus size={15} /> Add question</Button>
            {quiz ? null : <>
                <div className="editor-section-heading"><div><h3>Assign to sections</h3><p>Leave blank to save this quiz as a draft.</p></div></div>
                <CourseChoices courses={courses} selected={selectedCourses} onChange={toggleCourse} />
            </>}
            <div className="modal-actions"><Button type="button" onClick={onClose}>Cancel</Button><Button type="submit" variant="primary" disabled={saving}>{saving ? 'Saving…' : quiz ? 'Save changes' : 'Create quiz'}</Button></div>
        </form>
    </Modal>
}

function AssignmentEditor({ quiz, courses, loading, error, onClose, onAssign, notify }) {
    const [selected, setSelected] = useState([])
    const [saving, setSaving] = useState(false)
    const [assignmentsLoading, setAssignmentsLoading] = useState(true)
    const [assignmentLoadError, setAssignmentLoadError] = useState('')

    useEffect(() => {
        let active = true
        getQuizAssignments(quiz.quizId)
            .then(assignments => {
                if (!active) return
                setSelected([...new Set(assignments.map(assignment => `${assignment.course_id}:${assignment.section}`))])
            })
            .catch(error => {
                if (active) setAssignmentLoadError(error.message)
            })
            .finally(() => {
                if (active) setAssignmentsLoading(false)
            })

        return () => { active = false }
    }, [quiz.quizId])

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
            {loading && <p className="empty-row">Loading your class sections…</p>}
            {!loading && error && <p className="empty-row" role="alert">{error}</p>}
            {assignmentLoadError && <p className="empty-row" role="alert">{assignmentLoadError}</p>}
            {!loading && !error && assignmentsLoading && <p className="empty-row">Loading existing assignments…</p>}
            {!loading && !error && !courses.length && <p className="empty-row">No class sections are available to assign.</p>}
            {!loading && !error && !assignmentsLoading && !assignmentLoadError && Boolean(courses.length) && <CourseChoices courses={courses} selected={selected} onChange={toggleCourse} />}
            <div className="modal-actions"><Button type="button" onClick={onClose}>Cancel</Button><Button type="submit" variant="primary" disabled={saving || loading || Boolean(error) || assignmentsLoading || Boolean(assignmentLoadError) || !courses.length}>{saving ? 'Assigning…' : 'Assign quiz'}</Button></div>
        </form>
    </Modal>
}

function GroupCreator({ courses, loading, onClose, onCreated, notify }) {
    const [name, setName] = useState('')
    const [courseKey, setCourseKey] = useState(courses[0] ? `${courses[0].courseId}:${courses[0].section}` : '')
    const [saving, setSaving] = useState(false)

    async function create(event) {
        event.preventDefault()
        if (!courseKey || !name.trim()) return
        const [courseId, section] = courseKey.split(':').map(Number)
        setSaving(true)
        try {
            const result = await createGroup({ groupName: name.trim(), courseId, section, teacherId })
            onCreated({
                groupId: result.groupId,
                name: name.trim(),
                courseId,
                section,
                className: `${courses.find(course => course.courseId === courseId && course.section === section)?.name || 'Course'} · Section ${section}`,
                students: [],
                studentsLoading: false,
                studentsError: ''
            })
            notify('Group created.')
            onClose()
        } catch (error) {
            notify(error.message)
        } finally {
            setSaving(false)
        }
    }

    return <Modal title="Create a group" subtitle="Choose a course section and enter a group name." onClose={onClose}>
        <form className="group-create-panel" onSubmit={create}>
            {loading && <p className="empty-row">Loading your class sections…</p>}
            {!loading && !courses.length && <p className="empty-row">No class sections are available.</p>}
            <label className="field-label" htmlFor="group-course">Course section</label>
            <select className="text-input" id="group-course" value={courseKey} onChange={event => setCourseKey(event.target.value)} required disabled={loading || !courses.length}>
                {courses.map(course => <option key={`${course.courseId}:${course.section}`} value={`${course.courseId}:${course.section}`}>{course.name} · Section {course.section}</option>)}
            </select>
            <label className="field-label" htmlFor="group-name">Group name</label>
            <input className="text-input" id="group-name" value={name} onChange={event => setName(event.target.value)} maxLength={100} required placeholder="e.g. Lab Team A" />
            <div className="modal-actions"><Button type="button" onClick={onClose}>Cancel</Button><Button type="submit" variant="primary" disabled={saving || loading || !courses.length}>{saving ? 'Creating…' : 'Create group'}</Button></div>
        </form>
    </Modal>
}

function App() {
    const location = useLocation()
    const navigate = useNavigate()
    const isStudent = location.pathname.startsWith('/student')
    const [quizzes, setQuizzes] = useState([])
    const [quizLoading, setQuizLoading] = useState(true)
    const [quizLoadError, setQuizLoadError] = useState('')
    const [studentAssignments, setStudentAssignments] = useState([])
    const [studentAssignmentsLoading, setStudentAssignmentsLoading] = useState(false)
    const [studentAssignmentsError, setStudentAssignmentsError] = useState('')
    const [groups, setGroups] = useState([])
    const [courses, setCourses] = useState([])
    const [groupLoading, setGroupLoading] = useState(true)
    const [groupLoadError, setGroupLoadError] = useState('')
    const [studentScores, setStudentScores] = useState([])
    const [studentAverageScores, setStudentAverageScores] = useState([])
    const [classAverages, setClassAverages] = useState([])
    const [scoreLoading, setScoreLoading] = useState(true)
    const [scoreError, setScoreError] = useState('')
    const [modal, setModal] = useState(null)
    const [notice, setNotice] = useState('')
    const [questionIndex, setQuestionIndex] = useState(0)
    const [score, setScore] = useState(0)
    const [completed, setCompleted] = useState(false)
    const [activeStudentQuiz, setActiveStudentQuiz] = useState(null)

    useEffect(() => {
        if (!isStudent) return undefined

        let active = true
        setStudentAssignmentsLoading(true)
        setStudentAssignmentsError('')
        getStudentQuizAssignments(studentId)
            .then(async assignments => {
                const uniqueAssignments = [...new Map(assignments.map(assignment => [assignment.quiz_id, assignment])).values()]
                const assignmentsWithQuizzes = await Promise.all(uniqueAssignments.map(async assignment => {
                    try {
                        const quiz = normalizeQuizzes(await getQuiz(assignment.quiz_id))[0]
                        return { ...assignment, quiz }
                    } catch (error) {
                        return { ...assignment, quizError: error.message }
                    }
                }))
                if (active) setStudentAssignments(assignmentsWithQuizzes)
            })
            .catch(error => {
                if (active) setStudentAssignmentsError(error.message)
            })
            .finally(() => {
                if (active) setStudentAssignmentsLoading(false)
            })

        return () => { active = false }
    }, [isStudent])

    useEffect(() => {
        let active = true
        getAllQuizzes()
            .then(async rows => {
                if (!active) return
                const loadedQuizzes = normalizeQuizzes(rows)
                await Promise.all(loadedQuizzes.map(async quiz => {
                    try {
                        const sections = await getQuizAssignments(quiz.quizId)
                        const uniqueSections = new Map()
                        sections.forEach(section => {
                            const label = `${section.title} · Section ${section.section}`
                            uniqueSections.set(label, {
                                courseId: section.course_id,
                                section: section.section,
                                shortName: label
                            })
                        })
                        quiz.assignedClasses = [...uniqueSections.values()]
                        quiz.status = sections.length ? 'Assigned' : 'Draft'
                    } catch (error) {
                        quiz.assignmentError = error.message
                    }
                }))
                if (active) setQuizzes(loadedQuizzes)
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
                if (!active) return
                const loadedGroups = rows.map(group => ({
                    groupId: group.group_id,
                    name: group.group_name,
                    courseId: group.course_id,
                    section: group.section,
                    className: `${group.course_title} · Section ${group.section}`,
                    students: [],
                    studentsLoading: true,
                    studentsError: ''
                }))
                setGroups(loadedGroups)
                const uniqueCourses = new Map()
                rows.forEach(group => {
                    const key = `${group.course_id}:${group.section}`
                    uniqueCourses.set(key, {
                        courseId: group.course_id,
                        section: group.section,
                        name: group.course_title,
                        shortName: `${group.course_title} · Section ${group.section}`
                    })
                })
                setCourses([...uniqueCourses.values()])

                loadedGroups.forEach((group, index) => {
                    getStudentsInGroup(group.groupId)
                        .then(students => {
                            if (!active) return
                            setGroups(current => current.map((item, itemIndex) => itemIndex === index
                                ? {
                                    ...item,
                                    students: students.map(student => ({
                                        studentId: student.student_id,
                                        name: student.student_name
                                    })),
                                    studentsLoading: false
                                }
                                : item))
                        })
                        .catch(error => {
                            if (!active) return
                            setGroups(current => current.map((item, itemIndex) => itemIndex === index
                                ? { ...item, studentsLoading: false, studentsError: error.message }
                                : item))
                        })
                })
            })
            .catch(error => {
                if (active) setGroupLoadError(error.message)
            })
            .finally(() => {
                if (active) setGroupLoading(false)
            })

        return () => { active = false }
    }, [])

    useEffect(() => {
        let active = true

        Promise.all([getStudentScores(), getClassAverages(), getStudentAverageScores()])
            .then(([students, averages, studentAverages]) => {
                if (!active) return
                setStudentScores(students)
                setClassAverages(averages)
                setStudentAverageScores(studentAverages)
            })
            .catch(error => {
                if (active) setScoreError(error.message)
            })
            .finally(() => {
                if (active) setScoreLoading(false)
            })

        return () => { active = false }
    }, [])

    function notify(message) {
        setNotice(message)
        window.clearTimeout(notify.timer)
        notify.timer = window.setTimeout(() => setNotice(''), 3500)
    }

    function changeRole(nextRole) {
        navigate(nextRole === 'teacher' ? '/teacher/overview' : '/student/quizzes')
    }

    function startQuiz(quiz) {
        setActiveStudentQuiz(quiz)
        setQuestionIndex(0)
        setScore(0)
        setCompleted(false)
        navigate('/student/quizzes/demo')
    }

    function chooseAnswer() {
        setScore(current => current + 1)
    }

    function nextQuestion() {
        const questions = activeStudentQuiz?.questions || demoQuestions
        if (questionIndex === questions.length - 1) {
            setCompleted(true)
            navigate('/student/quizzes/demo/result')
        } else {
            setQuestionIndex(current => current + 1)
        }
    }

    function handleCreated(quiz) {
        setQuizzes(current => [{ ...quiz, status: quiz.assignedClasses.length ? 'Assigned' : 'Draft' }, ...current])
        setModal(null)
        navigate('/teacher/quizzes')
    }

    function handleUpdated(updatedQuiz) {
        setQuizzes(current => current.map(quiz => quiz.quizId === updatedQuiz.quizId ? updatedQuiz : quiz))
        setModal(null)
    }

    function handleAssigned(quizId, courses) {
        setQuizzes(current => current.map(quiz => {
            if (quiz.quizId !== quizId) return quiz

            const assignedClasses = new Map()
                ;[...(quiz.assignedClasses || []), ...courses].forEach(course => {
                    const label = course.shortName
                    if (label) assignedClasses.set(label, course)
                })

            return { ...quiz, status: 'Assigned', assignedClasses: [...assignedClasses.values()] }
        }))
        setModal(null)
    }

    function handleCreatedGroup(createdGroup) {
        setGroups(current => [createdGroup, ...current])
        setCourses(current => {
            const key = `${createdGroup.courseId}:${createdGroup.section}`
            if (current.some(course => `${course.courseId}:${course.section}` === key)) return current
            return [...current, {
                courseId: createdGroup.courseId,
                section: createdGroup.section,
                name: createdGroup.className.split(' · Section ')[0],
                shortName: createdGroup.className
            }]
        })
    }

    async function handleMoveStudent({ studentId, sourceGroupId, destinationGroupId }) {
        const sourceGroup = groups.find(group => group.groupId === sourceGroupId)
        const destinationGroup = groups.find(group => group.groupId === destinationGroupId)
        const student = sourceGroup?.students.find(item => item.studentId === studentId)
        if (!sourceGroup || !destinationGroup || !student || sourceGroup.courseId !== destinationGroup.courseId || sourceGroup.section !== destinationGroup.section) {
            notify('Choose another group in the same course section.')
            return
        }

        try {
            await addStudentToGroup({ groupId: destinationGroupId, studentId, teacherId })
            try {
                await removeStudentFromGroup({ groupId: sourceGroupId, studentId, teacherId })
            } catch (error) {
                await removeStudentFromGroup({ groupId: destinationGroupId, studentId, teacherId }).catch(() => { })
                throw error
            }
            setGroups(current => current.map(group => {
                if (group.groupId === sourceGroupId) return { ...group, students: group.students.filter(item => item.studentId !== studentId) }
                if (group.groupId === destinationGroupId && !group.students.some(item => item.studentId === studentId)) return { ...group, students: [...group.students, student] }
                return group
            }))
            notify(`${student.name} moved to ${destinationGroup.name}.`)
        } catch (error) {
            notify(error.message)
        }
    }

    async function handleDeleteQuiz(quizId) {
        if (!window.confirm('Delete this quiz and all of its questions?')) return
        try {
            await deleteQuiz({ quizId })
            setQuizzes(current => current.filter(quiz => quiz.quizId !== quizId))
            setModal(null)
            notify('Quiz deleted.')
        } catch (error) {
            notify(error.message)
        }
    }

    const navigation = isStudent ? [{ id: 'student-home', label: 'My quizzes', icon: BookOpen }] : teacherNavigation

    return <div className="app-shell">
        <header className="topbar">
            <a className="brand" href={isStudent ? '/student/quizzes' : '/teacher/overview'} onClick={event => { event.preventDefault(); navigate(isStudent ? '/student/quizzes' : '/teacher/overview') }}>
                <span className="brand-mark"><Sparkles size={19} strokeWidth={2.2} /></span>
                <span className="brand-name">Lottery<span>Game</span></span>
            </a>
            <div className="topbar-right">
                <div className="role-switch" role="group" aria-label="Preview role">
                    <button aria-pressed={!isStudent} onClick={() => changeRole('teacher')}>Teacher</button>
                    <button aria-pressed={isStudent} onClick={() => changeRole('student')}>Student</button>
                </div>
                <div className="profile"><span className={`avatar ${isStudent ? 'avatar-student' : ''}`}>{isStudent ? 'AB' : 'AM'}</span><span className="profile-copy"><strong>{isStudent ? 'Alice Brown' : 'Dr. Avery Morgan'}</strong><small>{isStudent ? 'Student account' : 'Teacher account'}</small></span></div>
            </div>
        </header>

        <div className="workspace">
            <aside className="sidebar">
                <div className="side-label">{isStudent ? 'Student' : 'Workspace'}</div>
                <nav className="nav-list" aria-label="Main navigation">
                    {navigation.map(({ id, label, icon: Icon }) => {
                        const path = isStudent ? '/student/quizzes' : `/teacher/${id}`
                        const active = isStudent ? location.pathname.startsWith('/student') : location.pathname.startsWith(path)
                        return <button key={id} className={`nav-button ${active ? 'active' : ''}`} onClick={() => navigate(path)} aria-current={active ? 'page' : undefined}><Icon size={17} strokeWidth={1.8} /><span>{label}</span></button>
                    })}
                </nav>
                {!isStudent && <div className="sidebar-current"><div className="side-label">Seed courses</div><div><span className="current-mark">01</span><span><strong>Biology</strong><small>2 sections · fixture data</small></span></div></div>}
            </aside>

            <main className="main">
                <Routes>
                    <Route path="/" element={<Navigate to="/teacher/overview" replace />} />
                    <Route path="/teacher/overview" element={<TeacherOverviewPage quizzes={quizzes} quizLoading={quizLoading} quizLoadError={quizLoadError} groups={groups} groupLoading={groupLoading} groupLoadError={groupLoadError} onCreate={() => setModal({ type: 'create' })} onNavigate={id => navigate(`/teacher/${id}`)} />} />
                    <Route path="/teacher/groups" element={<GroupsPage groups={groups} loading={groupLoading} error={groupLoadError} onCreateGroup={() => setModal({ type: 'createGroup' })} onMoveStudent={handleMoveStudent} />} />
                    <Route path="/teacher/quizzes" element={<QuizzesPage quizzes={quizzes} quizLoading={quizLoading} quizLoadError={quizLoadError} onCreate={() => setModal({ type: 'create' })} onEdit={quiz => setModal({ type: 'edit', quiz })} onAssign={quiz => setModal({ type: 'assign', quiz })} onView={quiz => navigate(`/teacher/quizzes/${quiz.quizId}`)} onDelete={handleDeleteQuiz} />} />
                    <Route path="/teacher/quizzes/:quizId" element={<QuizDetailsPage quizzes={quizzes} loading={quizLoading} onAssign={quiz => setModal({ type: 'assign', quiz })} />} />
                    <Route path="/teacher/scores" element={<ScoresPage classAverages={classAverages} studentScores={studentScores} studentAverageScores={studentAverageScores} loading={scoreLoading} error={scoreError} onSelectGroup={groupId => navigate(`/teacher/scores/groups/${encodeURIComponent(groupId)}`)} />} />
                    <Route path="/teacher/scores/groups/:groupId" element={<ScoreGroupRoute classAverages={classAverages} studentScores={studentScores} studentAverageScores={studentAverageScores} loading={scoreLoading} error={scoreError} />} />
                    <Route path="/student" element={<Navigate to="/student/quizzes" replace />} />
                    <Route path="/student/quizzes" element={<StudentHomePage assignments={studentAssignments} loading={studentAssignmentsLoading} error={studentAssignmentsError} completed={completed} onStart={startQuiz} />} />
                    <Route path="/student/quizzes/demo" element={<StudentQuizPage quiz={activeStudentQuiz} questionIndex={questionIndex} score={score} onAnswer={chooseAnswer} onNext={nextQuestion} />} />
                    <Route path="/student/quizzes/demo/result" element={<StudentQuizPage quiz={activeStudentQuiz} completed score={score} onNext={() => navigate('/student/quizzes')} />} />
                    <Route path="*" element={<Navigate to={isStudent ? '/student/quizzes' : '/teacher/overview'} replace />} />
                </Routes>
            </main>
        </div>

        {modal?.type === 'create' && <QuizEditor courses={courses} onClose={() => setModal(null)} onCreated={handleCreated} notify={notify} />}
        {modal?.type === 'edit' && <QuizEditor quiz={modal.quiz} courses={courses} onClose={() => setModal(null)} onUpdated={handleUpdated} notify={notify} />}
        {modal?.type === 'assign' && <AssignmentEditor quiz={modal.quiz} courses={courses} loading={groupLoading} error={groupLoadError} onClose={() => setModal(null)} onAssign={handleAssigned} notify={notify} />}
        {modal?.type === 'createGroup' && <GroupCreator courses={courses} loading={groupLoading} onClose={() => setModal(null)} onCreated={handleCreatedGroup} notify={notify} />}
        {notice && <div className="notice" role="status">{notice}</div>}
    </div>
}

function ScoreGroupRoute(props) {
    const { groupId } = useParams()
    const navigate = useNavigate()
    return <ScoresPage {...props} selectedGroupId={groupId} onBack={() => navigate('/teacher/scores')} />
}

export default App