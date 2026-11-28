const { getPool } = require('./db')

async function getStudentScores(req, res) {
    let conn
    let students
    let error

    try {
        conn = await (await getPool()).getConnection()
        students = (await conn.query('CALL GetStudentScores()'))[0][0]
    } catch (err) {
        console.log(`error getting scores ${err}`)
        error = true
        res.status(500).json('Error getting scores')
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

async function getAvgScore(req, res) {
    let conn
    let error
    let scores

    try {
        conn = await (await getPool()).getConnection()
        scores = (await conn.query('CALL GetClassAverage()', []))[0][0]
    } catch (err) {
        console.log(`error getting averages ${err}`)
        error = true
        res.status(500).json('Error getting averages')
    } finally {
        conn.release()
    }

    if (!error) {
        res.status(200).json({
            scores
        })
    }

    return
}

async function getStudentAverageScore(req, res) {
    let conn
    let error
    let scores

    try {
        conn = await (await getPool()).getConnection()
        scores = (await conn.query('CALL GetStudentAverageScore()', []))[0][0]
    } catch (err) {
        console.log(`error getting averages ${err}`)
        error = true
        res.status(500).json('Error getting averages')
    } finally {
        conn.release()
    }

    if (!error) {
        res.status(200).json({
            scores
        })
    }

    return
}

module.exports = { getStudentScores, getAvgScore, getStudentAverageScore }