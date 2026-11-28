DROP PROCEDURE IF EXISTS DeleteQuizQuestion;

DELIMITER //
CREATE PROCEDURE DeleteQuizQuestion (
    IN p_quiz_id INT,
    IN p_question_id INT
)
BEGIN
    DECLARE EXIT HANDLER FOR SQLEXCEPTION
    BEGIN
        ROLLBACK;
        RESIGNAL;
    END;

    START TRANSACTION;

    DELETE FROM answer
        WHERE answer.question_id = p_question_id
            AND EXISTS (
                    SELECT 1
                    FROM question
                    WHERE question.question_id = p_question_id
                        AND question.quiz_id = p_quiz_id
            );

    DELETE FROM question
    WHERE question.question_id = p_question_id
      AND question.quiz_id = p_quiz_id;

    COMMIT;
END //
DELIMITER ;

DROP PROCEDURE IF EXISTS DeleteQuiz;

DELIMITER //
CREATE PROCEDURE DeleteQuiz (IN p_quiz_id INT)
BEGIN
    DECLARE EXIT HANDLER FOR SQLEXCEPTION
    BEGIN
        ROLLBACK;
        RESIGNAL;
    END;

    START TRANSACTION;

    DELETE FROM answer
    WHERE answer.question_id IN (
        SELECT question_id 
        FROM question
        WHERE question.quiz_id = p_quiz_id
    );

    DELETE FROM question
    WHERE question.quiz_id = p_quiz_id;

    DELETE FROM quiz
    WHERE quiz_id = p_quiz_id;

    COMMIT;
END //
DELIMITER ;