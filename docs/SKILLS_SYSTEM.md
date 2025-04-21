# Skills System Documentation

This document outlines the new skills selection feature for the profile edit form. The system uses a categorized approach to skills management with a searchable UI component.

## Database Structure

### Skills Table
Stores the predefined list of skills categorized by type:

| Column      | Type          | Description                       |
|-------------|---------------|-----------------------------------|
| id          | UUID          | Primary key                       |
| category    | VARCHAR(255)  | Skill category (e.g., "Dance")    |
| skill_name  | VARCHAR(255)  | Name of the skill                 |
| created_at  | TIMESTAMP     | Creation timestamp                |
| updated_at  | TIMESTAMP     | Last update timestamp             |

### User Skills Table
Maps users to their selected skills:

| Column      | Type          | Description                       |
|-------------|---------------|-----------------------------------|
| id          | UUID          | Primary key                       |
| user_id     | UUID          | Foreign key to auth.users table   |
| skill_id    | UUID          | Foreign key to skills table       |
| created_at  | TIMESTAMP     | Creation timestamp                |

## Component Architecture

### Skills Selection Component
- `SkillsSelect.tsx`: Main component for skill selection with search and categorized browsing
- Features:
  - Category-based skill organization
  - Real-time search filtering
  - Add/remove skill functionality
  - Maximum skill limit enforcement

### API Services
- `skills.service.ts`: Service layer for interacting with the skills database
- Key functions:
  - `fetchAllSkills()`: Get all available skills
  - `fetchGroupedSkills()`: Get skills grouped by category
  - `fetchUserSkills(userId)`: Get skills for a specific user
  - `saveUserSkills(userId, skillIds)`: Save a user's selected skills
  - `searchSkills(query)`: Search skills by name

## Integration with Profile Edit Form

The `ProfileEditForm` component integrates the new skills selection system by:
1. Replacing the simple dropdown with the `SkillsSelect` component
2. Updating the form submission logic to save skills to both tables
3. Handling the display of selected skills

## Migration

To migrate existing skills data from the old system (stored as arrays in the profiles table) to the new system:

1. Run the migration script: `npx ts-node scripts/migrate_skills.ts`
2. This script:
   - Fetches all skills from the skills table
   - Loads profiles with existing skills data
   - Maps old skill names to new skill IDs
   - Creates appropriate entries in the user_skills table

## Skills Categories

The system includes skills organized into the following categories:

1. Acting & Performance
2. Dance
3. Martial Arts & Combat
4. Movement & Sports
5. Music & Vocals
6. Modeling & Commercial
7. Special Skills

Each category contains a detailed list of skills relevant to performers and actors.

## Usage in Other Components

To use the skills selection component in other forms:

```tsx
import SkillsSelect from '@/components/forms/SkillsSelect';

// Within your form component
<SkillsSelect
  userId={user?.id || ''}
  selectedSkills={currentSkills}
  onChange={handleSkillsChange}
  maxSkills={15}
/>
```

## Security Considerations

The skills system implements Row-Level Security (RLS) policies to ensure:
- Anyone can view the skills list
- Users can only view skills for public profiles or their own profile
- Users can only add/remove skills for their own profile 