const express = require('express')
const { assignQuiz, createQuiz, getAllQuizzes } = require('./quizController')
const { getGroupsByTeacher } = require('./groupController')

const router = express.Router()

router.post('/teacher/assignQuiz', assignQuiz)
router.post('/teacher/createQuiz', createQuiz)
router.get('/teacher/getAllQuizzes', getAllQuizzes)
router.get('/teacher/:teacherId/getGroups', getGroupsByTeacher)

module.exports = router