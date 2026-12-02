const { getPool } = require('./db')
const { isPositiveInteger, isPositiveIntegerParam, isPositiveIntegerInput } = require('./inputValidation')

async function getGroupsByTeacher(req, res) {
    let conn
    let groups = []
    let error
    const teacherId = Number(req.params.teacherId)

    if (!Number.isInteger(teacherId) || teacherId < 1) {
        return res.status(400).json('Invalid teacher ID')
    }

    try {
        conn = await (await getPool()).getConnection()
        const courses = (await conn.query('CALL GetTeacherCourses(?)', [teacherId]))[0][0]
        for (const course of courses) {
            const courseGroups = (await conn.query('CALL GetCourseGroups(?, ?)', [course.course_id, course.section]))[0][0]
            groups.push(...courseGroups.map(group => ({
                ...group,
                course_id: course.course_id,
                course_title: course.title,
                section: course.section
            })))
        }

    } catch (err) {
        console.log(`error creating quiz ${err}`)
        error = true
        res.status(500).json('Error loading teacher groups')

    } finally {
        if (conn) conn.release()
    }

    if (!error) {
        res.status(200).json({ groups })
    }

    return
}

async function getStudentInGroup(req, res) {
    let conn
    let students
    let error
    const rawGroupId = req.params?.groupId
    const groupId = Number(rawGroupId)

    if (!isPositiveIntegerParam(rawGroupId)) {
        return res.status(400).json('A valid group ID is required')
    }

    try {
        conn = await (await getPool()).getConnection()
        students = (await conn.query('CALL GetStudentGroups(?)', [groupId]))[0][0]
    } catch (err) {
        console.log(`error getting students in group ${err}`)
        error = true
        res.status(500).json('Error getting students')
    } finally {
        if (conn) conn.release()
    }

    if (!error) {
        res.status(200).json({ students })
    }

    return
}

async function addStudentToGroup(req, res) {
    let conn
    let error
    const groupId = req.body?.groupId
    const studentId = req.body?.studentId

    if (!isPositiveInteger(groupId) || !isPositiveInteger(studentId)) {
        return res.status(400).json('Valid group and student IDs are required')
    }

    try {
        conn = await (await getPool()).getConnection()
        const results = (await conn.query('CALL AddStudentToGroup(?, ?)', [studentId, groupId]))[0]
        if (results.affectedRows == 0) {
            throw Error('Unable to update group')
        }
    } catch (err) {
        console.log(`Error updating group ${err}`)
        error = true
        res.status(500).json('Error updating group')
    } finally {
        if (conn) conn.release()
    }

    if (!error) {
        res.status(200).json('success')
    }

    return
}

async function removeStudentFromGroup(req, res) {
    let conn
    let error
    const groupId = req.body?.groupId
    const studentId = req.body?.studentId

    if (!isPositiveInteger(groupId) || !isPositiveInteger(studentId)) {
        return res.status(400).json('Valid group and student IDs are required')
    }

    try {
        conn = await (await getPool()).getConnection()
        const results = (await conn.query('CALL RemoveStudentFromGroup(?, ?)', [studentId, groupId]))[0]
        if (results.affectedRows == 0) {
            throw Error('Unable to update group')
        }
    } catch (err) {
        console.log(`error updating group ${err}`)
        error = true
        res.status(500).json('Error updating group')
    } finally {
        if (conn) conn.release()
    }

    if (!error) {
        res.status(200).json('success')
    }

    return
}

async function removeGroup(req, res) {
    let conn
    let error
    const groupId = req.body?.groupId

    if (!isPositiveInteger(groupId)) {
        return res.status(400).json('A valid group ID is required')
    }

    try {
        conn = await (await getPool()).getConnection()
        const results = (await conn.query('CALL RemoveGroup(?)', [groupId]))[0]
        if (results.affectedRows == 0) {
            throw Error('Unable to delete group')
        }
    } catch (err) {
        console.log(`error delete group ${err}`)
        error = true
        res.status(500).json('Error delete group')
    } finally {
        if (conn) conn.release()
    }

    if (!error) {
        res.status(200).json('success')
    }

    return
}

async function createGroup(req, res) {
    let conn
    const groupName = typeof req.body?.groupName === 'string' ? req.body.groupName.trim() : ''
    const rawCourseId = req.body?.courseId
    const rawSection = req.body?.section
    const courseId = Number(rawCourseId)
    const section = Number(rawSection)

    if (!groupName || groupName.length > 100 || !isPositiveIntegerInput(rawCourseId) || !isPositiveIntegerInput(rawSection)) {
        return res.status(400).json('Group name, course, and section are required')
    }

    try {
        conn = await (await getPool()).getConnection()
        const groupId = (await conn.query('CALL CreateGroup(?, ?, ?)', [groupName, courseId, section]))[0][0][0].group_id
        return res.status(200).json({ groupId })
    } catch (err) {
        console.log(`error creating group ${err}`)
        return res.status(500).json('Error creating group')
    } finally {
        if (conn) conn.release()
    }
}

async function getStudentsByTeacher(req, res) {
    let conn
    let students
    let error
    const teacherId = req.params?.teacherId

    if (!isPositiveIntegerParam(teacherId)) {
        return res.status(400).json('A valid teacher ID is required')
    }

    try {
        conn = await (await getPool()).getConnection()
        students = (await conn.query('CALL GetTeacherStudents(?)', [teacherId]))[0][0]
    } catch (err) {
        console.log(`error getting students ${err}`)
        error = true
        res.status(500).json('Error getting students')
    } finally {
        if (conn) conn.release()
    }

    if (!error) {
        res.status(200).json({
            students
        })
    }

    return
}

module.exports = { getGroupsByTeacher, getStudentInGroup, addStudentToGroup, removeStudentFromGroup, removeGroup, createGroup, getStudentsByTeacher }