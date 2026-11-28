const express = require('express')
const {
    assignQuiz,
    createQuiz,
    getAllQuizzes,
    getQuizAssignment,
    updateQuizQuestion,
    updateQuizAnswerChoice,
    updateQuizTitle,
    addQuizQuestion,
    deleteQuizQuestion,
    deleteQuiz,
    getStudentQuiz,
    getQuiz
} = require('./quizController')
const { getGroupsByTeacher, getStudentInGroup, removeStudentFromGroup, addStudentToGroup, removeGroup, createGroup, getStudentsByTeacher } = require('./groupController')
const { getStudentScores, getAvgScore, getStudentAverageScore } = require('./scoreController')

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
router.patch('/teacher/updateQuizTitle', updateQuizTitle)
router.patch('/teacher/addQuizQuestion', addQuizQuestion)
router.delete('/teacher/deleteQuizQuestion', deleteQuizQuestion)
router.delete('/teacher/deleteQuiz', deleteQuiz)
router.get('/teacher/getStudentAverageScore', getStudentAverageScore)
router.patch('/teacher/addStudentToGroup', addStudentToGroup)
router.patch('/teacher/removeStudentFromGroup', removeStudentFromGroup)
router.delete('/teacher/removeGroup', removeGroup)
router.post('/teacher/createGroup', createGroup)
router.get('/teacher/:teacherId/getStudents', getStudentsByTeacher)
router.get('/student/:studentId/getQuizAssignments', getStudentQuiz)
router.get('/student/:quizId/getQuiz', getQuiz)

module.exports = router