# AI Copilot Integration Guide

## Overview

The AI Copilot provides contextual assistance, suggestions, and insights throughout the LegalFlow application. It uses the design system tokens and adapts to light/dark mode automatically.

## Components

### 1. AICopilot Component

**Location:** `client/src/components/legal/widgets/AICopilot.tsx`

**Features:**
- Fixed (bottom-right) or inline positioning
- Collapsible interface with localStorage persistence
- Loading and error states
- Message input with Enter-to-send
- Suggestion types: insight, warning, action, citation
- Fully responsive

### 2. useAISuggestions Hook

**Location:** `client/src/hooks/legal/useAISuggestions.ts`

**Purpose:** Generates contextual AI suggestions based on page/data context

**Supported Pages:**
- `dashboard` - Practice overview insights
- `matters-list` - Matter filtering and organization tips
- `clients-list` - Client management suggestions
- `matter-detail` - Case-specific recommendations
- `billing` - Time tracking and invoicing guidance

## Integration Examples

### Fixed Position (Bottom-Right)

**Best for:** Dashboard, global pages

```tsx
import { AICopilot } from '@/components/legal/widgets/AICopilot';
import { useAISuggestions } from '@/hooks/legal/useAISuggestions';

export const Dashboard: React.FC = () => {
  const { suggestions, loading } = useAISuggestions({
    page: 'dashboard',
    data: stats,
  });

  return (
    <div>
      {/* Page content */}

      {/* AI Copilot - Fixed bottom-right */}
      <AICopilot
        id="dashboard"
        title="AI Copilot"
        context="Dashboard Overview"
        suggestions={suggestions}
        loading={loading}
        position="fixed"
        promptPlaceholder="Ask about your practice metrics..."
        onSendMessage={(msg) => console.log('AI Message:', msg)}
      />
    </div>
  );
};
```

### Inline Position (Within Page)

**Best for:** List pages, detail pages

```tsx
import { AICopilot } from '@/components/legal/widgets/AICopilot';
import { useAISuggestions } from '@/hooks/legal/useAISuggestions';

export const MattersList: React.FC = () => {
  const { suggestions, loading } = useAISuggestions({
    page: 'matters-list',
    data: { matters },
    filters: { searchQuery, statusFilter },
  });

  return (
    <div className="space-y-6">
      {/* AI Copilot - Inline at top of page */}
      <AICopilot
        id="matters-list"
        title="AI Insights"
        context="Matters List"
        suggestions={suggestions}
        loading={loading}
        position="inline"
        defaultExpanded={false}
        promptPlaceholder="Ask about your matters..."
        onSendMessage={(msg) => console.log('AI Message:', msg)}
      />

      {/* Rest of page content */}
    </div>
  );
};
```

## AICopilot Props

```typescript
interface AICopilotProps {
  /** Unique ID for localStorage key (e.g., "dashboard", "matters-list") */
  id: string;

  /** Display title (default: "AI Copilot") */
  title?: string;

  /** Current context for AI (e.g., "Dashboard Overview") */
  context: string;

  /** Array of suggestions to display */
  suggestions: AISuggestion[];

  /** Loading state while generating suggestions */
  loading?: boolean;

  /** Error message to display */
  error?: string;

  /** Input placeholder text */
  promptPlaceholder?: string;

  /** Callback when user sends a message */
  onSendMessage?: (message: string) => void;

  /** Position: "fixed" (bottom-right) or "inline" */
  position?: 'fixed' | 'inline';

  /** Default expanded state (default: false) */
  defaultExpanded?: boolean;
}
```

## AISuggestion Interface

```typescript
interface AISuggestion {
  id: string;
  type: 'insight' | 'warning' | 'action' | 'citation';
  title: string;
  description: string;
  citation?: string; // Optional legal citation
  action?: {
    label: string;
    onClick: () => void;
  };
}
```

## Adding Custom Suggestions

### 1. Add Page Handler to useAISuggestions Hook

