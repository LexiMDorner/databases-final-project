DROP PROCEDURE IF EXISTS GetCourseGroups;

DELIMITER //
CREATE PROCEDURE GetCourseGroups (IN p_course_id INT, IN p_section INT) BEGIN
SELECT
    g.group_id,
    g.group_name
FROM
    `group` g
WHERE
    g.course_id = p_course_id
    AND g.section = p_section;

END // 
DELIMITER ;