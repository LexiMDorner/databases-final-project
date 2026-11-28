DROP PROCEDURE IF EXISTS GetTeacherStudents;

DELIMITER //
CREATE PROCEDURE GetTeacherStudents (IN p_teacher_id INT) 
BEGIN
    SELECT DISTINCT
        s.student_id,
        s.student_name,
        e.course_id,
        e.section
    FROM
        teacher t
    JOIN teaches te on t.teacher_id = te.teacher_id
    JOIN enrollment e ON e.course_id = te.course_id AND e.section = te.section
    JOIN student s ON e.student_id = s.student_id
    WHERE
        t.teacher_id = p_teacher_id;

END // 
DELIMITER ;