const assert = require('node:assert/strict')
const { test, mock } = require('node:test')
const db = require('../backend/db')

let activePool
db.getPool = mock.fn(async () => activePool)

const controller = require('../backend/quizController')

function rows(items) {
    return [[items]]
}

function inserted(item) {
    return [[[item]]]
}

function changed(affectedRows = 1) {
    return [{ affectedRows }]
}

function setupConnection(queryResults = []) {
    const pendingResults = [...queryResults]
    const connection = {
        query: mock.fn(async () => {
            if (pendingResults.length === 0) throw new Error('Unexpected database query')
            const result = pendingResults.shift()
            if (result instanceof Error) throw result
            return result
        }),
        beginTransaction: mock.fn(async () => { }),
        commit: mock.fn(async () => { }),
        rollback: mock.fn(async () => { }),
        release: mock.fn()
    }
    activePool = { getConnection: mock.fn(async () => connection) }
    return connection
}

function response() {
    return {
        statusCode: undefined,
        body: undefined,
        status: mock.fn(function (statusCode) {
            this.statusCode = statusCode
            return this
        }),
        json: mock.fn(function (body) {
            this.body = body
            return this
        })
    }
}

async function call(handler, { params = {}, body = {} } = {}) {
    const res = response()
    await handler({ params, body }, res)
    return res
}

function assertResponse(res, statusCode, body) {
    assert.equal(res.statusCode, statusCode)
    assert.deepEqual(res.body, body)
}

function assertQuery(connection, index, sql, args) {
    assert.deepEqual(connection.query.mock.calls[index].arguments, [sql, args])
}

async function assertInvalidRequest(handler, request, message) {
    setupConnection()
    const res = await call(handler, request)

    assertResponse(res, 400, message)
    assert.equal(activePool.getConnection.mock.callCount(), 0)
}

test('assignQuiz assigns the quiz to every course group and commits', async () => {
    const groups = [{ group_id: 2 }, { group_id: 7 }]
    const connection = setupConnection([rows(groups), changed(), changed()])

    const res = await call(controller.assignQuiz, { body: { quizId: 11, classId: 8, section: 2 } })

    assertResponse(res, 200, { quiz: 11, groups })
    assertQuery(connection, 0, 'CALL GetCourseGroups(?, ?)', [8, 2])
    assertQuery(connection, 1, 'CALL AssignQuiz(?, ?)', [2, 11])
    assertQuery(connection, 2, 'CALL AssignQuiz(?, ?)', [7, 11])
    assert.equal(connection.commit.mock.callCount(), 1)
    assert.equal(connection.rollback.mock.callCount(), 0)
})

test('createQuiz creates questions and answer choices in one transaction', async () => {
    const connection = setupConnection([
        inserted({ quiz_id: 11 }),
        inserted({ question_id: 21 }),
        changed(),
        changed()
    ])

    const res = await call(controller.createQuiz, {
        body: {
            quizName: 'Review',
            questions: [{
                questionText: 'Which is relational?',
                choices: [
                    { answerText: 'SQL', isCorrect: true },
                    { answerText: 'HTML', isCorrect: false }
                ]
            }]
        }
    })

    assertResponse(res, 200, { quizId: 11 })
    assertQuery(connection, 0, 'CALL CreateQuiz(?)', ['Review'])
    assertQuery(connection, 1, 'CALL CreateQuestion(?, ?)', [11, 'Which is relational?'])
    assertQuery(connection, 2, 'CALL CreateAnswerChoice(?, ?, ?)', [21, 'SQL', true])
    assertQuery(connection, 3, 'CALL CreateAnswerChoice(?, ?, ?)', [21, 'HTML', false])
    assert.equal(connection.commit.mock.callCount(), 1)
})

test('getAllQuizzes returns available quizzes', async () => {
    const quizzes = [{ quiz_id: 11, name: 'Review' }]
    const connection = setupConnection([rows(quizzes)])

    const res = await call(controller.getAllQuizzes)

    assertResponse(res, 200, { quizzes })
    assertQuery(connection, 0, 'CALL GetAllQuizzes()', [])
})

test('getQuizAssignment returns quiz sections', async () => {
    const sections = [{ course_id: 8, section: 2 }]
    const connection = setupConnection([rows(sections)])

    const res = await call(controller.getQuizAssignment, { params: { quiz_id: '11' } })

    assertResponse(res, 200, { sections })
    assertQuery(connection, 0, 'CALL GetQuizAssignments(?)', ['11'])
})

test('updateQuizQuestion updates the question text', async () => {
    const connection = setupConnection([changed()])

    const res = await call(controller.updateQuizQuestion, {
        body: { quizId: 11, questionId: 21, questionText: 'Updated question' }
    })

    assertResponse(res, 200, 'success')
    assertQuery(connection, 0, 'CALL UpdateQuizQuestion(?, ?, ?)', [11, 21, 'Updated question'])
})

test('updateQuizAnswerChoice updates answer text and correctness', async () => {
    const connection = setupConnection([changed()])

    const res = await call(controller.updateQuizAnswerChoice, {
        body: { answerId: 31, questionId: 21, answerText: 'SQL', isCorrect: true }
    })

    assertResponse(res, 200, 'success')
    assertQuery(connection, 0, 'CALL UpdateQuizAnswerChoice(?, ?, ?, ?)', [31, 21, 'SQL', true])
})

