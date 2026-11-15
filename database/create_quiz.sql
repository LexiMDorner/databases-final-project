DROP PROCEDURE IF EXISTS CreateQuiz;
DELIMITER //
CREATE PROCEDURE CreateQuiz (
    IN p_quiz_name VARCHAR(100)
)
BEGIN
    INSERT INTO quiz (quiz_name)
    VALUES (p_quiz_name);

    SELECT LAST_INSERT_ID() AS quiz_id;
END //
DELIMITER ;