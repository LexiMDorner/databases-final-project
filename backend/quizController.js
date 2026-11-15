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
        console.log(groups)
        for (const group of groups) {
            console.log(group)
            await conn.query('CALL AssignQuiz(?, ?)', [group.group_id, quizId])
        }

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

module.exports = { assignQuiz }