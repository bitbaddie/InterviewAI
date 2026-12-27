
# InterviewPilot.AI

An AI-powered mock interview platform designed to simulate real-world technical and behavioral interviews through personalized question generation, real-time voice interaction, and automated performance evaluation.

[Live Demo](https://interviewai-hddu.onrender.com) | [GitHub Repository](https://github.com/bitbaddie/InterviewAI)

## Overview

InterviewPilot.AI helps candidates prepare for job interviews by transforming their resumes and professional backgrounds into personalized interview sessions.

The platform integrates large language models, browser-based speech recognition, automated answer evaluation, and full-stack web technologies to deliver an interactive interview preparation experience.

## Key Features

- **Resume-Based Question Generation:** Extracts information from uploaded PDF resumes to generate personalized interview questions.
- **AI-Powered Interviews:** Generates context-aware technical and behavioral questions using LLM APIs.
- **Real-Time Speech Recognition:** Converts spoken responses into text during interview sessions.
- **Voice-Based Interaction:** Delivers interview questions through text-to-speech functionality.
- **Automated Answer Evaluation:** Analyzes candidate responses and generates actionable feedback.
- **Performance Analytics:** Provides interview scores, performance insights, and improvement suggestions.
- **Interview History:** Stores previous interview sessions and evaluation results.
- **Secure Authentication:** Supports Google Sign-In and session-based authentication.
- **Credit-Based Access:** Manages interview access through a credit-based system.
- **Payment Integration:** Integrates Razorpay for premium credit purchases in test mode.
- **Responsive Interface:** Provides an interactive and accessible user experience.

## Tech Stack

| Layer | Technologies |
| --- | --- |
| Frontend | React.js, Vite, Tailwind CSS |
| Backend | Node.js, Express.js |
| Database | MongoDB Atlas, Mongoose |
| AI Integration | OpenRouter, Large Language Models |
| Speech Processing | Web Speech API, Speech Synthesis API |
| Resume Processing | PDF.js, Multer |
| Authentication | Google OAuth, JWT, Session Cookies |
| Payment Gateway | Razorpay |
| Deployment | Render |
| Version Control | Git, GitHub |

## System Architecture

```mermaid
flowchart TD
    A[User] --> B[React Frontend]
    B --> C[Express REST API]
    B --> D[Web Speech API]
    B --> E[Google Authentication]
    E --> C
    C --> F[Authentication Middleware]
    C --> G[Resume Processing]
    C --> H[Interview Engine]
    C --> I[Payment Service]
    G --> H
    H --> J[OpenRouter LLM API]
    J --> H
    F --> K[(MongoDB Atlas)]
    H --> K
    I --> L[Razorpay API]
    I --> K
    H --> B
```

## Application Workflow

1. The user authenticates using Google Sign-In.
2. The user uploads a resume and provides interview preferences.
3. The backend extracts relevant information from the resume.
4. The LLM generates personalized interview questions.
5. Questions are presented through an interactive voice-enabled interface.
6. The candidate's spoken responses are converted into text.
7. The AI evaluation engine analyzes the submitted answers.
8. Feedback, scores, and interview results are generated.
9. Interview records are stored in MongoDB for future reference.

## Project Structure

```text
InterviewAI/
│
├── client/
│   ├── src/
│   │   ├── components/
│   │   └── pages/
│   ├── public/
│   ├── package.json
│   └── vite.config.js
│
├── server/
│   ├── config/
│   ├── controller/
│   ├── models/
│   ├── routes/
│   ├── services/
│   │   ├── openRouter.service.js
│   │   └── razorpay.service.js
│   ├── middleware.js
│   ├── index.js
│   ├── serve-client.js
│   ├── interview.test.js
│   ├── session.test.js
│   └── package.json
│
├── .gitignore
├── .node-version
├── SETUP.md
├── start-mac.sh
└── README.md
```

## Getting Started

### Prerequisites

- Node.js and npm
- MongoDB Atlas account
- Google OAuth credentials
- OpenRouter API key
- Razorpay test credentials (optional for payment testing)

### 1. Clone the repository

```bash
git clone https://github.com/bitbaddie/InterviewAI.git
cd InterviewAI
```

### 2. Install dependencies

```bash
npm install --prefix server
npm install --prefix client
```

### 3. Configure environment variables

Create a `.env` file inside the `server` directory:

```env
PORT=8000
MONGO_URL=your_mongodb_connection_string
JWT_SECRET=your_jwt_secret
OPENROUTER_API_KEY=your_openrouter_api_key
RAZORPAY_API_ID=your_razorpay_key_id
RAZORPAY_API_SECRET=your_razorpay_secret
FIREBASE_PROJECT_ID=your_firebase_project_id
CLIENT_ORIGIN=http://localhost:5173
NODE_ENV=development
CROSS_SITE_COOKIE=false
```

Create another `.env` file inside the `client` directory:

```env
VITE_FIREBASE_APIKEY=your_firebase_api_key
VITE_GOOGLE_CLIENT_ID=your_google_client_id
VITE_RAZORPAY_KEY_ID=your_razorpay_key_id
```

Configure Google authentication to authorize your local development origin.

Never commit environment files or private API credentials to version control.

### 4. Run the application

For macOS, use the provided startup script:

```bash
bash start-mac.sh
```

Alternatively, start the backend and frontend in separate terminals.

Backend:

```bash
cd server
npm start
```

Frontend:

```bash
cd client
npm run dev
```

Open the application at:

```text
http://localhost:5173
```

Refer to `SETUP.md` for additional configuration instructions.

## Testing

Run the backend test suite:

```bash
npm test --prefix server
```

Generate a production frontend build:

```bash
npm run build --prefix client
```

## Deployment

The application is deployed on Render as a unified web service, with the Express backend serving the compiled React frontend.

### Build Command

```bash
npm ci --prefix server && npm ci --include=dev --prefix client && npm run build --prefix client
```

### Start Command

```bash
npm start --prefix server
```

Production environment variables are managed through the Render dashboard.

MongoDB Atlas provides persistent cloud database storage.

**Live Application:** https://interviewai-hddu.onrender.com

> The application is hosted on Render's free tier. Initial requests may experience a cold-start delay after periods of inactivity.

## Security and Data Management

- Environment-based credential management.
- Server-side authentication and session handling.
- Authentication middleware for protected API endpoints.
- MongoDB Atlas network access controls.
- HTTPS-enabled production deployment.
- Separation of client-side configuration and server-side secrets.

## Engineering Highlights

- Integration of LLM-powered question generation and response evaluation into a full-stack application.
- Real-time voice interaction using browser-native speech processing APIs.
- Resume parsing and context extraction for personalized interview generation.
- Modular backend architecture separating controllers, routes, models, and external API services.
- Persistent storage of interview sessions and user performance records.
- Unified frontend and backend deployment with cloud database connectivity.

## Future Enhancements

- Adaptive interview difficulty based on candidate performance.
- Coding interview environment with automated test-case evaluation.
- Role-specific interview preparation.
- Advanced performance analytics and progress visualization.
- Multilingual interview support.
- Streaming AI responses for reduced perceived latency.
- Improved speech recognition and noise handling.

## Author

**Shreyasree Das**

Indian Institute of Technology (BHU), Varanasi

Interested in Software Engineering, Artificial Intelligence, Backend Development, and Scalable Systems.

[GitHub](https://github.com/bitbaddie)

---

Built to make personalized, AI-powered interview preparation more accessible and interactive.
