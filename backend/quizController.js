const { getPool } = require('./db')

async function assignQuiz(req, res) {
    const quizId = req.body.quizId
    const classId = req.body.classId
    const section = req.body.section
    let conn
    let groups
    let error

    try {
        conn = await (await getPool()).getConnection()
        await conn.beginTransaction()

        groups = (await conn.query('CALL GetCourseGroups(?, ?)', [classId, section]))[0][0]
        for (const group of groups) {
            await conn.query('CALL AssignQuiz(?, ?)', [group.group_id, quizId])
        }
        conn.commit()

    } catch (err) {
        console.log(`error assigning quiz ${err}`)
        await conn.rollback()
        error = true

        if (err.code === 'ER_DUP_ENTRY') {
            res.status(400).json('Quiz already assigned')
        } else {
            res.status(500).json('Error assigning quiz')
        }
    } finally {
        conn.release()
    }

    if (!error) {
        res.status(200).json({
            quiz: quizId,
            groups: groups
        })
    }

    return
}

/*
questions: [
    {
        questionText: ''
        choices: [
            answerText: ''
            isCorrect: true | false
        ]
    }
]
*/
async function createQuiz(req, res) {
    const quizName = req.body.quizName
    const questions = req.body.questions

    let conn
    let error
    let quizId

    try {
        conn = await (await getPool()).getConnection()
        await conn.beginTransaction()

        quizId = (await conn.query('CALL CreateQuiz(?)', [quizName]))[0][0][0].quiz_id

        for (const question of questions) {
            const questionId = (await conn.query('CALL CreateQuestion(?, ?)', [quizId, question.questionText]))[0][0][0].question_id
            for (const choice of question.choices) {
                await conn.query('CALL CreateAnswerChoice(?, ?, ?)', [questionId, choice.answerText, choice.isCorrect])
            }
        }
        conn.commit()

    } catch (err) {
        console.log(`error creating quiz ${err}`)
        await conn.rollback()
        error = true
        res.status(500).json('Error creating quiz')

    } finally {
        conn.release()
    }

    if (!error) {
        res.status(200).json({
            quizId: quizId
        })
    }

    return
}

async function getAllQuizzes(req, res) {
    let conn
    let error
    let quizzes

    try {
        conn = await (await getPool()).getConnection()
        quizzes = (await conn.query('CALL GetAllQuizzes()', []))[0][0]

    } catch (err) {
        console.log(`error getting quiz ${err}`)
        error = true
        res.status(500).json('Error getting quizzes')

    } finally {
        conn.release()
    }

    if (!error) {
        res.status(200).json({
            quizzes
        })
    }

    return
}

async function getQuizAssignment(req, res) {
    let conn
    let error
    let quizId = req.params.quiz_id
    let sections


    try {
        conn = await (await getPool()).getConnection()
        sections = (await conn.query('CALL GetQuizAssignments(?)', [quizId]))[0][0]

    } catch (err) {
        console.log(`error getting quiz assignments ${err}`)
        error = true
        res.status(500).json('Error getting quiz assignments')

    } finally {
        conn.release()
    }

    if (!error) {
        res.status(200).json({
            sections
        })
    }

    return
}

async function updateQuizQuestion(req, res) {
    let conn
    let error
    let quizId = req.body.quizId
    let questionId = req.body.questionId
    let questionText = req.body.questionText


    try {
        conn = await (await getPool()).getConnection()
        results = (await conn.query('CALL UpdateQuizQuestion(?, ?, ?)', [quizId, questionId, questionText]))[0]
        if (results.affectedRows == 0) {
            throw Error('Unable to update quiz question')
        }

    } catch (err) {
        console.log(`Error updating quiz question ${err}`)
        error = true
        res.status(500).json('Error updating quiz question')

    } finally {
        conn.release()
    }

    if (!error) {
        res.status(200).json('success')
    }

    return
}

async function updateQuizAnswerChoice(req, res) {
    let conn
    let error
    let answerId = req.body.answerId
    let questionId = req.body.questionId
    let answerText = req.body.answerText
    let isCorrect = req.body.isCorrect

    console.log(answerId)
    console.log(questionId)


    try {
        conn = await (await getPool()).getConnection()
        results = (await conn.query('CALL UpdateQuizAnswerChoice(?, ?, ?, ?)', [answerId, questionId, answerText, isCorrect]))[0]
        if (results.affectedRows == 0) {
            throw Error('Unable to update quiz answer')
        }


    } catch (err) {
        console.log(`error updating quiz answer ${err}`)
        error = true
        res.status(500).json('Error updaint quiz answer')

    } finally {
        conn.release()
    }

    if (!error) {
        res.status(200).json('success')
    }

    return
}

