DROP PROCEDURE IF EXISTS GetStudentAverageScore;
DELIMITER //
CREATE PROCEDURE GetStudentAverageScore ()
BEGIN
    SELECT
        s.student_name,
        AVG(gq.score) as average_score
    FROM
        student s
        JOIN student_group sg ON s.student_id = sg.student_id
            AND sg.end_date IS NULL
        JOIN `group` g ON sg.group_id = g.group_id
        JOIN group_quiz gq ON g.group_id = gq.group_id
    GROUP BY s.student_id
    ORDER BY
        s.student_name;
END //
DELIMITER ;