**File:** `client/src/hooks/legal/useAISuggestions.ts`

```typescript
const generateMyPageSuggestions = (context: AIContext): AISuggestion[] => {
  const suggestions: AISuggestion[] = [];

  // Example: Data-driven insight
  if (context.data?.itemCount > 10) {
    suggestions.push({
      id: 'large-dataset',
      type: 'insight',
      title: 'Large Dataset Detected',
      description: 'Consider using filters to narrow down your view for better performance.',
    });
  }

  // Example: Warning with action
  suggestions.push({
    id: 'action-required',
    type: 'warning',
    title: 'Action Required',
    description: 'You have 5 pending items that need review.',
    action: {
      label: 'Review Now',
      onClick: () => console.log('Navigate to pending items'),
    },
  });

  // Example: Citation
  suggestions.push({
    id: 'best-practice',
    type: 'citation',
    title: 'Best Practice',
    description: 'Regular backups are recommended for document management.',
    citation: 'ABA Legal Technology Resource Center - Data Security Guidelines',
  });

  return suggestions;
};

// Add to switch statement in useAISuggestions hook
case 'my-page':
  newSuggestions = generateMyPageSuggestions(context);
  break;
```

### 2. Integrate in Your Page

```tsx
const { suggestions, loading } = useAISuggestions({
  page: 'my-page', // Must match case in hook
  data: { itemCount: items.length },
  filters: currentFilters,
});
```

## Styling

The AI Copilot uses the LegalFlow design system:

- **Colors:** CSS custom properties (`var(--legal-*)`)
- **Light/Dark Mode:** Automatically adapts
- **Gold Accent:** Highlights for premium AI features
- **Navy Primary:** Consistent with brand
- **Transitions:** 150ms for smooth interactions

### Suggestion Type Colors

- **Insight:** Gold background (`--legal-gold`)
- **Warning:** Red background (red-500)
- **Action:** Green background (green-500)
- **Citation:** Navy background (`--legal-primary`)

## Keyboard Shortcuts

- **Enter:** Send message (when input focused)
- **Shift+Enter:** New line in message

## State Persistence

The copilot automatically saves its expanded/collapsed state to localStorage:

```javascript
localStorage.setItem(`legalflow-copilot-${id}`, JSON.stringify(isExpanded));
```

## Future Enhancements

Potential additions for production:

1. **Real AI Integration:** Connect to OpenAI/Claude API
2. **Conversation History:** Store and display past interactions
3. **Context Extraction:** Automatically extract relevant data from page
4. **Suggested Actions:** Deep links to specific workflows
5. **Voice Input:** Speech-to-text for hands-free operation
6. **Multi-language:** Support for non-English legal systems

## Examples in Production

**Pages with AI Copilot:**
- ✅ Dashboard (fixed position)
- ✅ Matters List (inline position)
- 🔄 Clients List (ready to integrate)
- 🔄 Matter Detail (ready to integrate)
- 🔄 Time & Billing (ready to integrate)

## Troubleshooting

### Copilot Not Showing

1. Check import statements
2. Verify `id` prop is unique
3. Ensure `suggestions` array is passed

### Suggestions Not Updating

1. Check `useAISuggestions` context object
2. Verify page name matches switch case
3. Add console.log to debug suggestion generation

### Styling Issues

1. Ensure `@/styles/legal.css` is imported
2. Check CSS custom properties are defined
3. Verify design system tokens are loaded

## Performance

- **Lazy Loading:** Consider code-splitting for large pages
- **Debouncing:** Suggestions update with 500ms delay
- **Memoization:** Use `React.memo` for suggestion components if needed

## Accessibility

- **ARIA Labels:** All interactive elements labeled
- **Keyboard Navigation:** Full keyboard support
- **Screen Readers:** Descriptive text for assistive tech
- **Focus Management:** Proper focus states and tabbing

---

**Last Updated:** Sprint 4 - AI Copilot Implementation
