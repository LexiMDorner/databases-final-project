const express = require('express')
const { assignQuiz } = require('./quizController')

const router = express.Router()

router.post('/teacher/assignQuiz', assignQuiz)

module.exports = router