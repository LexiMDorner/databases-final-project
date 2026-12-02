DROP PROCEDURE IF EXISTS GetStudentScores;

DELIMITER / /
CREATE PROCEDURE GetStudentScores () BEGIN
SELECT
    s.student_name,
    g.group_id,
    g.course_id,
    c.title AS course_title,
    g.section,
    g.group_name,
    q.quiz_name,
    gq.score
FROM
    student s
    JOIN student_group sg ON s.student_id = sg.student_id
    AND sg.end_date IS NULL
    JOIN `group` g ON sg.group_id = g.group_id
    JOIN course c ON c.course_id = g.course_id
    AND c.section = g.section
    JOIN group_quiz gq ON g.group_id = gq.group_id
    JOIN quiz q ON gq.quiz_id = q.quiz_id
ORDER BY
    g.section,
    q.quiz_name,
    g.group_name,
    s.student_name;

END / / DELIMITER;