async function updateQuizTitle(req, res) {
    let conn
    let error
    let quizId = req.body.quizId
    let quizName = req.body.quizName


    try {
        conn = await (await getPool()).getConnection()
        results = (await conn.query('CALL UpdateQuizTitle(?, ?)', [quizId, quizName]))[0]
        if (results.affectedRows == 0) {
            throw Error('Unable to update quiz title')
        }


    } catch (err) {
        console.log(`error updating quiz title ${err}`)
        error = true
        res.status(500).json('Error updating quiz title')

    } finally {
        conn.release()
    }

    if (!error) {
        res.status(200).json('success')
    }

    return
}

async function addQuizQuestion(req, res) {
    const quizId = req.body.quizId
    const question = req.body.question

    let conn
    let error
    let questionId
    let choiceIds

    try {
        conn = await (await getPool()).getConnection()
        await conn.beginTransaction()

        questionId = (await conn.query('CALL CreateQuestion(?, ?)', [quizId, question.questionText]))[0][0][0].question_id
        choiceIds = []
        for (const choice of question.choices) {
            const answerId = (await conn.query('CALL CreateAnswerChoice(?, ?, ?)', [questionId, choice.answerText, choice.isCorrect]))[0][0][0].answer_id
            choiceIds.push(answerId)
        }

        await conn.commit()

    } catch (err) {
        console.log(`error creating quiz ${err}`)
        await conn.rollback()
        error = true
        res.status(500).json('Error creating quiz')

    } finally {
        conn.release()
    }

    if (!error) {
        res.status(200).json({
            quizId,
            questionId,
            choiceIds
        })
    }

    return
}

async function deleteQuizQuestion(req, res) {
    let conn
    let error
    let quizId = req.body.quizId
    let questionId = req.body.questionId


    try {
        conn = await (await getPool()).getConnection()
        results = (await conn.query('CALL DeleteQuizQuestion(?, ?)', [quizId, questionId]))
    } catch (err) {
        console.log(`Error deleting quiz question ${err}`)
        error = true
        res.status(500).json('Error deleting quiz question')

    } finally {
        conn.release()
    }

    if (!error) {
        res.status(200).json('success')
    }

    return
}

async function deleteQuiz(req, res) {
    let conn
    let error
    let quizId = req.body.quizId


    try {
        conn = await (await getPool()).getConnection()
        results = (await conn.query('CALL DeleteQuiz(?)', [quizId]))[0]

    } catch (err) {
        console.log(`Error deleting quiz ${err}`)
        error = true
        res.status(500).json('Error deleting quiz')

    } finally {
        conn.release()
    }

    if (!error) {
        res.status(200).json('success')
    }

    return
}

async function getStudentQuiz(req, res) {
    let conn
    let error
    const studentId = req.params.studentId
    let quizzes


    try {
        conn = await (await getPool()).getConnection()
        quizzes = (await conn.query('CALL GetStudentQuizAssignments(?)', [studentId]))[0][0]

    } catch (err) {
        console.log(`error getting quiz assignments ${err}`)
        error = true
        res.status(500).json('Error getting quiz assignments')

    } finally {
        conn.release()
    }

    if (!error) {
        res.status(200).json({
            quizzes
        })
    }

    return
}

async function getQuiz(req, res) {
    let conn
    let error
    const quizId = req.params.quizId
    let quiz


    try {
        conn = await (await getPool()).getConnection()
        quiz = (await conn.query('CALL GetQuiz(?)', [quizId]))[0][0]

    } catch (err) {
        console.log(`error getting quiz ${err}`)
        error = true
        res.status(500).json('Error getting quiz')

    } finally {
        conn.release()
    }

    if (!error) {
        res.status(200).json({
            quiz
        })
    }

    return
}

module.exports = { assignQuiz, createQuiz, getAllQuizzes, getQuizAssignment, updateQuizQuestion, updateQuizAnswerChoice, updateQuizTitle, addQuizQuestion, deleteQuizQuestion, deleteQuiz, getStudentQuiz, getQuiz }