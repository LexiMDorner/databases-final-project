DROP PROCEDURE IF EXISTS AssignQuiz;
DELIMITER //
CREATE PROCEDURE AssignQuiz (
    IN p_group_id INT,
    IN p_quiz_id INT
)
BEGIN
    INSERT INTO group_quiz (group_id, quiz_id)
    VALUES (p_group_id, p_quiz_id);
END //
DELIMITER ;