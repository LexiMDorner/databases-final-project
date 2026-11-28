DROP PROCEDURE IF EXISTS AddStudentToGroup;
DELIMITER //
CREATE PROCEDURE AddStudentToGroup (
    IN p_student_id INT,
    IN p_group_id INT
) 
BEGIN
    INSERT INTO student_group (student_id, group_id, end_date)
    VALUES (p_student_id, p_group_id, NULL)
    ON DUPLICATE KEY UPDATE end_date = NULL;
END //
DELIMITER ;

DROP PROCEDURE IF EXISTS RemoveStudentFromGroup;
DELIMITER //
CREATE PROCEDURE RemoveStudentFromGroup (
    IN p_student_id INT,
    IN p_group_id INT
) 
BEGIN
    UPDATE student_group 
    SET end_date = CURRENT_DATE()
    WHERE student_group.student_id = p_student_id
    AND student_group.group_id = p_group_id;
END //
DELIMITER ;