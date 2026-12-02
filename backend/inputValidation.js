function isPositiveInteger(value) {
    return Number.isInteger(value) && value > 0
}

function isPositiveIntegerParam(value) {
    return typeof value === 'string' && /^\d+$/.test(value) && Number.isInteger(Number(value)) && Number(value) > 0
}

function isPositiveIntegerInput(value) {
    return (typeof value === 'number' || (typeof value === 'string' && value.trim() !== '')) && Number.isInteger(Number(value)) && Number(value) > 0
}

function isNonEmptyString(value) {
    return typeof value === 'string' && value.trim().length > 0
}

function isValidQuestion(question) {
    return question !== null && typeof question === 'object' &&
        isNonEmptyString(question.questionText) && Array.isArray(question.choices) &&
        question.choices.every(choice => choice !== null && typeof choice === 'object' &&
            isNonEmptyString(choice.answerText) && typeof choice.isCorrect === 'boolean')
}

module.exports = { isPositiveInteger, isPositiveIntegerParam, isPositiveIntegerInput, isNonEmptyString, isValidQuestion }