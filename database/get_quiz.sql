DROP PROCEDURE IF EXISTS GetQuiz;
DELIMITER //
CREATE PROCEDURE GetQuiz (
    IN p_quiz_id INT
)
BEGIN
    SELECT
        quiz.quiz_id,
        quiz.quiz_name,
        q.question_id,
        q.question_text,
        a.answer_id,
        a.answer_text,
        a.isCorrect
    FROM
        question q
        JOIN answer a ON q.question_id = a.question_id
        JOIN quiz ON quiz.quiz_id = q.quiz_id
    WHERE quiz.quiz_id = p_quiz_id;
END //
DELIMITER ;