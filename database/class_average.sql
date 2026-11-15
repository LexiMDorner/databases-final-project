DROP PROCEDURE IF EXISTS GetClassAverage;
DELIMITER //
CREATE PROCEDURE GetClassAverage ()
BEGIN
    SELECT
        c.title,
        c.section,
        AVG(gq.score) AS class_average
    FROM
        course c
        JOIN class_quiz cq ON c.course_id = cq.course_id
            AND c.section = cq.section
        JOIN group_quiz gq ON cq.quiz_id = gq.quiz_id
        JOIN `group` g ON g.group_id = gq.group_id
    WHERE
        g.course_id = c.course_id
        AND g.section = c.section
    GROUP BY
        c.course_id,
        c.section;
END //
DELIMITER ;