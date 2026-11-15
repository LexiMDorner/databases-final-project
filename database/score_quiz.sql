DROP PROCEDURE IF EXISTS ScoreQuiz;
DELIMITER //
CREATE PROCEDURE ScoreQuiz (
    IN p_group_id INT,
    IN p_quiz_id INT,
    IN p_score INT
)
BEGIN
    UPDATE group_quiz
    SET score = p_score
    WHERE group_id = p_group_id
        AND quiz_id = p_quiz_id;
END //
DELIMITER ;