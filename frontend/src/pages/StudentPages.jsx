import { useState } from 'react'
import { ArrowRight, Check, CircleHelp, FileQuestion, Sparkles, Users } from 'lucide-react'
import { Button, SectionTitle, Status } from '../components/shared.jsx'

export const demoQuestions = [
    { prompt: 'Which structure contains the cell’s genetic material?', choices: ['Cell membrane', 'Nucleus', 'Ribosome', 'Golgi apparatus'], answer: 1, hint: 'Look for the organelle that stores DNA.' },
    { prompt: 'What is the main role of the cell membrane?', choices: ['Produce energy', 'Store genetic material', 'Control what enters and leaves', 'Build proteins'], answer: 2, hint: 'This structure acts as a selective boundary.' },
    { prompt: 'Which organelle is best known for releasing usable energy?', choices: ['Mitochondrion', 'Vacuole', 'Nucleus', 'Cell wall'], answer: 0, hint: 'Its nickname is the cell’s powerhouse.' }
]

export function StudentHomePage({ completed, onStart }) {
    return <div className="content-wrap student-content">
        <section className="student-banner"><div><div className="eyebrow">Your classroom</div><h1>Ready when you are, Jordan.</h1><p>Start your assigned scratch-off quiz and keep working until you reveal the right answer.</p></div><span className="class-tag"><Users size={16} /> Introduction to Biology</span></section>
        <SectionTitle title="Assigned to you" description="Assignment information shown here is a local example." action={<Status>1 active</Status>} />
        <div className="student-assignment"><span className="quiz-icon"><FileQuestion size={17} /></span><div className="assignment-copy"><h3>Cell Structure Check-in</h3><p>3 questions · Multiple choice · Scratch-off</p><div className="progress-track"><span style={{ width: completed ? '100%' : '0%' }} /></div></div><div className="due-copy"><strong>{completed ? 'Completed' : 'Due today'}</strong><small>{completed ? 'Score available' : '3:00 PM'}</small></div><Button variant="primary" onClick={onStart}>{completed ? 'Try demo again' : 'Start quiz'} <ArrowRight size={15} /></Button></div>
        <section className="scoring-note"><span><Sparkles size={17} /></span><div><strong>How scoring works</strong><p>Every answer you select adds one point, whether it is right or wrong. The goal is the lowest score, so take your time and scratch off each answer.</p></div></section>
        <p className="data-todo"><CircleHelp size={15} /> TODO: Add student identity, assigned-quiz, and progress read endpoints.</p>
    </div>
}

export function StudentQuizPage({ completed, questionIndex, score, onAnswer, onNext }) {
    const [wrongChoice, setWrongChoice] = useState(null)
    const question = demoQuestions[questionIndex]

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
        return <section className="result-panel"><span className="result-mark"><Check size={23} /></span><div className="eyebrow">Quiz complete</div><h1>You found every answer.</h1><p>Cell Structure Check-in · Introduction to Biology</p><div className="result-score"><strong>{score}</strong><span>points total</span></div><div className="result-breakdown"><div><strong>{demoQuestions.length}</strong>Questions</div><div><strong>{score}</strong>Total tries</div><div><strong>{(score / demoQuestions.length).toFixed(1)}</strong>Tries per question</div></div><p className="result-note">Your score includes every answer you selected, including incorrect tries. The goal is the lowest score.</p><Button onClick={onNext}>Back to my quizzes</Button></section>
    }

    return <div className="quiz-stage">
        <div className="quiz-topline"><span>Introduction to Biology <i>/</i> Cell Structure Check-in</span><span className="quiz-score">Score so far <strong>{score}</strong></span></div>
        <div className="progress-track quiz-progress"><span style={{ width: `${Math.round(questionIndex / demoQuestions.length * 100)}%` }} /></div>
        <section className="question-card">
            <div className="question-index">Question {questionIndex + 1} of {demoQuestions.length}</div><h1>{question.prompt}</h1>
            <div className="answer-list">{question.choices.map((choice, index) => {
                const isWrong = wrongChoice === index
                const isCorrect = wrongChoice === 'correct' && index === question.answer
                return <button key={choice} className={`answer-option ${isWrong ? 'wrong' : ''} ${isCorrect ? 'correct' : ''}`} disabled={wrongChoice === 'correct'} onClick={() => chooseAnswer(index)}><span className="answer-letter">{String.fromCharCode(65 + index)}</span>{choice}</button>
            })}</div>
            <p className={`answer-feedback ${wrongChoice === 'correct' ? 'success' : ''}`} aria-live="polite">{wrongChoice === 'correct' ? 'That’s right. Nice work.' : wrongChoice !== null ? question.hint : 'Choose an answer to reveal whether it is correct.'}</p>
            <div className="quiz-foot"><span>Every pick counts as one point. <strong>Lowest score wins.</strong></span>{wrongChoice === 'correct' && <Button variant="primary" onClick={nextQuestion}>{questionIndex === demoQuestions.length - 1 ? 'See my score' : 'Next question'} <ArrowRight size={15} /></Button>}</div>
        </section>
        <p className="data-todo"><CircleHelp size={15} /> TODO: Load the assigned quiz and save attempts through quiz-taking endpoints.</p>
    </div>
}
