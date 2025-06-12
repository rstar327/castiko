# DateCalendar Component Fix

## Problem

The DateCalendar component was throwing the following error:

```
MUI: A component is changing the uncontrolled value state of DateCalendar to be controlled.
Elements should not switch from uncontrolled to controlled (or vice versa).
Decide between using a controlled or uncontrolled DateCalendar element for the lifetime of the component.
```

This was happening because:

1. The component was sometimes switching between controlled and uncontrolled states
2. The component was receiving empty string values instead of null
3. The DateCalendar from MUI requires proper handling of controlled state

## Solution

### 1. Fixed in src/components/ui/date-calendar.tsx

We added internal state management to ensure the component is always in a controlled state:

```tsx
// Use state to manage the value internally
const [internalValue, setInternalValue] = React.useState<dayjs.Dayjs | null>(
  value ? dayjs(value) : (defaultValue ? dayjs(defaultValue) : null)
);

// Update internal value when props change
React.useEffect(() => {
  if (value) {
    setInternalValue(dayjs(value));
  } else if (value === null || value === '') {
    setInternalValue(null);
  }
}, [value]);
```

This ensures the component maintains a consistent controlled state throughout its lifecycle.

### 2. Fixed in ProfileEditForm.tsx

We improved the date handling in the form:

1. Added a unique `key` to the Calendar component to ensure proper re-rendering
2. Ensured consistent value handling (`null` instead of empty string)
3. Properly formatted the date for form state updates

## Preventing Future Issues

### For MUI Date Components:

1. Always use internal state management for MUI date components
2. Be consistent with null values vs. empty strings
3. Add a unique key when the component is in a dynamic context
4. Use React.useEffect properly to sync props with internal state

### General Vite Dependency Issues:

1. Use `npm run dev:fresh` when experiencing dependency issues
2. For persistent problems, run `./reset-vite-cache.sh && npm run dev:fresh`

## Technical Details

The DateCalendar component from MUI has specific requirements for handling controlled components:

1. It needs to receive either a valid dayjs object or null, not undefined
2. Once controlled, it must remain controlled
3. The value prop must be consistent in type throughout the component lifecycle

By adding internal state management and proper effect hooks, we ensure the component meets these requirements. 