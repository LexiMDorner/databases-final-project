import { useState } from 'react'
import { ArrowRight, Check, FileQuestion, Sparkles, Users } from 'lucide-react'
import { Button, SectionTitle, Status } from '../components/shared.jsx'

export const demoQuestions = [
    { prompt: 'Which structure contains the cell’s genetic material?', choices: ['Cell membrane', 'Nucleus', 'Ribosome', 'Golgi apparatus'], answer: 1, hint: 'Look for the organelle that stores DNA.' },
    { prompt: 'What is the main role of the cell membrane?', choices: ['Produce energy', 'Store genetic material', 'Control what enters and leaves', 'Build proteins'], answer: 2, hint: 'This structure acts as a selective boundary.' },
    { prompt: 'Which organelle is best known for releasing usable energy?', choices: ['Mitochondrion', 'Vacuole', 'Nucleus', 'Cell wall'], answer: 0, hint: 'Its nickname is the cell’s powerhouse.' }
]

export function StudentHomePage({ assignments, loading, error, completed, onStart }) {
    return <div className="content-wrap student-content">
        <section className="student-banner"><div><div className="eyebrow">Your classroom</div><h1>Ready when you are, Alice.</h1><p>Start an assigned scratch-off quiz and keep working until you reveal the right answer.</p></div><span className="class-tag"><Users size={16} /> Alice's assigned courses</span></section>
        <SectionTitle title="Assigned to you" description="Quizzes assigned to your groups and course sections." action={<Status>{loading ? 'Loading' : `${assignments.length} assigned`}</Status>} />
        {loading && <p className="empty-row">Loading your assigned quizzes…</p>}
        {error && <p className="empty-row" role="alert">{error}</p>}
        {!loading && !error && !assignments.length && <p className="empty-row">No quizzes are currently assigned to Alice Brown.</p>}
        {!loading && !error && assignments.map(assignment => <div className="student-assignment" key={`${assignment.quiz_id}:${assignment.course_title}:${assignment.section}`}>
            <span className="quiz-icon"><FileQuestion size={17} /></span>
            <div className="assignment-copy"><h3>{assignment.quiz?.title || `Quiz ${assignment.quiz_id}`}</h3><p>{assignment.quiz?.questions.length ?? 0} questions · Multiple choice · Scratch-off</p><div className="progress-track"><span style={{ width: completed ? '100%' : '0%' }} /></div></div>
            <div className="due-copy"><strong>{completed ? 'Completed' : 'Assigned'}</strong><small>{completed ? 'Score available' : 'Ready to start'}</small></div>
            <Button variant="primary" disabled={!assignment.quiz} onClick={() => onStart(assignment.quiz)}>{completed ? 'Try again' : assignment.quizError ? 'Unavailable' : 'Start quiz'} <ArrowRight size={15} /></Button>
        </div>)}
        <section className="scoring-note"><span><Sparkles size={17} /></span><div><strong>How scoring works</strong><p>Every answer you select adds one point, whether it is right or wrong. The goal is the lowest score, so take your time and scratch off each answer.</p></div></section>
    </div>
}

export function StudentQuizPage({ quiz, completed, questionIndex, score, onAnswer, onNext }) {
    const [wrongChoice, setWrongChoice] = useState(null)
    const questions = quiz?.questions.map(item => ({
        prompt: item.questionText,
        choices: item.choices.map(choice => choice.answerText),
        answer: item.choices.findIndex(choice => choice.isCorrect),
        hint: 'Try another answer.'
    })) || demoQuestions
    const question = questions[questionIndex]

    function chooseAnswer(index) {
        if (wrongChoice === 'correct') return
        onAnswer(index === question.answer)
        setWrongChoice(index === question.answer ? 'correct' : index)
    }

    function nextQuestion() {
        setWrongChoice(null)
        onNext()
    }

    if (completed) {
        return <section className="result-panel"><span className="result-mark"><Check size={23} /></span><div className="eyebrow">Quiz complete</div><h1>You found every answer.</h1><p>{quiz?.title || 'Cell Structure Check-in'}</p><div className="result-score"><strong>{score}</strong><span>points total</span></div><div className="result-breakdown"><div><strong>{questions.length}</strong>Questions</div><div><strong>{score}</strong>Total tries</div><div><strong>{(score / questions.length).toFixed(1)}</strong>Tries per question</div></div><p className="result-note">Your score includes every answer you selected, including incorrect tries. The goal is the lowest score.</p><Button onClick={onNext}>Back to my quizzes</Button></section>
    }

    return <div className="quiz-stage">
        <div className="quiz-topline"><span>{quiz?.title || 'Cell Structure Check-in'}</span><span className="quiz-score">Score so far <strong>{score}</strong></span></div>
        <div className="progress-track quiz-progress"><span style={{ width: `${Math.round(questionIndex / questions.length * 100)}%` }} /></div>
        <section className="question-card">
            <div className="question-index">Question {questionIndex + 1} of {questions.length}</div><h1>{question.prompt}</h1>
            <div className="answer-list">{question.choices.map((choice, index) => {
                const isWrong = wrongChoice === index
                const isCorrect = wrongChoice === 'correct' && index === question.answer
                return <button key={choice} className={`answer-option ${isWrong ? 'wrong' : ''} ${isCorrect ? 'correct' : ''}`} disabled={wrongChoice === 'correct'} onClick={() => chooseAnswer(index)}><span className="answer-letter">{String.fromCharCode(65 + index)}</span>{choice}</button>
            })}</div>
            <p className={`answer-feedback ${wrongChoice === 'correct' ? 'success' : ''}`} aria-live="polite">{wrongChoice === 'correct' ? 'That’s right. Nice work.' : wrongChoice !== null ? question.hint : 'Choose an answer to reveal whether it is correct.'}</p>
            <div className="quiz-foot"><span>Every pick counts as one point. <strong>Lowest score wins.</strong></span>{wrongChoice === 'correct' && <Button variant="primary" onClick={nextQuestion}>{questionIndex === questions.length - 1 ? 'See my score' : 'Next question'} <ArrowRight size={15} /></Button>}</div>
        </section>
    </div>
}
