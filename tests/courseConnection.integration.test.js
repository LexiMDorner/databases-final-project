const assert = require('node:assert/strict')
const { test } = require('node:test')
const { getPool } = require('../backend/db')

test('database connection can select one course', async () => {
    let pool
    try {
        pool = await getPool()
        const [courses] = await pool.query('SELECT * FROM course LIMIT 1')

        assert.equal(courses.length, 1, 'expected at least one seeded course')
        assert.ok(courses[0].course_id)
    } finally {
        if (pool) await pool.end()
    }
})