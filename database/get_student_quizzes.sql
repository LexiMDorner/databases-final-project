DROP PROCEDURE IF EXISTS GetStudentQuizAssignments;
DELIMITER //
CREATE PROCEDURE GetStudentQuizAssignments (
    IN p_student_id INT
)
BEGIN
    SELECT gq.quiz_id 
    FROM group_quiz gq
    JOIN student_group sg ON gq.group_id = sg.group_id
    WHERE sg.student_id = p_student_id AND sg.end_date IS NULL;
END //
DELIMITER ;