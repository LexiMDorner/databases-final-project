DROP PROCEDURE IF EXISTS CreateQuestion;
DELIMITER //
CREATE PROCEDURE CreateQuestion (
    IN p_quiz_id INT,
    IN p_question_text VARCHAR(300)
)
BEGIN
    INSERT INTO question (quiz_id, question_text)
    VALUES (p_quiz_id, p_question_text);

    SELECT LAST_INSERT_ID() AS question_id;
END //
DELIMITER ;