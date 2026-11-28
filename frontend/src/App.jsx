import { useEffect, useState } from 'react'
import {
    ArrowRight,
    BookOpen,
    Check,
    ChartNoAxesColumnIncreasing,
    CircleHelp,
    FileQuestion,
    LayoutDashboard,
    Pencil,
    Plus,
    Sparkles,
    Trash2,
    Users,
    X
} from 'lucide-react'
import { assignQuiz, createQuiz, deleteQuiz, deleteQuizQuestion, getAllQuizzes, getGroupsByTeacher, getQuizAssignments, getStudentsInGroup, getStudentsByTeacher, addStudentToGroup, removeStudentFromGroup, createGroup, removeGroup, addQuizQuestion, updateQuizAnswerChoice, updateQuizQuestion, updateQuizTitle } from './api.js'
import { getClassAverages, getStudentAverageScores, getStudentScores } from './api.js'

const teacherId = 1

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

function GroupManager({ group, courses, groups, teacherStudents, loading, onClose, onCreated, onDeleted, onMembershipChanged, notify }) {
    const [name, setName] = useState('')
    const [courseKey, setCourseKey] = useState(group ? `${group.courseId}:${group.section}` : (courses[0] ? `${courses[0].courseId}:${courses[0].section}` : ''))
    const [selectedGroupId, setSelectedGroupId] = useState(group?.groupId || groups[0]?.groupId || '')
    const [saving, setSaving] = useState(false)

    const selectedGroup = groups.find(item => item.groupId === Number(selectedGroupId))
    const eligibleStudents = teacherStudents.filter(student =>
        student.courseId === selectedGroup?.courseId &&
        student.section === selectedGroup?.section &&
        !selectedGroup.students.some(member => member.studentId === student.studentId)
    )

    async function create(event) {
        event.preventDefault()
        if (!courseKey) return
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
        } catch (error) {
            notify(error.message)
        } finally {
            setSaving(false)
        }
    }

    async function addStudent(studentId) {
        if (!selectedGroup) return
        try {
            await addStudentToGroup({ groupId: selectedGroup.groupId, studentId, teacherId })
            const student = teacherStudents.find(item => item.studentId === studentId)
            onMembershipChanged(selectedGroup.groupId, [...selectedGroup.students, student])
            notify(`${student.name} added to ${selectedGroup.name}.`)
        } catch (error) {
            notify(error.message)
        }
    }

    async function removeStudent(studentId) {
        if (!selectedGroup) return
        try {
            await removeStudentFromGroup({ groupId: selectedGroup.groupId, studentId, teacherId })
            onMembershipChanged(selectedGroup.groupId, selectedGroup.students.filter(student => student.studentId !== studentId))
            notify('Student removed from group.')
        } catch (error) {
            notify(error.message)
        }
    }

    async function deleteSelectedGroup() {
        if (!selectedGroup || !window.confirm(`Delete ${selectedGroup.name}?`)) return
        try {
            await removeGroup({ groupId: selectedGroup.groupId, teacherId })
            onDeleted(selectedGroup.groupId)
            notify('Group deleted.')
        } catch (error) {
            notify(error.message)
        }
    }

    return <Modal title={group ? `Manage ${group.name}` : 'Create and manage groups'} subtitle="Create groups only in your class sections, then assign your students." onClose={onClose}>
        <div className="group-manager-layout">
            <form className="group-create-panel" onSubmit={create}>
                <h3>Create a group</h3>
                <label className="field-label" htmlFor="group-name">Group name</label>
                <input className="text-input" id="group-name" value={name} onChange={event => setName(event.target.value)} maxLength={100} required placeholder="e.g. Lab Team A" />
                <label className="field-label" htmlFor="group-course">Class section</label>
                <select className="text-input" id="group-course" value={courseKey} onChange={event => setCourseKey(event.target.value)}>
                    {courses.map(course => <option key={`${course.courseId}:${course.section}`} value={`${course.courseId}:${course.section}`}>{course.name} · Section {course.section}</option>)}
                </select>
                <div className="modal-actions"><Button type="submit" variant="primary" disabled={saving || loading || !courses.length}>{saving ? 'Creating…' : 'Create group'}</Button></div>
            </form>

            <div className="group-member-panel">
                <h3>Manage students</h3>
                <label className="field-label" htmlFor="managed-group">Group</label>
                <select className="text-input" id="managed-group" value={selectedGroupId} onChange={event => setSelectedGroupId(event.target.value)}>
                    {groups.map(item => <option key={item.groupId} value={item.groupId}>{item.name} — {item.className}</option>)}
                </select>
                {!selectedGroup ? <p className="empty-row">Create or select a group first.</p> : <>
                    <div className="member-columns">
                        <div><h4>Members</h4>{selectedGroup.studentsLoading ? <p className="empty-row">Loading…</p> : selectedGroup.students.map(student => <div className="member-row" key={student.studentId}><span>{student.name}</span><button type="button" className="text-button" onClick={() => removeStudent(student.studentId)}>Remove</button></div>)}{!selectedGroup.studentsLoading && !selectedGroup.students.length && <p className="empty-row">No students assigned.</p>}</div>
                        <div><h4>Add students</h4>{loading ? <p className="empty-row">Loading…</p> : eligibleStudents.map(student => <div className="member-row" key={student.studentId}><span>{student.name}</span><button type="button" className="text-button" onClick={() => addStudent(student.studentId)}>Add</button></div>)}{!loading && !eligibleStudents.length && <p className="empty-row">Everyone is already in this group.</p>}</div>
                    </div>
                    <Button variant="outline" onClick={deleteSelectedGroup}><Trash2 size={14} /> Delete group</Button>
                </>}
            </div>
        </div>
    </Modal>
}