test('updateQuizTitle updates the quiz name', async () => {
    const connection = setupConnection([changed()])

    const res = await call(controller.updateQuizTitle, {
        body: { quizId: 11, quizName: 'Final review' }
    })

    assertResponse(res, 200, 'success')
    assertQuery(connection, 0, 'CALL UpdateQuizTitle(?, ?)', [11, 'Final review'])
})

test('addQuizQuestion creates a question and returns answer IDs', async () => {
    const connection = setupConnection([
        inserted({ question_id: 21 }),
        inserted({ answer_id: 31 }),
        inserted({ answer_id: 32 })
    ])

    const res = await call(controller.addQuizQuestion, {
        body: {
            quizId: 11,
            question: {
                questionText: 'New question',
                choices: [
                    { answerText: 'A', isCorrect: true },
                    { answerText: 'B', isCorrect: false }
                ]
            }
        }
    })

    assertResponse(res, 200, { quizId: 11, questionId: 21, choiceIds: [31, 32] })
    assertQuery(connection, 0, 'CALL CreateQuestion(?, ?)', [11, 'New question'])
    assertQuery(connection, 1, 'CALL CreateAnswerChoice(?, ?, ?)', [21, 'A', true])
    assertQuery(connection, 2, 'CALL CreateAnswerChoice(?, ?, ?)', [21, 'B', false])
    assert.equal(connection.commit.mock.callCount(), 1)
})

test('deleteQuizQuestion deletes a question', async () => {
    const connection = setupConnection([[]])

    const res = await call(controller.deleteQuizQuestion, { body: { quizId: 11, questionId: 21 } })

    assertResponse(res, 200, 'success')
    assertQuery(connection, 0, 'CALL DeleteQuizQuestion(?, ?)', [11, 21])
})

test('deleteQuiz deletes a quiz', async () => {
    const connection = setupConnection([[]])

    const res = await call(controller.deleteQuiz, { body: { quizId: 11 } })

    assertResponse(res, 200, 'success')
    assertQuery(connection, 0, 'CALL DeleteQuiz(?)', [11])
})

test('getStudentQuiz returns assignments for a student', async () => {
    const quizzes = [{ quiz_id: 11, name: 'Review' }]
    const connection = setupConnection([rows(quizzes)])

    const res = await call(controller.getStudentQuiz, { params: { studentId: '12' } })

    assertResponse(res, 200, { quizzes })
    assertQuery(connection, 0, 'CALL GetStudentQuizAssignments(?)', ['12'])
})

test('getQuiz returns quiz questions and choices', async () => {
    const quiz = [{ quiz_id: 11, name: 'Review' }]
    const connection = setupConnection([rows(quiz)])

    const res = await call(controller.getQuiz, { params: { quizId: '11' } })

    assertResponse(res, 200, { quiz })
    assertQuery(connection, 0, 'CALL GetQuiz(?)', ['11'])
})

test('assignQuiz rejects an ID with the wrong type', async () => {
    await assertInvalidRequest(controller.assignQuiz, { body: { quizId: '11', classId: 8, section: 2 } }, 'Valid quiz, class, and section IDs are required')
})

test('createQuiz rejects a nonboolean answer correctness value', async () => {
    await assertInvalidRequest(
        controller.createQuiz,
        { body: { quizName: 'Review', questions: [{ questionText: 'Q', choices: [{ answerText: 'A', isCorrect: 'true' }] }] } },
        'A quiz name and valid questions are required'
    )
})

test('getQuizAssignment rejects a nonnumeric quiz ID', async () => {
    await assertInvalidRequest(controller.getQuizAssignment, { params: { quiz_id: 'bad' } }, 'A valid quiz ID is required')
})

test('updateQuizQuestion rejects a string question ID', async () => {
    await assertInvalidRequest(controller.updateQuizQuestion, { body: { quizId: 11, questionId: '21', questionText: 'Question' } }, 'Valid quiz ID, question ID, and question text are required')
})

test('updateQuizAnswerChoice rejects a nonboolean correctness value', async () => {
    await assertInvalidRequest(controller.updateQuizAnswerChoice, { body: { answerId: 31, questionId: 21, answerText: 'A', isCorrect: 1 } }, 'Valid answer ID, question ID, answer text, and correctness are required')
})

test('updateQuizTitle rejects a missing quiz name', async () => {
    await assertInvalidRequest(controller.updateQuizTitle, { body: { quizId: 11 } }, 'A valid quiz ID and quiz name are required')
})

test('addQuizQuestion rejects choices with the wrong type', async () => {
    await assertInvalidRequest(controller.addQuizQuestion, { body: { quizId: 11, question: { questionText: 'Q', choices: 'A' } } }, 'A valid quiz ID and question are required')
})

test('deleteQuizQuestion rejects a missing question ID', async () => {
    await assertInvalidRequest(controller.deleteQuizQuestion, { body: { quizId: 11 } }, 'Valid quiz and question IDs are required')
})

test('deleteQuiz rejects a nonpositive quiz ID', async () => {
    await assertInvalidRequest(controller.deleteQuiz, { body: { quizId: 0 } }, 'A valid quiz ID is required')
})

test('getStudentQuiz rejects a malformed student ID', async () => {
    await assertInvalidRequest(controller.getStudentQuiz, { params: { studentId: '12x' } }, 'A valid student ID is required')
})

test('getQuiz rejects a missing quiz ID', async () => {
    await assertInvalidRequest(controller.getQuiz, { params: {} }, 'A valid quiz ID is required')
})