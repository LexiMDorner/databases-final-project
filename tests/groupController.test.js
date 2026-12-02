const assert = require('node:assert/strict')
const { test, mock } = require('node:test')
const db = require('../backend/db')

let activePool
db.getPool = mock.fn(async () => activePool)

const controller = require('../backend/groupController')

function rows(items) {
    return [[items]]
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

test('getGroupsByTeacher returns groups annotated with course details', async () => {
    const connection = setupConnection([
        rows([{ course_id: 8, title: 'Databases', section: 2 }]),
        rows([{ group_id: 3, name: 'Team A' }])
    ])

    const res = await call(controller.getGroupsByTeacher, { params: { teacherId: '5' } })

    assertResponse(res, 200, {
        groups: [{ group_id: 3, name: 'Team A', course_id: 8, course_title: 'Databases', section: 2 }]
    })
    assertQuery(connection, 0, 'CALL GetTeacherCourses(?)', [5])
    assertQuery(connection, 1, 'CALL GetCourseGroups(?, ?)', [8, 2])
    assert.equal(connection.release.mock.callCount(), 1)
})

test('getGroupsByTeacher rejects an invalid teacher ID without querying', async () => {
    const connection = setupConnection()

    const res = await call(controller.getGroupsByTeacher, { params: { teacherId: '0' } })

    assertResponse(res, 400, 'Invalid teacher ID')
    assert.equal(activePool.getConnection.mock.callCount(), 0)
    assert.equal(connection.query.mock.calls.length, 0)
})

test('getStudentInGroup returns the group students', async () => {
    const students = [{ student_id: 12, name: 'Sam' }]
    const connection = setupConnection([rows(students)])

    const res = await call(controller.getStudentInGroup, { params: { groupId: '4' } })

    assertResponse(res, 200, { students })
    assertQuery(connection, 0, 'CALL GetStudentGroups(?)', [4])
})

test('addStudentToGroup updates membership', async () => {
    const connection = setupConnection([changed()])

    const res = await call(controller.addStudentToGroup, { body: { groupId: 4, studentId: 12 } })

    assertResponse(res, 200, 'success')
    assertQuery(connection, 0, 'CALL AddStudentToGroup(?, ?)', [12, 4])
})

test('removeStudentFromGroup updates membership', async () => {
    const connection = setupConnection([changed()])

    const res = await call(controller.removeStudentFromGroup, { body: { groupId: 4, studentId: 12 } })

    assertResponse(res, 200, 'success')
    assertQuery(connection, 0, 'CALL RemoveStudentFromGroup(?, ?)', [12, 4])
})

test('removeGroup deletes the group', async () => {
    const connection = setupConnection([changed()])

    const res = await call(controller.removeGroup, { body: { groupId: 4 } })

    assertResponse(res, 200, 'success')
    assertQuery(connection, 0, 'CALL RemoveGroup(?)', [4])
})

test('createGroup trims the name and returns the created ID', async () => {
    const connection = setupConnection([[[[{ group_id: 9 }]]]])

    const res = await call(controller.createGroup, {
        body: { groupName: '  Team B  ', courseId: '8', section: '2' }
    })

    assertResponse(res, 200, { groupId: 9 })
    assertQuery(connection, 0, 'CALL CreateGroup(?, ?, ?)', ['Team B', 8, 2])
})

test('createGroup rejects invalid input without acquiring a connection', async () => {
    const connection = setupConnection()

    const res = await call(controller.createGroup, {
        body: { groupName: '   ', courseId: 0, section: 'bad' }
    })

    assertResponse(res, 400, 'Group name, course, and section are required')
    assert.equal(activePool.getConnection.mock.callCount(), 0)
    assert.equal(connection.query.mock.calls.length, 0)
})

test('getStudentsByTeacher returns teacher students', async () => {
    const students = [{ student_id: 12, name: 'Sam' }]
    const connection = setupConnection([rows(students)])

    const res = await call(controller.getStudentsByTeacher, { params: { teacherId: '5' } })

    assertResponse(res, 200, { students })
    assertQuery(connection, 0, 'CALL GetTeacherStudents(?)', ['5'])
})

test('getStudentInGroup rejects a nonnumeric group ID', async () => {
    await assertInvalidRequest(controller.getStudentInGroup, { params: { groupId: 'abc' } }, 'A valid group ID is required')
})

test('addStudentToGroup rejects a missing student ID', async () => {
    await assertInvalidRequest(controller.addStudentToGroup, { body: { groupId: 4 } }, 'Valid group and student IDs are required')
})

test('removeStudentFromGroup rejects a string student ID', async () => {
    await assertInvalidRequest(controller.removeStudentFromGroup, { body: { groupId: 4, studentId: '12' } }, 'Valid group and student IDs are required')
})

test('removeGroup rejects a string group ID', async () => {
    await assertInvalidRequest(controller.removeGroup, { body: { groupId: '4' } }, 'A valid group ID is required')
})

test('getStudentsByTeacher rejects a missing teacher ID', async () => {
    await assertInvalidRequest(controller.getStudentsByTeacher, { params: {} }, 'A valid teacher ID is required')
})

test('createGroup rejects a nonstring group name', async () => {
    await assertInvalidRequest(controller.createGroup, { body: { groupName: 4, courseId: 8, section: 2 } }, 'Group name, course, and section are required')
})