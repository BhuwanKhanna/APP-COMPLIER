import { EvalPrompt } from '../src/types';

export const EVAL_DATASET: EvalPrompt[] = [
  // 10 Real Product Prompts
  {
    id: 'prod-crm',
    type: 'product',
    tag: 'CRM System',
    prompt: 'Build a CRM with login, contacts, dashboard, role-based access, and premium plan with payments. Admins can see analytics.'
  },
  {
    id: 'prod-ecom',
    type: 'product',
    tag: 'E-Commerce Store',
    prompt: 'An e-commerce store with product listings, cart, order history, and coupon management. Customers can browse and purchase, Admins manage inventory.'
  },
  {
    id: 'prod-kanban',
    type: 'product',
    tag: 'Kanban Task Board',
    prompt: 'A Kanban-style project management app with cards, columns, assignees, subtasks, and due dates. Team members can update status, project managers see velocity charts.'
  },
  {
    id: 'prod-clinic',
    type: 'product',
    tag: 'Medical Clinic Planner',
    prompt: 'A clinic appointment scheduling app for patients and doctors. Patients can book slots, doctors can manage availability and write prescriptions.'
  },
  {
    id: 'prod-saas',
    type: 'product',
    tag: 'Fitness Coaching SaaS',
    prompt: 'A fitness coaching SaaS where trainers create workout plans and clients log their workouts. Has premium gating for advanced video guides.'
  },
  {
    id: 'prod-inventory',
    type: 'product',
    tag: 'Inventory Manager',
    prompt: 'An inventory tracking system for a warehouse with barcode IDs, stock levels, suppliers, and reorder alerts when stock drops below threshold.'
  },
  {
    id: 'prod-event',
    type: 'product',
    tag: 'Event Ticket Portal',
    prompt: 'An event registration and management system where organizers create events, attendees buy tickets (standard vs VIP), and check-in via QR-code status.'
  },
  {
    id: 'prod-realestate',
    type: 'product',
    tag: 'Real Estate Portal',
    prompt: 'A real estate listing portal with property details, agent contact forms, and advanced search filters for price, beds, and location.'
  },
  {
    id: 'prod-lms',
    type: 'product',
    tag: 'LMS School Portal',
    prompt: 'An online school LMS where teachers post courses with lessons and quizzes, and students enroll, take quizzes, and track grades.'
  },
  {
    id: 'prod-expense',
    type: 'product',
    tag: 'Enterprise Expenses',
    prompt: 'An enterprise expense reporting app with receipt logging, approvals, departments, and reimbursement tracking. Managers approve, Finance processes.'
  },

  // 10 Edge Cases
  {
    id: 'edge-vague-site',
    type: 'edge',
    tag: 'Extremely Vague Website',
    prompt: 'Make a website with some databases.'
  },
  {
    id: 'edge-vague-saas',
    type: 'edge',
    tag: 'Vague SaaS Pitch',
    prompt: 'I want a cool SaaS app to make money.'
  },
  {
    id: 'edge-conflict-auth',
    type: 'edge',
    tag: 'Conflicting Access Rules',
    prompt: 'Build an app where only Admins can create posts, but normal users have full write permissions to everything, and premium costs nothing but is gated behind paywalls.'
  },
  {
    id: 'edge-conflict-nodb',
    type: 'edge',
    tag: 'Conflicting DB Requirement',
    prompt: 'An app that doesn\'t use any database at all to store info, but has an order history screen that shows all previous sales across sessions.'
  },
  {
    id: 'edge-inc-chat',
    type: 'edge',
    tag: 'Incomplete Chat Scope',
    prompt: 'A messaging app for groups.'
  },
  {
    id: 'edge-inc-taxi',
    type: 'edge',
    tag: 'Incomplete Ride Sharing',
    prompt: 'A taxi app like Uber.'
  },
  {
    id: 'edge-vague-ai',
    type: 'edge',
    tag: 'Vague AI Hype',
    prompt: 'An AI tool that does smart things with data.'
  },
  {
    id: 'edge-conflict-public',
    type: 'edge',
    tag: 'Conflicting Read Permissions',
    prompt: 'A blog where everyone can see all posts, but only people who are logged in can read posts, and it is completely open public access.'
  },
  {
    id: 'edge-inc-feedback',
    type: 'edge',
    tag: 'Incomplete Form Layout',
    prompt: 'A feedback form with feedback table.'
  },
  {
    id: 'edge-conflict-admin',
    type: 'edge',
    tag: 'Conflicting Admin Roles',
    prompt: 'An admin panel where admins are read-only and have no access to analytics, while normal users can delete the database and configure system settings.'
  }
];
