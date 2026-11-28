DROP PROCEDURE IF EXISTS GetStudentGroups;
DELIMITER //
CREATE PROCEDURE GetStudentGroups (
    IN p_group_id INT
) 
BEGIN
    SELECT
        s.student_id,
        s.student_name,
        sg.group_id
    FROM
        student s
        JOIN student_group sg ON s.student_id = sg.student_id and sg.group_id = p_group_id
    WHERE sg.end_date IS NULL
    ORDER BY
        sg.student_id,
        s.student_name;
END //
DELIMITER ;