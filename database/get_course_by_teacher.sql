DROP PROCEDURE IF EXISTS GetTeacherCourses;

DELIMITER //
CREATE PROCEDURE GetTeacherCourses (IN p_teacher_id INT) BEGIN
SELECT
    c.course_id,
    c.section,
    c.title
FROM
    course c
JOIN teaches t on c.course_id = t.course_id and c.section = t.section
WHERE
    t.teacher_id = p_teacher_id;

END // 
DELIMITER ;