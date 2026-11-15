DROP PROCEDURE IF EXISTS GetStudentGroups;
DELIMITER //
CREATE PROCEDURE GetStudentGroups (
    IN p_course_id INT,
    IN p_section INT
) 
BEGIN
    SELECT
        s.student_name,
        g.group_name
    FROM
        student s
        JOIN student_group sg ON s.student_id = sg.student_id
        JOIN `group` g ON sg.group_id = g.group_id
            AND g.course_id = p_course_id
            AND g.section = p_section
    ORDER BY
        g.group_name,
        s.student_name;
END //
DELIMITER ;