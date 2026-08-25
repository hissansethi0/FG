# 🎓 FG Public High School (Boys) — Peshawar Cantt

<p align="center">
  <strong>Modern School Management Portal</strong>
</p>

<p align="center">
  A professional, responsive digital management platform designed for<br>
  <strong>FG Public High School (Boys), Khyber Road, Peshawar Cantt</strong>
</p>

<p align="center">

[![Live Website](https://img.shields.io/badge/Live%20Website-fgpbs.netlify.app-0A66C2?style=for-the-badge)](https://fgpbs.netlify.app)
[![GitHub](https://img.shields.io/badge/GitHub-Repository-181717?style=for-the-badge\&logo=github)](https://github.com/hissansethi0/FG)
[![React](https://img.shields.io/badge/React-19-61DAFB?style=for-the-badge\&logo=react\&logoColor=black)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6?style=for-the-badge\&logo=typescript\&logoColor=white)](https://www.typescriptlang.org/)
[![Vite](https://img.shields.io/badge/Vite-6-646CFF?style=for-the-badge\&logo=vite\&logoColor=white)](https://vite.dev/)
[![Firebase](https://img.shields.io/badge/Firebase-12-FFCA28?style=for-the-badge\&logo=firebase\&logoColor=black)](https://firebase.google.com/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-4-06B6D4?style=for-the-badge\&logo=tailwindcss\&logoColor=white)](https://tailwindcss.com/)

</p>

---

## 📖 Table of Contents

* [About the Project](#-about-the-project)
* [Project Vision](#-project-vision)
* [Academic Distinction](#-academic-distinction)
* [Military Discipline](#-military-discipline)
* [Digital Management](#-digital-management)
* [Principal's Message](#-principals-message)
* [Core Features](#-core-features)
* [User Roles](#-user-roles)
* [Student Portal](#-student-portal)
* [Teacher Portal](#-teacher-portal)
* [Admin Portal](#-admin-portal)
* [Public Website](#-public-website)
* [Technology Stack](#-technology-stack)
* [System Architecture](#-system-architecture)
* [Authentication](#-authentication)
* [Database](#-database)
* [Security](#-security)
* [Responsive Design](#-responsive-design)
* [Project Structure](#-project-structure)
* [Getting Started](#-getting-started)
* [Environment Variables](#-environment-variables)
* [Firebase Configuration](#-firebase-configuration)
* [Development](#-development)
* [Production Build](#-production-build)
* [Deployment](#-deployment)
* [User Access Flow](#-user-access-flow)
* [Data Management](#-data-management)
* [Security Best Practices](#-security-best-practices)
* [Troubleshooting](#-troubleshooting)
* [Future Roadmap](#-future-roadmap)
* [Contributing](#-contributing)
* [Developer](#-developer)
* [Contact](#-contact)
* [License](#-license)

---

# 🏫 About the Project

**FG Public High School (Boys), Khyber Road, Peshawar Cantt** is supported by a modern digital school management portal designed to bring academic administration, student information, teacher activities, and school communication into one centralized platform.

The system combines a professional public-facing school website with a secure role-based management portal.

The platform is designed for three primary user roles:

* 👨💼 **Administrator**
* 👨🏫 **Teacher**
* 👨🎓 **Student**

The goal is to simplify school administration while providing students and teachers with organized access to the information they need.

---

# 🎯 Project Vision

The school was established to deliver **supreme quality secondary education to young boys in Peshawar Cantonment and surrounding regions**, balancing:

* Academic excellence
* Patriotism
* Discipline
* Character development
* Leadership
* Physical training
* Modern digital management

The digital portal extends these principles into a modern technology environment.

---

# 🏆 Academic Distinction

The institution maintains a strong academic focus and has consistently achieved top ranks in **Federal Board of Intermediate and Secondary Education (FBISE)** matriculation examinations.

The digital portal supports this academic environment through structured:

* Student records
* Results
* Progress tracking
* Teacher remarks
* Academic notices
* Class management

---

# 🎖️ Military Discipline

Operating within a Garrison environment, the school emphasizes:

* Character development
* Punctuality
* Physical training
* Discipline
* Leadership grooming
* Patriotism
* Responsibility

The management portal is designed to support an organized and disciplined administrative workflow.

---

# 💻 Digital Management

The portal provides a modern automated management system capable of supporting:

* 10 class-section dashboards
* Student IDs
* Teacher remarking
* Student academic information
* Results management
* Attendance management
* Timetable management
* Notices and announcements
* Role-based access
* Protected dashboards
* Secure authentication

---

# 🧑💼 Principal's Message

> *"At FG Public (Boys) School Peshawar Cantt, we believe that education is not merely the acquisition of textbook knowledge, but the transformation of character. Our dedicated staff works tirelessly to nurture young minds in Science, Mathematics, Literature, and Ethics, ensuring that every student who passes through our gates becomes an asset to the Nation."*

**— Principal, FG Public (Boys) School Peshawar Cantt**

---

# ✨ Core Features

## 🌐 Public Website

The public website provides visitors with access to important school information including:

* Home
* About School
* Principal's Message
* Academics
* Admissions
* Teachers / Staff
* Gallery

---

## 🔐 Secure Authentication

The portal supports role-based authentication for:

* Administrators
* Teachers
* Students

Different users receive different permissions and dashboard experiences according to their role.

---

## 👨🎓 Student Management

Students can access their own academic information, including:

* Student profile
* Results / marks
* Attendance
* Timetable
* Notices
* Progress
* Teacher remarks
* Notes

---

## 👨🏫 Teacher Management

Teachers can work with their assigned academic information and perform tasks such as:

* View assigned students
* Add student remarks
* Manage attendance
* View timetable
* Access assigned class information

---

## 🛠️ Administration

Administrators can manage the central school management system, including:

* Students
* Teachers
* Classes
* Subjects
* Results
* Attendance
* Timetable
* Notices
* User accounts

---

# 👥 User Roles

| Role          | Access Level        | Main Responsibilities                                                                           |
| ------------- | ------------------- | ----------------------------------------------------------------------------------------------- |
| 👨💼 Admin   | Full Management     | Manage users, students, teachers, classes, subjects, results, attendance, timetable and notices |
| 👨🏫 Teacher | Academic Management | Assigned students, remarks, attendance and timetable                                            |
| 👨🎓 Student | Personal Access     | Own profile, results, attendance, timetable, notices, progress and notes                        |

---

# 👨🎓 Student Portal

Students have access to a dedicated dashboard containing their personal and academic information.

### Student Features

* 👤 Personal Profile
* 📊 Academic Results
* 📅 Timetable
* ✅ Attendance
* 📢 Notices
* 📈 Progress
* 📝 Teacher Remarks
* 📚 Notes

### Student Privacy

Students should only be able to access information belonging to their own account.

They should not be able to:

* Access another student's profile
* Modify their own results
* Modify another student's information
* Access teacher-only management tools
* Access administrator functions

---

# 👨🏫 Teacher Portal

Teachers receive a dedicated dashboard for their assigned academic responsibilities.

### Teacher Features

* 👨🎓 View assigned students
* 📝 Add student remarks
* ✅ Manage attendance
* 📅 View timetable
* 🏫 Access assigned class information

Teacher permissions should be restricted to the data and operations necessary for their assigned responsibilities.

---

# 👨💼 Admin Portal

The administrator has the highest level of access within the system.

### Administrative Features

#### Student Management

* Create students
* Update student information
* View student profiles
* Manage student IDs

#### Teacher Management

* Create teacher accounts
* Manage teacher information
* Assign teachers
* Manage teacher access

#### Class Management

* Manage classes
* Manage sections
* Manage class information

#### Subject Management

* Create subjects
* Update subjects
* Assign subjects where applicable

#### Results Management

* Manage student results
* Update marks
* Organize academic records

#### Attendance

* Manage attendance records
* Review attendance information

#### Timetable

* Manage class timetables
* Organize academic schedules

#### Notices

* Create notices
* Update announcements
* Publish school information

#### User Accounts

* Manage system users
* Control access
* Maintain role-based permissions

---

# 🌐 Public Website Pages

The public-facing website includes:

1. 🏠 Home
2. 🏫 About School
3. 👤 Principal's Message
4. 📚 Academics
5. 📝 Admissions
6. 👨🏫 Teachers / Staff
7. 🖼️ Gallery

The public website is designed to provide visitors with a professional overview of the school without requiring authentication.

---

# 🧰 Technology Stack

The project uses a modern web development stack.

## Frontend

* **React 19**
* **TypeScript**
* **Vite**
* **Tailwind CSS**
* **Lucide React**
* **Motion**

## Backend / Server Support

* **Express**
* **Node.js ecosystem**

## Database

* **Firebase Realtime Database**

## Authentication

* **Firebase Authentication**

## Development

* TypeScript
* Vite
* npm
* ESLint / TypeScript checking

The repository's current package configuration confirms React, TypeScript, Vite, Firebase, Tailwind CSS, Express, Motion, Lucide React and related tooling.

---

# 🏗️ System Architecture

The application follows a modern web application architecture:

```text
                    ┌─────────────────────┐
                    │      Website        │
                    │   Public Visitors   │
                    └──────────┬──────────┘
                               │
                               ▼
                    ┌─────────────────────┐
                    │     React / Vite    │
                    │    Frontend UI      │
                    └──────────┬──────────┘
                               │
                 ┌─────────────┼─────────────┐
                 │             │             │
                 ▼             ▼             ▼
          ┌────────────┐ ┌────────────┐ ┌────────────┐
          │   Admin    │ │  Teacher   │ │  Student   │
          │  Portal    │ │  Portal    │ │  Portal    │
          └─────┬──────┘ └─────┬──────┘ └─────┬──────┘
                │              │              │
                └──────────────┼──────────────┘
                               ▼
                    ┌─────────────────────┐
                    │ Firebase Auth       │
                    │ Authentication      │
                    └──────────┬──────────┘
                               │
                               ▼
                    ┌─────────────────────┐
                    │ Firebase Realtime   │
                    │ Database            │
                    └─────────────────────┘
```

---

# 🔐 Authentication

The application uses Firebase Authentication to provide authenticated access to the management portal.

The authentication system separates users according to their roles:

```text
User
 │
 ├── Admin
 │      └── Admin Dashboard
 │
 ├── Teacher
 │      └── Teacher Dashboard
 │
 └── Student
        └── Student Dashboard
```

Authentication should always be combined with authorization.

**Authentication answers:**

> Who is the user?

**Authorization answers:**

> What is this user allowed to access?

---

# 🗄️ Database

The application uses **Firebase Realtime Database**.

The database stores information required by the school management portal, including:

* Users
* Students
* Teachers
* Classes
* Sections
* Subjects
* Results
* Attendance
* Timetables
* Notices
* Remarks
* Notes
* Progress information

A recommended conceptual structure is:

```text
/
├── users/
│   ├── admin/
│   ├── teachers/
│   └── students/
│
├── students/
│
├── teachers/
│
├── classes/
│
├── sections/
│
├── subjects/
│
├── results/
│
├── attendance/
│
├── timetables/
│
├── notices/
│
├── remarks/
│
└── notes/
```

> The exact Firebase database paths should always match the application's implementation and Firebase Security Rules.

---

# 🛡️ Security

Security is a major requirement of the management portal because the system handles student and academic information.

The application should implement:

* Role-based access control
* Firebase Security Rules
* Protected routes
* Input validation
* Secure environment variables
* Authentication/session handling
* Restricted administrative operations
* Student data isolation

---

# 🔒 Security Model

A recommended permission model is:

```text
ADMIN
 ├── Students
 ├── Teachers
 ├── Classes
 ├── Subjects
 ├── Results
 ├── Attendance
 ├── Timetable
 ├── Notices
 └── Users

TEACHER
 ├── Assigned Students
 ├── Remarks
 ├── Attendance
 └── Timetable

STUDENT
 ├── Own Profile
 ├── Own Results
 ├── Own Attendance
 ├── Timetable
 ├── Notices
 ├── Progress
 └── Notes
```

---

# 📱 Responsive Design

The website is designed with a professional school-corporate visual identity and responsive layout.

The interface should work across:

* 📱 Mobile phones
* 📲 Tablets
* 💻 Laptops
* 🖥️ Desktop computers

Responsive design priorities include:

* Flexible layouts
* Mobile navigation
* Responsive dashboards
* Touch-friendly controls
* Readable typography
* Adaptive tables
* Responsive cards
* Consistent spacing

---

# 📁 Project Structure

A typical structure for the project is:

```text
FG/
│
├── public/
│
├── src/
│   ├── components/
│   ├── pages/
│   ├── layouts/
│   ├── services/
│   ├── hooks/
│   ├── utils/
│   ├── types/
│   ├── assets/
│   └── ...
│
├── .env
├── .gitignore
├── package.json
├── tsconfig.json
├── vite.config.*
├── index.html
└── README.md
```

> Directory names may differ as the project evolves. Keep this section synchronized with the actual source structure.

---

# 🚀 Getting Started

## Prerequisites

Before running the project, install:

* Node.js
* npm
* Git

Verify your installation:

```bash
node --version
npm --version
git --version
```

---

## Clone the Repository

```bash
git clone https://github.com/hissansethi0/FG.git
```

Enter the project directory:

```bash
cd FG
```

---

## Install Dependencies

```bash
npm install
```

---

# ⚙️ Environment Variables

Never commit private credentials or secret configuration values to GitHub.

Create an environment file such as:

```text
.env
```

Depending on the implementation, Firebase configuration may use variables similar to:

```env
VITE_FIREBASE_API_KEY=your_api_key
VITE_FIREBASE_AUTH_DOMAIN=your_auth_domain
VITE_FIREBASE_DATABASE_URL=your_database_url
VITE_FIREBASE_PROJECT_ID=your_project_id
VITE_FIREBASE_STORAGE_BUCKET=your_storage_bucket
VITE_FIREBASE_MESSAGING_SENDER_ID=your_sender_id
VITE_FIREBASE_APP_ID=your_app_id
```

### Important

These are **placeholders only**.

Do not publish real private credentials in:

* README.md
* GitHub Issues
* Screenshots
* Public documentation
* Chat messages
* Source control

Also make sure `.env` is included in `.gitignore` where appropriate.

---

# 🔥 Firebase Configuration

To configure Firebase:

1. Create or open a Firebase project.
2. Register the web application.
3. Enable Firebase Authentication.
4. Configure the required sign-in method.
5. Create a Firebase Realtime Database.
6. Configure appropriate database rules.
7. Add the Firebase configuration to the local environment.
8. Start the application.
9. Test authentication.
10. Test role-based access.

---

# 💻 Development

Start the local development server:

```bash
npm run dev
```

The project's current configuration uses Vite and starts the development server on port `3000`.

Then open:

```text
http://localhost:3000
```

---

# 🧪 Type Checking

The project currently provides a TypeScript checking script:

```bash
npm run lint
```

This runs:

```text
tsc --noEmit
```

and checks the project without producing compiled output.

---

# 📦 Production Build

Create a production build:

```bash
npm run build
```

Preview the production build locally:

```bash
npm run preview
```

The project's package configuration currently defines both commands.

---

# 🌍 Deployment

The production website is hosted on Netlify.

### Live Website

**FG Public High School (Boys) — Peshawar Cantt**

https://fgpbs.netlify.app

### GitHub Repository

https://github.com/hissansethi0/FG

For a typical deployment:

```text
GitHub Repository
       │
       ▼
   Netlify
       │
       ▼
Production Website
```

Before deploying:

* Test authentication
* Verify Firebase configuration
* Check database rules
* Test all user roles
* Test mobile responsiveness
* Run the production build
* Check browser console errors
* Verify protected routes

---

# 🔄 User Access Flow

## Student

```text
Student Login
     │
     ▼
Authentication
     │
     ▼
Role Verification
     │
     ▼
Student Dashboard
     │
     ├── Profile
     ├── Results
     ├── Attendance
     ├── Timetable
     ├── Notices
     ├── Progress
     └── Notes
```

## Teacher

```text
Teacher Login
     │
     ▼
Authentication
     │
     ▼
Role Verification
     │
     ▼
Teacher Dashboard
     │
     ├── Assigned Students
     ├── Remarks
     ├── Attendance
     └── Timetable
```

## Admin

```text
Admin Login
     │
     ▼
Authentication
     │
     ▼
Role Verification
     │
     ▼
Admin Dashboard
     │
     ├── Students
     ├── Teachers
     ├── Classes
     ├── Subjects
     ├── Results
     ├── Attendance
     ├── Timetable
     ├── Notices
     └── Users
```

---

# 🗂️ Data Management

The portal is designed around centralized academic data.

### Student Data

Includes information such as:

* Student ID
* Student profile
* Class
* Section
* Results
* Attendance
* Progress
* Remarks
* Notes

### Teacher Data

Includes:

* Teacher identity
* Assigned students/classes
* Remarks
* Attendance responsibilities
* Timetable information

### Administrative Data

Includes:

* User accounts
* Classes
* Sections
* Subjects
* Academic records
* Notices
* System management information

---

# 🔐 Security Best Practices

For production use, administrators and developers should follow these principles.

### 1. Never expose secrets

Do not commit private environment configuration.

### 2. Use Firebase Security Rules

Client-side route protection alone is not sufficient.

Database rules must independently protect sensitive information.

### 3. Enforce role permissions

A user should never receive administrator permissions simply because a frontend route is accessible.

### 4. Protect student data

Students should only retrieve information belonging to their own account.

### 5. Validate input

User-provided information should be validated before being stored.

### 6. Protect administrative operations

Create/update/delete operations should require appropriate permissions.

### 7. Review authentication state

Authentication state should be handled consistently throughout the application.

### 8. Avoid sensitive information in logs

Do not print passwords, tokens or private student information to browser consoles.

---

# 🧰 Troubleshooting

## `npm install` fails

Try:

```bash
npm cache verify
npm install
```

If the problem continues, verify your Node.js and npm versions.

---

## Firebase authentication does not work

Check:

* Firebase project configuration
* Authentication provider
* Environment variables
* Firebase project ID
* Browser console
* Firebase Authentication settings

---

## Database data does not appear

Check:

* Realtime Database URL
* Firebase configuration
* Database path
* Authentication state
* Firebase Security Rules
* Browser console

---

## Production build fails

Run:

```bash
npm run lint
```

then:

```bash
npm run build
```

Read the first TypeScript/build error carefully before fixing subsequent errors.

---

# 🗺️ Future Roadmap

Potential future improvements include:

* [ ] Parent portal
* [ ] Online admission applications
* [ ] Online fee management
* [ ] Fee receipts
* [ ] Student ID card generation
* [ ] PDF result cards
* [ ] Printable report cards
* [ ] Advanced attendance reports
* [ ] Teacher attendance
* [ ] Automated notifications
* [ ] Email notifications
* [ ] SMS notifications
* [ ] Push notifications
* [ ] Advanced analytics dashboard
* [ ] Academic performance charts
* [ ] Exam schedule management
* [ ] Assignment management
* [ ] Homework management
* [ ] Digital library
* [ ] Online notes/document center
* [ ] Parent-teacher communication
* [ ] Backup and restore tools
* [ ] Audit logs
* [ ] Multi-language support

---

# 🧑💻 Development Guidelines

When extending the project:

1. Keep components reusable.
2. Keep authentication logic centralized.
3. Keep database operations organized.
4. Avoid duplicating Firebase queries.
5. Validate user input.
6. Follow role-based access control.
7. Keep sensitive configuration outside source control.
8. Test changes on mobile and desktop.
9. Run TypeScript checks before deployment.
10. Test all three user roles after major changes.

---

# 🤝 Contributing

Contributions and improvements are welcome.

Recommended workflow:

```bash
git checkout -b feature/your-feature
```

Make your changes, test them, and commit:

```bash
git add .
git commit -m "Add your feature"
```

Push the branch:

```bash
git push origin feature/your-feature
```

Then create a Pull Request on GitHub.

---

# 👨💻 Developer

## Hissan Sethi

**Web Developer & Programmer**

GitHub:

https://github.com/hissansethi0/FG

YouTube:

**ProgrammingWithHs**

Email:

**[hissansethi0@gmail.com](mailto:hissansethi0@gmail.com)**

---

# 📞 Contact

For project-related questions, development discussions, or technical issues:

**Developer:** Hissan Sethi

**Email:** [hissansethi0@gmail.com](mailto:hissansethi0@gmail.com)

**GitHub:** https://github.com/hissansethi0/FG

**Live Website:** https://fgpbs.netlify.app

---

# 🏫 School

**FG Public High School (Boys)**
**Khyber Road, Peshawar Cantt, Pakistan**

The platform is designed to support the school's mission of providing quality secondary education while maintaining academic excellence, discipline, character development and modern digital administration.

---

# 📜 License

This project is intended for the digital management and informational requirements of **FG Public High School (Boys), Peshawar Cantt**.

Unless otherwise specified by the project owner, the source code, design, school content, branding, data and associated materials should not be redistributed or reused for unrelated commercial purposes without appropriate permission.

---

# ⭐ Project

If you find this project useful or are interested in its development, you can explore the repository:

**GitHub:**
https://github.com/hissansethi0/FG

**Live Website:**
https://fgpbs.netlify.app

---

<p align="center">
  <strong>FG Public High School (Boys), Peshawar Cantt</strong>
  <br>
  Excellence • Discipline • Character • Leadership • Technology
</p>

<p align="center">
  Built with ❤️ by <strong>Hissan Sethi</strong>
</p>