function App() {
    const [role, setRole] = useState('teacher')
    const [view, setView] = useState('overview')
    const [quizzes, setQuizzes] = useState([])
    const [quizLoading, setQuizLoading] = useState(true)
    const [quizLoadError, setQuizLoadError] = useState('')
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
    const [wrongChoice, setWrongChoice] = useState(null)
    const [completed, setCompleted] = useState(false)
    const [teacherStudents, setTeacherStudents] = useState([])
    const [teacherStudentsLoading, setTeacherStudentsLoading] = useState(true)
    const [teacherStudentsError, setTeacherStudentsError] = useState('')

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

    useEffect(() => {
        let active = true
        getStudentsByTeacher(teacherId)
            .then(rows => {
                if (!active) return
                setTeacherStudents(rows.map(student => ({
                    studentId: student.student_id,
                    name: student.student_name,
                    courseId: student.course_id,
                    section: student.section
                })))
            })
            .catch(error => {
                if (active) setTeacherStudentsError(error.message)
            })
            .finally(() => {
                if (active) setTeacherStudentsLoading(false)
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

    function handleDeletedGroup(groupId) {
        setGroups(current => current.filter(group => group.groupId !== groupId))
    }

    function handleMembershipChanged(groupId, students) {
        setGroups(current => current.map(group => group.groupId === groupId
            ? { ...group, students: students.map(student => ({ studentId: student.studentId, name: student.name })), studentsLoading: false, studentsError: '' }
            : group))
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
                {!isStudent && view === 'groups' && <GroupsView groups={groups} loading={groupLoading} error={groupLoadError} onManage={() => setModal({ type: 'groups' })} />}
                {!isStudent && view === 'quizzes' && <QuizzesView quizzes={quizzes} quizLoading={quizLoading} quizLoadError={quizLoadError} onCreate={() => setModal({ type: 'create' })} onEdit={quiz => setModal({ type: 'edit', quiz })} onAssign={quiz => setModal({ type: 'assign', quiz })} onView={quiz => setModal({ type: 'view', quiz })} onDelete={handleDeleteQuiz} />}
                {!isStudent && view === 'scores' && <ScoresView groups={groups} studentScores={studentScores} studentAverageScores={studentAverageScores} classAverages={classAverages} loading={scoreLoading} error={scoreError} />}
                {isStudent && view === 'student-home' && <StudentHome completed={completed} onStart={startQuiz} />}
                {isStudent && view === 'taking-quiz' && (completed
                    ? <ResultView score={score} onBack={() => setView('student-home')} />
                    : <QuizView question={demoQuestions[questionIndex]} questionIndex={questionIndex} score={score} wrongChoice={wrongChoice} onAnswer={chooseAnswer} onNext={nextQuestion} />)}
            </main>
        </div>

        {modal?.type === 'create' && <QuizEditor courses={courses} onClose={() => setModal(null)} onCreated={handleCreated} notify={notify} />}
        {modal?.type === 'edit' && <QuizEditor quiz={modal.quiz} courses={courses} onClose={() => setModal(null)} onUpdated={handleUpdated} notify={notify} />}
        {modal?.type === 'assign' && <AssignmentEditor quiz={modal.quiz} courses={courses} loading={groupLoading} error={groupLoadError} onClose={() => setModal(null)} onAssign={handleAssigned} notify={notify} />}
        {modal?.type === 'view' && <QuizDetails quiz={modal.quiz} onClose={() => setModal(null)} onAssign={quiz => setModal({ type: 'assign', quiz })} />}
        {modal?.type === 'groups' && <GroupManager courses={courses} groups={groups} teacherStudents={teacherStudents} loading={teacherStudentsLoading} onClose={() => setModal(null)} onCreated={handleCreatedGroup} onDeleted={handleDeletedGroup} onMembershipChanged={handleMembershipChanged} notify={notify} />}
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
    let studentSummary = 'Loading students…'
    if (!group.studentsLoading) {
        if (group.studentsError) studentSummary = group.studentsError
        else if (!group.students.length) studentSummary = 'No students assigned'
        else studentSummary = group.students.map(student => student.name).join(', ')
    }

    return <div className="group-line">
        <span className={`group-mark shade-${index % 3}`}>{group.name.slice(-1)}</span>
        <span className="group-line-copy">
            <strong>{group.name}</strong>
            <small>{group.className}</small>
            <small className={`group-students ${group.studentsError ? 'error' : ''}`}>{studentSummary}</small>
        </span>
        <ArrowRight size={15} className="subtle-arrow" />
    </div>
}

function GroupsView({ groups, loading, error, onManage }) {
    return <div className="content-wrap">
        <PageHeading eyebrow="Class management" title="Groups" description="Groups assigned to your courses." action={<Button variant="primary" onClick={onManage}><Plus size={16} /> Create group</Button>} />
        <div className="group-list">
            {groups.map((group, index) => <GroupLine group={group} index={index} key={group.groupId} />)}
            {loading && <p className="empty-row">Loading groups…</p>}
            {!loading && error && <p className="empty-row">{error}</p>}
            {!loading && !error && !groups.length && <p className="empty-row">No groups found for this teacher.</p>}
        </div>
    </div>
}

function QuizzesView({ quizzes, quizLoading, quizLoadError, onCreate, onEdit, onAssign, onView, onDelete }) {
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
            <Button type="button" variant="primary" onClick={() => onAssign(quiz)}>Assign quiz</Button>
        </div>
    </Modal>
}

function Status({ children }) {
    return <span className={`status ${children === 'Draft' ? 'draft' : ''}`}><span />{children}</span>
}

function ScoresView({ groups, classAverages, studentScores, studentAverageScores, loading, error }) {
    const [selectedGroupName, setSelectedGroupName] = useState('')

    const completedScores = studentScores.filter(score => score.score !== null && score.score !== undefined)
    const quizNames = [...new Set(completedScores.map(score => score.quiz_name))]
    const selectedGroupScores = completedScores.filter(score => score.group_name === selectedGroupName)

    if (loading) {
        return <div className="content-wrap"><PageHeading eyebrow="Results" title="Scores" description="Review quiz performance across courses and groups." /><p className="empty-row">Loading scores…</p></div>
    }

    if (error) {
        return <div className="content-wrap"><PageHeading eyebrow="Results" title="Scores" description="Review quiz performance across courses and groups." /><p className="empty-row">{error}</p></div>
    }

    if (selectedGroupName) {
        const quizResults = [...new Set(selectedGroupScores.map(score => score.quiz_name))]

        return <div className="content-wrap">
            <PageHeading eyebrow="Group results" title={selectedGroupName} description="Scores for quizzes completed by this group." action={<Button onClick={() => setSelectedGroupName('')}>← All quizzes</Button>} />
            {quizResults.length ? quizResults.map(quizName => {
                const scoresForQuiz = selectedGroupScores.filter(score => score.quiz_name === quizName)
                const classAverage = classAverages.find(average => average.title && scoresForQuiz[0]?.section === average.section)

                return <section className="score-detail-section" key={quizName}>
                    <SectionTitle title={quizName} description={classAverage ? `Class average: ${Number(classAverage.class_average).toFixed(2)}` : 'Class average unavailable'} />
                    <div className="score-table">
                        <div className="score-header score-detail-header"><span>Student</span><span>Quiz score</span><span>All-quizzes average</span></div>
                        {scoresForQuiz.map((score, index) => <div className="score-row score-detail-row" key={`${score.student_name}-${index}`}>
                            <span><strong>{score.student_name}</strong></span>
                            <span><strong>{score.score}</strong></span>
                            <span><strong>{(() => {
                                const average = studentAverageScores.find(item =>
                                    item.student_name === score.student_name
                                )?.average_score
                                return average === null || average === undefined ? '—' : Number(average).toFixed(2)
                            })()}</strong></span>
                        </div>)}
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
                const completedGroups = [...new Set(quizScores.map(score => score.group_name))]
                const quizSections = [...new Set(quizScores.map(score => score.section))]
                const matchingAverages = classAverages.filter(average => quizSections.includes(average.section))
                const classAverage = matchingAverages.length
                    ? matchingAverages.reduce((sum, average) => sum + Number(average.class_average), 0) / matchingAverages.length
                    : null

                return <div className="score-row score-overview-row" key={quizName}>
                    <span><strong>{quizName}</strong><small>{quizScores.length} student results</small></span>
                    <span><strong>{classAverage === null ? '—' : classAverage.toFixed(2)}</strong></span>
                    <span>{completedGroups.length}</span>
                </div>
            }) : <p className="empty-row">No quiz scores found.</p>}
        </div>

        <SectionTitle title="Groups" description="Choose a group to drill into its quiz results." />
        <div className="group-list">
            {[...new Set(completedScores.map(score => score.group_name))].map((groupName, index) => {
                const groupScores = completedScores.filter(score => score.group_name === groupName)
                const completedQuizzes = [...new Set(groupScores.map(score => score.quiz_name))]

                return <button className="group-line score-group-line" key={groupName} onClick={() => setSelectedGroupName(groupName)}>
                    <span className={`group-mark shade-${index % 3}`}>{groupName.slice(-1)}</span>
                    <span className="group-line-copy"><strong>{groupName}</strong><small>{completedQuizzes.length} quiz{completedQuizzes.length === 1 ? '' : 'zes'} completed</small></span>
                    <ArrowRight size={15} className="subtle-arrow" />
                </button>
            })}
            {!completedScores.length && <p className="empty-row">No groups with completed quizzes found.</p>}
        </div>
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