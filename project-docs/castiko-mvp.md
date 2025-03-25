# Castiko MVP - Project Documentation

## Table of Contents
1. [Project Overview](#project-overview)
2. [Core Features](#core-features)
3. [Technical Architecture](#technical-architecture)
4. [Frontend Guidelines](#frontend-guidelines)
5. [Backend Guidelines](#backend-guidelines)
6. [Database Schema](#database-schema)
7. [API Documentation](#api-documentation)
8. [Deployment Guidelines](#deployment-guidelines)

## Project Overview

### Objective
Build a web application that allows actors to create, update, and share their professional profiles. The app will provide public profile links, real-time view notifications, and essential features to streamline profile sharing in the entertainment industry.

### Target Audience
- Actors
- Performers
- Entertainment professionals looking to showcase their work
- Casting directors and agents (as viewers)

## Core Features

### Authentication & User Management
- [x] Phone number + OTP-based login/signup
- [x] OTP-based password recovery
- [x] Consent checkbox for T&C during signup
- [x] Logout & account deletion options

### Profile Management
#### Required Fields
- First Name, Last Name
- Date of Birth (DOB)
- Height
- Current Location (dropdown, metros pinned on top)
- Screen Age (min/max range)
- Photo Gallery (up to 5 images)
- Profile Image (1 image)
- Introduction Video (YouTube link only)
- Video Links (YouTube & Instagram only)
- Education & Training (text area)
- Skills (dynamic multiselect)
- Languages (multiselect)
- Social Links (IMDB, Instagram, Facebook, Website)
- WhatsApp Chat Link

#### Features
- Auto-save functionality
- Profile visibility toggle
- Custom message for private profiles
- Real-time view notifications

### Landing Page
- Headline: "Share your acting profile like a pro"
- Key sections:
  - Benefits overview
  - Creator's story with screenshots
  - View notifications preview
  - Coffee donation link
  - Call-to-action buttons

## Technical Architecture

### Frontend Stack
- Framework: Next.js
- UI Components: ShadCN UI
- Styling: Tailwind CSS
- Form Management: React Hook Form + Zod
- State Management: React Context/Zustand
- API Client: Axios

### Backend Stack
- Runtime: Node.js
- Framework: Express.js
- Authentication: Supabase Auth
- Database: PostgreSQL
- ORM: Prisma
- File Storage: Cloudinary/AWS S3

### Database Schema

```sql
-- Users Table (handled by Supabase Auth)
-- Profiles Table
CREATE TABLE profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id),
  first_name TEXT,
  last_name TEXT,
  phone_number TEXT,
  height TEXT,
  location TEXT,
  screen_age_min INTEGER DEFAULT 0,
  screen_age_max INTEGER DEFAULT 0,
  skills TEXT[] DEFAULT '{}',
  languages TEXT[] DEFAULT '{}',
  education TEXT,
  introduction TEXT,
  social JSONB DEFAULT '{}',
  is_profile_public BOOLEAN DEFAULT true,
  is_profile_complete BOOLEAN DEFAULT false,
  profile_image TEXT,
  photos TEXT[] DEFAULT '{}',
  username TEXT UNIQUE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now())
);

-- Profile Views Table
CREATE TABLE profile_views (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  profile_id UUID REFERENCES profiles(id),
  viewer_id UUID REFERENCES profiles(id),
  viewed_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now())
);
```

### API Routes

```typescript
// Authentication Routes
POST /api/auth/signup
POST /api/auth/login
POST /api/auth/verify-otp
POST /api/auth/reset-password

// Profile Routes
GET /api/profiles/:username
PUT /api/profiles/:id
DELETE /api/profiles/:id
POST /api/profiles/:id/media
DELETE /api/profiles/:id/media/:mediaId

// Notification Routes
GET /api/notifications
POST /api/notifications/mark-read
```

## Frontend Guidelines

### Project Structure 