async function postJson(path, payload) {
    const response = await fetch(`/api${path}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
    })
    const result = await response.json().catch(() => null)
    if (!response.ok) {
        throw new Error(typeof result === 'string' ? result : 'The request could not be completed.')
    }
    return result
}

async function patchJson(path, payload) {
    const response = await fetch(`/api${path}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
    })
    const result = await response.json().catch(() => null)
    if (!response.ok) {
        throw new Error(typeof result === 'string' ? result : 'The request could not be completed.')
    }
    return result
}

async function deleteJson(path, payload) {
    const response = await fetch(`/api${path}`, {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
    })
    const result = await response.json().catch(() => null)
    if (!response.ok) {
        throw new Error(typeof result === 'string' ? result : 'The request could not be completed.')
    }
    return result
}

export function createQuiz(payload) {
    return postJson('/teacher/createQuiz', payload)
}

export function assignQuiz(payload) {
    return postJson('/teacher/assignQuiz', payload)
}

export function updateQuizQuestion(payload) {
    return patchJson('/teacher/updateQuizQuestion', payload)
}

export function updateQuizAnswerChoice(payload) {
    return patchJson('/teacher/updateQuizAnswerChoice', payload)
}

export function updateQuizTitle(payload) {
    return patchJson('/teacher/updateQuizTitle', payload)
}

export function addQuizQuestion(payload) {
    return patchJson('/teacher/addQuizQuestion', payload)
}

export function deleteQuiz(payload) {
    return deleteJson('/teacher/deleteQuiz', payload)
}

export function deleteQuizQuestion(payload) {
    return deleteJson('/teacher/deleteQuizQuestion', payload)
}

export async function getAllQuizzes() {
    const response = await fetch('/api/teacher/getAllQuizzes')
    const result = await response.json().catch(() => null)
    if (!response.ok) {
        throw new Error(typeof result === 'string' ? result : 'The quiz list could not be loaded.')
    }
    return Array.isArray(result?.quizzes) ? result.quizzes : []
}

export async function getStudentQuizAssignments(studentId) {
    const response = await fetch(`/api/student/${encodeURIComponent(studentId)}/getQuizAssignments`)
    const result = await response.json().catch(() => null)
    if (!response.ok) {
        throw new Error(typeof result === 'string' ? result : 'Your assigned quizzes could not be loaded.')
    }
    return Array.isArray(result?.quizzes) ? result.quizzes : []
}

export async function getQuiz(quizId) {
    const response = await fetch(`/api/student/${encodeURIComponent(quizId)}/getQuiz`)
    const result = await response.json().catch(() => null)
    if (!response.ok) {
        throw new Error(typeof result === 'string' ? result : 'The quiz details could not be loaded.')
    }
    return Array.isArray(result?.quiz) ? result.quiz : []
}

export async function getGroupsByTeacher(teacherId) {
    const response = await fetch(`/api/teacher/${encodeURIComponent(teacherId)}/getGroups`)
    const result = await response.json().catch(() => null)
    if (!response.ok) {
        throw new Error(typeof result === 'string' ? result : 'The teacher groups could not be loaded.')
    }
    return Array.isArray(result?.groups) ? result.groups : []
}

export async function getStudentsInGroup(groupId) {
    const response = await fetch(`/api/teacher/${encodeURIComponent(groupId)}/getStudentsInGroups`)
    const result = await response.json().catch(() => null)
    if (!response.ok) {
        throw new Error(typeof result === 'string' ? result : 'The students in this group could not be loaded.')
    }
    return Array.isArray(result?.students) ? result.students : []
}

export async function getStudentScores() {
    const response = await fetch('/api/teacher/studentScores')
    const result = await response.json().catch(() => null)
    if (!response.ok) {
        throw new Error(typeof result === 'string' ? result : 'The student scores could not be loaded.')
    }
    return Array.isArray(result?.students) ? result.students : []
}

export async function getClassAverages() {
    const response = await fetch('/api/teacher/classAverages')
    const result = await response.json().catch(() => null)
    if (!response.ok) {
        throw new Error(typeof result === 'string' ? result : 'The class averages could not be loaded.')
    }
    return Array.isArray(result?.scores) ? result.scores : []
}

export async function getStudentAverageScores() {
    const response = await fetch('/api/teacher/getStudentAverageScore')
    const result = await response.json().catch(() => null)
    if (!response.ok) {
        throw new Error(typeof result === 'string' ? result : 'The student averages could not be loaded.')
    }
    return Array.isArray(result?.scores) ? result.scores : []
}

export async function getQuizAssignments(quizId) {
    const response = await fetch(`/api/teacher/quizAssignments/${encodeURIComponent(quizId)}`)
    const result = await response.json().catch(() => null)
    if (!response.ok) {
        throw new Error(typeof result === 'string' ? result : 'The quiz assignments could not be loaded.')
    }
    return Array.isArray(result?.sections) ? result.sections : []
}

export function createGroup(payload) {
    return postJson('/teacher/createGroup', payload)
}

export function removeGroup(payload) {
    return deleteJson('/teacher/removeGroup', payload)
}

export function addStudentToGroup(payload) {
    return patchJson('/teacher/addStudentToGroup', payload)
}

export function removeStudentFromGroup(payload) {
    return patchJson('/teacher/removeStudentFromGroup', payload)
}

export async function getStudentsByTeacher(teacherId) {
    const response = await fetch(`/api/teacher/${encodeURIComponent(teacherId)}/getStudents`)
    const result = await response.json().catch(() => null)
    if (!response.ok) {
        throw new Error(typeof result === 'string' ? result : 'The students could not be loaded.')
    }
    return Array.isArray(result?.students) ? result.students : []
}