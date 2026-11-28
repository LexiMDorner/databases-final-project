const assert = require('node:assert/strict')
const { test, mock } = require('node:test')
const db = require('../backend/db')

let activePool
db.getPool = mock.fn(async () => activePool)

const controller = require('../backend/scoreController')

function rows(items) {
    return [[items]]
}

function setupConnection(queryResult) {
    const connection = {
        query: mock.fn(async () => queryResult),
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

async function call(handler) {
    const res = response()
    await handler({}, res)
    return res
}

function assertResponse(res, body) {
    assert.equal(res.statusCode, 200)
    assert.deepEqual(res.body, body)
}

test('getStudentScores returns score rows', async () => {
    const students = [{ student_id: 12, score: 9 }]
    const connection = setupConnection(rows(students))
    const res = await call(controller.getStudentScores)

    assertResponse(res, { students })
    assert.deepEqual(connection.query.mock.calls[0].arguments, ['CALL GetStudentScores()'])
    assert.equal(connection.release.mock.callCount(), 1)
})

test('getAvgScore returns class averages', async () => {
    const scores = [{ course_id: 8, average: 8.5 }]
    const connection = setupConnection(rows(scores))
    const res = await call(controller.getAvgScore)

    assertResponse(res, { scores })
    assert.deepEqual(connection.query.mock.calls[0].arguments, ['CALL GetClassAverage()', []])
})

test('getStudentAverageScore returns student averages', async () => {
    const scores = [{ student_id: 12, average: 8.5 }]
    const connection = setupConnection(rows(scores))
    const res = await call(controller.getStudentAverageScore)

    assertResponse(res, { scores })
    assert.deepEqual(connection.query.mock.calls[0].arguments, ['CALL GetStudentAverageScore()', []])
})