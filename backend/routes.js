const express = require('express')
const { assignQuiz, createQuiz, getAllQuizzes, getQuizAssignment, updateQuizQuestion, updateQuizAnswerChoice } = require('./quizController')
const { getGroupsByTeacher, getStudentInGroup } = require('./groupController')
const { getStudentScores, getAvgScore } = require('./scoreController')

const router = express.Router()

router.post('/teacher/assignQuiz', assignQuiz)
router.post('/teacher/createQuiz', createQuiz)
router.get('/teacher/getAllQuizzes', getAllQuizzes)
router.get('/teacher/:teacherId/getGroups', getGroupsByTeacher)
router.get('/teacher/:groupId/getStudentsInGroups', getStudentInGroup)
router.get('/teacher/studentScores', getStudentScores)
router.get('/teacher/classAverages', getAvgScore)
router.get('/teacher/quizAssignments/:quiz_id', getQuizAssignment)
router.patch('/teacher/updateQuizQuestion', updateQuizQuestion)
router.patch('/teacher/updateQuizAnswerChoice', updateQuizAnswerChoice)

module.exports = router