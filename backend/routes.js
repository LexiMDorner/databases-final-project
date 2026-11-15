const express = require('express')
const { assignQuiz, createQuiz, getAllQuizzes } = require('./quizController')

const router = express.Router()

router.post('/teacher/assignQuiz', assignQuiz)
router.post('/teacher/createQuiz', createQuiz)
router.get('/teacher/getAllQuizzes', getAllQuizzes)

module.exports = router