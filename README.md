# Scratch-Off Quiz Application

A full-stack educational quiz application with a React frontend and Express/MySQL backend. Teachers can manage courses and student groups, create and assign quizzes, view scores and class averages, while students can view assigned quizzes and submit answers.

## Tech Stack

- **Frontend:** React, React Router, Vite
- **Backend:** Node.js, Express
- **Database:** MySQL
- **Testing:** Node.js test runner

## Project Structure

```text
backend/       Express API and MySQL connection
frontend/      React/Vite user interface
database/      MySQL schema, seed data, and SQL queries
tests/         Backend controller tests
```

The backend uses files in `database/` and parameterized stored-procedure or SQL-driven database operations rather than mixing schema setup into the API implementation.

## Prerequisites

- Node.js and npm
- MySQL Server
- A database user with permission to create and manage the `finalProject` database

## Installation

Install the dependencies from the repository root:

```powershell
npm install
npm --prefix backend install
npm --prefix frontend install
```

## Database Setup

1. Start MySQL.
2. Create a `.env` file in the repository root.
3. Add the MySQL root password:

```text
DB_PASSWORD=your_mysql_password
```

4. In MySQL Workbench or the MySQL CLI, run:

```text
database/create_tables.sql
database/seed_data.sql
```

The table script creates the `finalProject` database and replaces any existing database with that name. The seed script adds teachers, courses, students, groups, quizzes, questions, answers, assignments, and sample scores.

The remaining files in `database/` contain the application's SQL operations. Apply them according to the controller and feature being used.

## Running the Application

Start the API from the repository root:

```powershell
npm --prefix backend run serve
```

The API listens on `http://localhost:5000`.

In a second terminal, start the Vite frontend:

```powershell
npm run dev
```

Open the URL printed by Vite, normally `http://localhost:5173`. Vite proxies requests beginning with `/api` to the Express server on port 5000.

## Tests

Run the backend test suite with:

```powershell
npm --prefix backend test
```

## Main Features

### Teacher Features

- View the teacher dashboard and course overview
- Create, edit, assign, and delete quizzes
- Add, edit, and remove quiz questions and answer choices
- Create and manage student groups
- Add or remove students from groups
- View student scores and student/class averages

### Student Features

- View assigned quizzes
- Open and answer quiz questions
- View quiz results and student information

## API Overview

The frontend calls Express routes through the `/api` proxy. Main route groups include:

- `/teacher/createQuiz`, `/teacher/getAllQuizzes`, `/teacher/deleteQuiz`
- `/teacher/updateQuizTitle`, `/teacher/updateQuizQuestion`, `/teacher/updateQuizAnswerChoice`
- `/teacher/assignQuiz`, `/teacher/quizAssignments/:quiz_id`
- `/teacher/createGroup`, `/teacher/removeGroup`
- `/teacher/addStudentToGroup`, `/teacher/removeStudentFromGroup`
- `/teacher/studentScores`, `/teacher/classAverages`, `/teacher/getStudentAverageScore`
- `/student/:studentId/getQuizAssignments`, `/student/:quizId/getQuiz`

## Database Connection

The backend reads `DB_PASSWORD` from the root `.env` file and connects to MySQL using:

- Host: `localhost`
- User: `root`
- Database: `finalProject`

To verify database connectivity, from the repository root run:

```powershell
node backend/testConnection.js
```
