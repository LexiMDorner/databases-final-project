DROP PROCEDURE IF EXISTS CreateGroup;
DELIMITER //
CREATE PROCEDURE CreateGroup (
    IN p_group_name VARCHAR(100),
    IN p_course_id INT,
    IN p_section INT
)
BEGIN
    INSERT INTO `group` (group_name, course_id, section)
    VALUES (p_group_name, p_course_id, p_section);

    SELECT LAST_INSERT_ID() AS group_id;
END //
DELIMITER ;