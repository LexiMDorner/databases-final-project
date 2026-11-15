DROP PROCEDURE IF EXISTS CreateAnswerChoice;
DELIMITER //
CREATE PROCEDURE CreateAnswerChoice (
    IN p_question_id INT,
    IN p_answer_text VARCHAR(300),
    IN p_is_correct TINYINT
)
BEGIN
    INSERT INTO answer (question_id, answer_text, isCorrect)
    VALUES (p_question_id, p_answer_text, p_is_correct);

    SELECT LAST_INSERT_ID() AS answer_id;
END //
DELIMITER ;