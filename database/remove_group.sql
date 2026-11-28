DROP PROCEDURE IF EXISTS RemoveGroup;
DELIMITER //
CREATE PROCEDURE RemoveGroup (
    IN p_group_id INT
) 
BEGIN
    UPDATE student_group 
    SET end_date = CURRENT_DATE()
    WHERE student_group.group_id = p_group_id;
END //
DELIMITER ;