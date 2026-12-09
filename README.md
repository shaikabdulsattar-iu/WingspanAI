# WingspanAI

**Where Potential Meets Opportunity.** An AI-powered career guidance and talent discovery platform for students, freshers and companies.

Built for **Mind Sprint 2K26** (National Level 36-Hour Deepxthon), 11-12 December 2026, PSCMR College of Engineering and Technology, Vijayawada. Theme: Open Domain.

## Team
Aditya University, Department of AIML

| Name | Role |
|---|---|
| Shaik Abdul Sattar | Team Lead |
| B Swathi | Member |
| B Meghana | Member |

## Main features
- AI resume analyzer (PDF read in the browser, keyword and section scoring)
- Job and internship recommendations with reasons and missing requirements
- Skill gap analyzer across eight careers
- Learning roadmap with progress tracking
- AI mock interview with spoken questions and voice answers
- Industry challenge generator (company approves each challenge)
- Skill portfolio with verified and self-declared skills
- AI career assistant with voice
- Extras: placement readiness checklist, AI project ideas, fake job offer checker

## Project structure
    public/index.html   Website (all pages, single file)
    server.js           Backend API: accounts, jobs, applications
    docs/               Project document and presentation
    .env.example        Settings template (copy to .env)

## Run
Website only: open `public/index.html` in a browser.

With backend (Node.js 18+ and MongoDB):

    npm install
    cp .env.example .env     # set a long random JWT_SECRET
    npm start

Open http://localhost:5000

## Status (honest)
- The website works. Profile, progress, challenges and portfolio are stored in the browser only.
- The AI features (interview, assistant, role suggestions, challenge drafting, offer checker) run only on the published Claude page, not from this repository copy.
- The backend is starter code and is not yet connected to the website.
- The resume score and skill matching are rule-based, not trained models.

## Next steps
1. Connect the website to the API and MongoDB.
2. Add semantic skill matching and a larger skills list.
3. Pilot with real students and companies.

## Security
Keep `.env` out of Git (already in `.gitignore`). Never put API keys in `public/index.html`.
