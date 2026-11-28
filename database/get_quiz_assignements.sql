DROP PROCEDURE IF EXISTS GetQuizAssignments;
DELIMITER //
CREATE PROCEDURE GetQuizAssignments (
    IN p_quiz_id INT
)
BEGIN
    SELECT c.course_id, c.title, c.section 
    FROM group_quiz gq
    JOIN `group` g on gq.group_id = g.group_id
    JOIN course c on g.course_id = c.course_id and g.section = c.section
    WHERE gq.quiz_id = p_quiz_id;
END //
DELIMITER ;