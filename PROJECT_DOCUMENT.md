# WingspanAI: Project Document

**Team:** Shaik Abdul Sattar (Team Lead), B Swathi, B Meghana
**Institution:** Aditya University, Department of AIML
**Event:** Mind Sprint 2K26, PSCMRCET, Vijayawada (11–12 December 2026)

## Problem
Students often do not know which careers suit them, which skills they lack, or what to do next. This leaves a gap between college education and industry needs.

## Solution
One platform that takes a student from knowing their skills to applying for work.

## Features in the demo
- Resume check from a PDF, with optional job description comparison
- Skill match across eight career paths
- Learning roadmap with progress tracking
- Job search, apply and application tracker
- Mock interview practice and a career assistant
- Company posting form
- Industry challenge generator (company approves each challenge)
- Skill portfolio with verified and self-declared skills
- Placement readiness checklist
- AI project ideas and fake job offer checker (AI on the published page)

## Architecture
- Frontend: HTML, CSS, JavaScript, PDF.js
- Backend: Node.js, Express
- Database: MongoDB
- Security: hashed passwords, JWT, role-based access

## How matching works
Match % = required skills the student has ÷ total required skills × 100. Scores guide students and never reject them.

## API
| Method | Path | Access |
|---|---|---|
| POST | /api/register, /api/login | Public |
| GET | /api/jobs | Public |
| POST | /api/jobs | Company, recruiter |
| POST | /api/jobs/:id/apply | Student, developer |
| GET | /api/applications | Student, developer |

## Limitations
No real AI model yet; the website is not connected to the backend; listings are sample data.

## Next steps
1. Connect the website to the API.
2. Add an LLM through the backend for the assistant and resume feedback.
3. Add industry challenge submissions and portfolios.

## Demo script (3 minutes)
1. State the problem.
2. Upload a resume and show the score.
3. Open Careers, pick a goal, show the roadmap.
4. Apply to a job and show the tracker.
5. Explain limitations and next steps.
