DROP PROCEDURE IF EXISTS UpdateQuizQuestion;
DELIMITER //
CREATE PROCEDURE UpdateQuizQuestion (
    IN p_quiz_id INT,
    IN p_question_id INT,
    IN p_question_text VARCHAR(300)
)
BEGIN
    UPDATE question 
    SET question_text = p_question_text
    WHERE question.question_id = p_question_id 
    AND question.quiz_id = p_quiz_id;
END //
DELIMITER ;


DROP PROCEDURE IF EXISTS UpdateQuizAnswerChoice;
DELIMITER //
CREATE PROCEDURE UpdateQuizAnswerChoice (
    IN p_answer_id INT,
    IN p_question_id INT,
    IN p_answer_text VARCHAR(300),
    IN p_isCorrect BOOLEAN
)
BEGIN
    UPDATE answer
    SET answer_text = p_answer_text, isCorrect = p_isCorrect
    WHERE answer.question_id = p_question_id 
    AND answer.answer_id = p_answer_id;
END //
DELIMITER ;

DROP PROCEDURE IF EXISTS UpdateQuizTitle;
DELIMITER //
CREATE PROCEDURE UpdateQuizTitle (
    IN p_quiz_id INT,
    IN p_quiz_name VARCHAR(100)
)
BEGIN
    UPDATE quiz
    SET quiz_name = p_quiz_name
    WHERE quiz.quiz_id = p_quiz_id;
END //
DELIMITER ;