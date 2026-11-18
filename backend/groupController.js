const { getPool } = require('./db')

async function getGroupsByTeacher(req, res) {
    let conn
    let groups = []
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
                course_title: course.title,
                section: course.section
            })))
        }

    } catch (err) {
        console.log(`error creating quiz ${err}`)
        return res.status(500).json('Error loading teacher groups')

    } finally {
        if (conn) conn.release()
    }

    return res.status(200).json({ groups })
}

module.exports = { getGroupsByTeacher }