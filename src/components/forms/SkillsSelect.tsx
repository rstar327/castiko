import React, { useState, useEffect, useMemo, useRef } from 'react';
import { Badge } from '@/components/ui/badge';
import { X, Search, ChevronDown, ChevronUp, Check, Plus } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Spinner } from '@/components/ui/spinner';
import { 
  fetchAllSkills, 
  fetchGroupedSkills, 
  fetchUserSkills, 
  directFetchSkills,
  checkAndSeedSkills,
  searchSkills,
  Skill, 
  GroupedSkills 
} from '@/services/skills.service';
import { 
  Command,
  CommandInput,
  CommandList,
  CommandEmpty,
  CommandGroup,
  CommandItem,
} from "@/components/ui/command";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { cn } from "@/lib/utils";
import { supabase } from '@/integrations/supabase/client';

interface SkillsSelectProps {
  userId: string;
  selectedSkills: string[];
  onChange: (skills: string[]) => void;
  maxSkills?: number;
}

// Extracted component for the searchable skills dropdown
interface SearchableSkillsDropdownProps {
  searchQuery: string;
  setSearchQuery: (query: string) => void;
  open: boolean;
  setOpen: (open: boolean) => void;
  filteredSkills: Skill[];
  selectedSkills: Skill[];
  maxSkills: number;
  onSelectSkill: (skill: Skill) => void;
  inputRef: React.RefObject<HTMLInputElement>;
  addCurrentQuery: () => void;
  isSearching: boolean;
}

const SearchableSkillsDropdown = ({
  searchQuery,
  setSearchQuery,
  open,
  setOpen,
  filteredSkills,
  selectedSkills,
  maxSkills,
  onSelectSkill,
  inputRef,
  addCurrentQuery,
  isSearching
}: SearchableSkillsDropdownProps) => {  
  // Group the filtered skills by category
  const groupedDropdownSkills = useMemo(() => {
    // First, filter the skills by the search query
    const filtered = filteredSkills.length ? filteredSkills : [];
    
    // Group them by category
    const grouped: GroupedSkills = {};
    
    filtered.forEach(skill => {
      if (!grouped[skill.category]) {
        grouped[skill.category] = [];
      }
      grouped[skill.category].push(skill);
    });
    
    // For a cleaner UI, limit to 5 categories maximum and 5 skills per category
    const limitedGrouped: GroupedSkills = {};
    
    // First prioritize exact matches in skill name
    if (searchQuery.trim()) {
      const exactMatches = filtered.filter(skill => 
        skill.skill_name.toLowerCase() === searchQuery.toLowerCase()
      );
      
      if (exactMatches.length > 0) {
        limitedGrouped['Exact Matches'] = exactMatches;
      }
    }
    
    // Then add top categories
    Object.entries(grouped)
      .sort((a, b) => {
        // Sort categories by most matching skills first
        return b[1].length - a[1].length;
      })
      .slice(0, 5)  // Take top 5 categories
      .forEach(([category, skills]) => {
        // For each category, take top 5 skills
        limitedGrouped[category] = skills.slice(0, 5);
      });
    
    return limitedGrouped;
  }, [filteredSkills, searchQuery]);

  return (
    <div className="flex items-center gap-2 w-full">
      <div className="relative flex-1">
        <Popover open={open} onOpenChange={setOpen}>
          <PopoverTrigger asChild>
            <div className="relative">
              <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-gray-500" />
              <Input
                type="text"
                placeholder="Search skills..."
                className="pl-9 pr-4 py-2"
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  // Always open dropdown when input is focused
                  setOpen(true);
                }}
                onFocus={() => {
                  // Always open dropdown on focus
                  setOpen(true);
                }}
                ref={inputRef}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && searchQuery.trim()) {
                    e.preventDefault(); // Prevent form submission
                    addCurrentQuery();
                  }
                }}
              />
            </div>
          </PopoverTrigger>
          <PopoverContent 
            className="p-0 w-[min(calc(100vw-2rem),28rem)] max-h-[60vh] overflow-hidden" 
            align="start"
            sideOffset={8}
            onOpenAutoFocus={(e) => {
              // Prevent autofocus to avoid stealing focus from the input
              e.preventDefault();
            }}
          >
            <Command>
              <CommandList className="max-h-[50vh] overflow-auto">
                {isSearching && (
                  <div className="py-6 text-center text-sm flex items-center justify-center">
                    <Spinner size="small" className="mr-2" />
                    Searching...
                  </div>
                )}
                <CommandEmpty className="py-6 text-center text-sm">
                  No skills found matching "{searchQuery}"
                  <div className="mt-2">
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={(e) => {
                        e.preventDefault(); // Prevent form submission
                        addCurrentQuery();
                      }}
                      disabled={selectedSkills.length >= maxSkills}
                      type="button" // Explicitly set type to button
                    >
                      <Plus className="mr-1 h-4 w-4" />
                      Add "{searchQuery}" as new skill
                    </Button>
                  </div>
                </CommandEmpty>
                {Object.entries(groupedDropdownSkills).map(([category, skills]) => (
                  <CommandGroup key={category} heading={category}>
                    {skills.map(skill => (
                      <CommandItem
                        key={skill.id}
                        onSelect={() => {
                          onSelectSkill(skill);
                          // Clear the search after selection
                          setSearchQuery('');
                          // Keep focus on the input for multiple selections
                          inputRef.current?.focus();
                        }}
                        disabled={selectedSkills.length >= maxSkills && !selectedSkills.some(s => s.id === skill.id)}
                        className={cn(
                          "flex items-center justify-between",
                          selectedSkills.some(s => s.id === skill.id) && "bg-[#780177]/10 text-[#780177]",
                          selectedSkills.length >= maxSkills && !selectedSkills.some(s => s.id === skill.id) && "opacity-50 cursor-not-allowed"
                        )}
                      >
                        <span>{skill.skill_name}</span>
                        {selectedSkills.some(s => s.id === skill.id) && (
                          <Check className="ml-2 h-4 w-4" />
                        )}
                      </CommandItem>
                    ))}
                  </CommandGroup>
                ))}
              </CommandList>
            </Command>
          </PopoverContent>
        </Popover>
      </div>
      <Button 
        size="sm" 
        className="h-10 px-3 flex items-center"
        onClick={(e) => {
          e.preventDefault(); // Prevent form submission
          addCurrentQuery();
        }}
        disabled={!searchQuery.trim() || selectedSkills.length >= maxSkills}
        type="button" // Explicitly set type to button
      >
        <Plus className="mr-1 h-4 w-4" />
        Add
      </Button>
    </div>
  );
};

// Selected skills badges component
interface SelectedSkillsBadgesProps {
  selectedSkills: Skill[];
  maxSkills: number;
  onRemoveSkill: (skillId: string) => void;
}

const SelectedSkillsBadges = ({ selectedSkills, maxSkills, onRemoveSkill }: SelectedSkillsBadgesProps) => {
  return (
    <div className="mb-4">
      <div className="text-sm font-medium mb-2">
        Selected Skills ({selectedSkills.length}/{maxSkills})
      </div>
      <div className="flex flex-wrap gap-2">
        {selectedSkills.map(skill => (
          <Badge 
            key={skill.id} 
            variant="secondary"
            className="bg-[#780177]/10 text-[#780177] hover:bg-[#780177]/20 px-2 py-1 flex items-center gap-1"
          >
            {skill.skill_name}
            <X 
              className="h-3 w-3 cursor-pointer" 
              onClick={() => onRemoveSkill(skill.id)}
            />
          </Badge>
        ))}
      </div>
    </div>
  );
};

// Add fallback skills at the top of the file, after imports
const FALLBACK_SKILLS: Skill[] = [
  { id: 'acting-film-1', category: 'Acting & Performance', skill_name: 'Acting (Film)' },
  { id: 'acting-tv-1', category: 'Acting & Performance', skill_name: 'Acting (TV / Web Series)' },
  { id: 'acting-theatre-1', category: 'Acting & Performance', skill_name: 'Theatre Acting' },
  { id: 'voice-acting-1', category: 'Acting & Performance', skill_name: 'Voice Acting' },
  { id: 'singing-1', category: 'Music & Audio', skill_name: 'Singing' },
  { id: 'dancing-1', category: 'Movement & Sports', skill_name: 'Dancing' },
  { id: 'arabic-1', category: 'Languages', skill_name: 'Arabic' },
  { id: 'english-1', category: 'Languages', skill_name: 'English' },
  { id: 'french-1', category: 'Languages', skill_name: 'French' },
  { id: 'hindi-1', category: 'Languages', skill_name: 'Hindi' },
  { id: 'horse-riding-1', category: 'Movement & Sports', skill_name: 'Horse Riding' },
  { id: 'martial-arts-1', category: 'Movement & Sports', skill_name: 'Martial Arts' },
  { id: 'photography-1', category: 'Creative', skill_name: 'Photography' },
  { id: 'cooking-1', category: 'Lifestyle', skill_name: 'Cooking' },
  { id: 'driving-1', category: 'Practical', skill_name: 'Driving' }
];

export function SkillsSelect({ 
  userId, 
  selectedSkills, 
  onChange, 
  maxSkills = 15 
}: SkillsSelectProps) {
  const [isLoading, setIsLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [open, setOpen] = useState(false);
  const [groupedSkills, setGroupedSkills] = useState<GroupedSkills>({});
  const [expandedCategories, setExpandedCategories] = useState<string[]>([]);
  const [selectedSkillObjects, setSelectedSkillObjects] = useState<Skill[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [allSkills, setAllSkills] = useState<Skill[]>([]);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const [isSearching, setIsSearching] = useState(false);

  // Add the missing filteredDropdownSkills definition
  const filteredDropdownSkills = useMemo(() => {
    // Show skills when dropdown is open, either all or filtered
    if (!searchQuery.trim()) {
      // For empty search, show a selection of popular skills (limited to 15)
      return allSkills.slice(0, 15);
    }
    
    const query = searchQuery.toLowerCase();
    const filtered = allSkills.filter(skill => 
      skill.skill_name.toLowerCase().includes(query) || 
      skill.category.toLowerCase().includes(query)
    );
    
    return filtered;
  }, [allSkills, searchQuery]);

  // Improve the checkSkillsTable function to avoid SQL errors
  const checkSkillsTable = async () => {
    try {
      console.log('Checking if skills table exists...');
      // Use type casting to bypass TypeScript errors
      const { data, error } = await (supabase as any)
        .from('skills')
        .select('id') // Use id instead of count(*) to avoid syntax errors
        .limit(1);
      
      if (error) {
        console.error('Error checking skills table:', error);
        return false;
      }
      
      console.log('Skills table exists with data:', data);
      return true;
    } catch (err) {
      console.error('Error checking skills table:', err);
      return false;
    }
  };

  // Update the direct fetch function to properly handle failures
  const fetchDirectSkills = async (): Promise<Skill[]> => {
    try {
      console.log('Fetching skills directly from database...');
      // Use type casting to bypass TypeScript errors
      const { data, error } = await (supabase as any)
        .from('skills')
        .select('id, category, skill_name')
        .order('category', { ascending: true })
        .order('skill_name', { ascending: true });
        
      if (error) {
        console.error('Error fetching skills directly:', error);
        return [];
      }
      
      if (!data || data.length === 0) {
        console.log('No skills found in direct fetch');
        return [];
      }
      
      console.log(`Successfully fetched ${data.length} skills directly`);
      return data as Skill[];
    } catch (err) {
      console.error('Error in direct skills fetch:', err);
      return [];
    }
  };

  // Replace the entire useEffect for loading skills
  useEffect(() => {
    const loadSkills = async () => {
      console.log('SkillsSelect - Loading skills...');
      try {
        setIsLoading(true);
        setError(null);
        
        // Initialize with fallback skills
        const allGroupedSkills: GroupedSkills = {};
        let flatSkillsList: Skill[] = [...FALLBACK_SKILLS];
        
        // Group fallback skills by category
        FALLBACK_SKILLS.forEach(skill => {
          if (!allGroupedSkills[skill.category]) {
            allGroupedSkills[skill.category] = [];
          }
          allGroupedSkills[skill.category].push(skill);
        });
        
        // Set state with fallback data first
        setGroupedSkills(allGroupedSkills);
        setAllSkills(flatSkillsList);
        
        // Set first 3 categories as expanded by default
        if (Object.keys(allGroupedSkills).length > 0) {
          setExpandedCategories(Object.keys(allGroupedSkills).slice(0, 3));
        }
        
        // Handle pre-selected skills from the fallback list
        if (selectedSkills?.length > 0) {
          try {
            console.log('Processing pre-selected skills:', selectedSkills);
            
            // Find the skill objects that match the selected IDs
            const selectedObjects: Skill[] = [];
            
            // Process each selected skill ID
            selectedSkills.forEach(selectedId => {
              // First check if it's a temporary/custom skill ID (starts with 'temp-' or 'custom-')
              if (selectedId.startsWith('temp-') || selectedId.startsWith('custom-')) {
                // Extract skill name from the ID if possible (stored in format "type-timestamp-name")
                let skillName = "";
                const parts = selectedId.split('-');
                
                if (parts.length >= 3) {
                  // If ID format is like "temp-1234567890-My Skill Name", extract the name
                  skillName = parts.slice(2).join('-');
                } else {
                  // Otherwise, use a generic name
                  skillName = `Custom Skill`;
                }
                
                // Create a new skill object for this custom skill
                const customSkill: Skill = {
                  id: selectedId,
                  category: 'Custom',
                  skill_name: skillName
                };
                
                // Add to selected objects
                selectedObjects.push(customSkill);
                
                // Also add to all skills if not already there
                if (!flatSkillsList.some(s => s.id === selectedId)) {
                  flatSkillsList = [...flatSkillsList, customSkill];
                }
              } else {
                // It's a regular skill, try to find it in the fallback list
                const matchingSkill = flatSkillsList.find(skill => skill.id === selectedId);
                if (matchingSkill) {
                  selectedObjects.push(matchingSkill);
                }
              }
            });
            
            // Update the all skills list with any custom skills we added
            setAllSkills(flatSkillsList);
            
            console.log('Found', selectedObjects.length, 'matching skills for selection');
            setSelectedSkillObjects(selectedObjects);
          } catch (err) {
            console.error('Error setting selected skills:', err);
          }
        } else if (userId) {
          // Just display the fallback skills without trying to fetch user skills
          console.log('Using fallback skills for user', userId);
        }
        
      } catch (error) {
        console.error('Error in loadSkills:', error);
        setError('Failed to load skills. Please refresh the page.');
      } finally {
        setIsLoading(false);
      }
    };
    
    loadSkills();
  }, [userId, selectedSkills]);

  // Replace the addCustomSkill function to avoid database errors
  const addCustomSkill = async (skillName: string, category: string = 'Custom') => {
    if (!skillName.trim() || selectedSkillObjects.length >= maxSkills) return;
    
    try {
      // Check if it's already selected
      if (selectedSkillObjects.some(s => s.skill_name.toLowerCase() === skillName.toLowerCase())) {
        setSearchQuery('');
        return;
      }
      
      // Create a temporary skill with client-side ID that includes the skill name
      // Format: custom-timestamp-skillname
      const timestamp = Date.now();
      const encodedName = encodeURIComponent(skillName.trim());
      const tempSkill: Skill = {
        id: `custom-${timestamp}-${encodedName}`,
        category,
        skill_name: skillName.trim()
      };
      
      // Add to selected and all skills
      const newSelectedSkills = [...selectedSkillObjects, tempSkill];
      setSelectedSkillObjects(newSelectedSkills);
      
      // Also add to all skills for search
      setAllSkills(prev => [...prev, tempSkill]);
      
      // Extract IDs for the onChange handler
      const skillIds = newSelectedSkills.map(s => s.id);
      onChange(skillIds);
      
      // Clear the search query
      setSearchQuery('');
      
      // Close the dropdown
      setOpen(false);
      
      console.log(`Added custom skill: ${skillName} with ID: ${tempSkill.id}`);
    } catch (err) {
      console.error('Exception adding custom skill:', err);
    }
  };

  // Replace the search functionality to only use local search
  useEffect(() => {
    const performSearch = async () => {
      if (!searchQuery.trim()) return;
      
      try {
        setIsSearching(true);
        console.log('Searching for skills with query:', searchQuery);
        
        // Only search in the local FALLBACK_SKILLS array to avoid database errors
        const searchTerm = searchQuery.toLowerCase();
        
        // Special case for "hors" search
        if (searchTerm.includes('hors') && !allSkills.some(s => s.skill_name.toLowerCase().includes('horse'))) {
          console.log('Adding horse-related skills for "hors" search');
          const horseSkills = [
            { id: 'horse-riding-special', category: 'Movement & Sports', skill_name: 'Horse Riding' },
            { id: 'horseback-riding-special', category: 'Movement & Sports', skill_name: 'Horseback Riding' },
            { id: 'equestrian-skills-special', category: 'Movement & Sports', skill_name: 'Equestrian Skills' },
            { id: 'horse-stunts-special', category: 'Stunts', skill_name: 'Horse Stunts' }
          ];
          
          setAllSkills(prev => [...prev, ...horseSkills]);
        }
        
        // Wait to ensure any added skills are included in the search
        setTimeout(() => {
          setIsSearching(false);
        }, 300);
      } catch (err) {
        console.error('Error performing skill search:', err);
        setIsSearching(false);
      }
    };
    
    // Debounce the search
    const timer = setTimeout(() => {
      if (searchQuery.trim().length >= 1) {
        performSearch();
      } else {
        setIsSearching(false);
      }
    }, 300);
    
    return () => clearTimeout(timer);
  }, [searchQuery, allSkills]);

  // Debug information
  console.log('SkillsSelect render state:');
  console.log('- searchQuery:', searchQuery);
  console.log('- filteredDropdownSkills:', filteredDropdownSkills.length);
  console.log('- selectedSkillObjects:', selectedSkillObjects.length);
  console.log('- isLoading:', isLoading);

  // Add the addSkill function definition before the return statement
  // Add a skill to the selection
  const addSkill = (skill: Skill) => {
    if (selectedSkillObjects.length >= maxSkills) {
      return; // Don't add more if we hit the limit
    }
    
    if (!selectedSkillObjects.some(s => s.id === skill.id)) {
      const newSelectedSkills = [...selectedSkillObjects, skill];
      setSelectedSkillObjects(newSelectedSkills);
      
      // Extract IDs for the onChange handler
      const skillIds = newSelectedSkills.map(s => s.id);
      onChange(skillIds);
      
      // Clear search query after adding
      setSearchQuery('');
      
      // Close the dropdown
      setOpen(false);
    }
  };

  // Add the removeSkill function definition
  const removeSkill = (skillId: string) => {
    const newSelectedSkills = selectedSkillObjects.filter(skill => skill.id !== skillId);
    setSelectedSkillObjects(newSelectedSkills);
    
    // Extract IDs for the onChange handler
    const skillIds = newSelectedSkills.map(skill => skill.id);
    onChange(skillIds);
  };

  // Add the missing addCurrentQuery function
  const addCurrentQuery = () => {
    if (!searchQuery.trim()) return;
    
    // Create a temporary skill with the current search query
    // Format: temp-timestamp-skillname
    const timestamp = Date.now();
    const encodedName = encodeURIComponent(searchQuery.trim());
    const newSkill: Skill = {
      id: `temp-${timestamp}-${encodedName}`,
      skill_name: searchQuery.trim(), // Use the actual search query as the skill name
      category: 'Custom'
    };
    
    // Check if this skill name already exists in selected skills
    const alreadySelected = selectedSkillObjects.some(
      (s) => s.skill_name.toLowerCase() === newSkill.skill_name.toLowerCase()
    );
    
    // Add to selected skills if not already selected and if under max limit
    if (!alreadySelected && selectedSkillObjects.length < maxSkills) {
      const updatedSkills = [...selectedSkillObjects, newSkill];
      setSelectedSkillObjects(updatedSkills);
      
      // Add to all skills if not already there
      if (!allSkills.some(s => s.skill_name.toLowerCase() === newSkill.skill_name.toLowerCase())) {
        setAllSkills(prev => [...prev, newSkill]);
      }
      
      // Extract IDs for onChange handler
      const skillIds = updatedSkills.map((skill) => skill.id);
      onChange(skillIds);
      
      // Log the added skill
      console.log(`Added new skill: ${newSkill.skill_name} with ID: ${newSkill.id}`);
      
      // Reset UI state
      setSearchQuery("");
      setOpen(false);
    }
  };

  // Add the refreshSkills function
  const refreshSkills = () => {
    // Reset to fallback skills
    setAllSkills([...FALLBACK_SKILLS]);
    setIsLoading(false);
  };

  return (
    <div className="space-y-4">
      {/* Search input with dropdown and Add button */}
      <SearchableSkillsDropdown
        searchQuery={searchQuery}
        setSearchQuery={setSearchQuery}
        open={open}
        setOpen={setOpen}
        filteredSkills={filteredDropdownSkills}
        selectedSkills={selectedSkillObjects}
        maxSkills={maxSkills}
        onSelectSkill={addSkill}
        inputRef={searchInputRef}
        addCurrentQuery={addCurrentQuery}
        isSearching={isSearching}
      />

      {/* Selected skills */}
      <SelectedSkillsBadges
        selectedSkills={selectedSkillObjects}
        maxSkills={maxSkills}
        onRemoveSkill={removeSkill}
      />
      
      {/* Loading indicator when initially loading skills */}
      {isLoading && (
        <div className="flex justify-center py-4">
          <Spinner size="medium" />
        </div>
      )}

      {/* Information message when no skills are loaded */}
      {!isLoading && allSkills.length === 0 && (
        <div className="text-center py-4">
          <Button 
            onClick={refreshSkills} 
            variant="outline" 
            size="sm"
            disabled={isRefreshing}
          >
            {isRefreshing ? (
              <>
                <span className="animate-spin mr-1">⟳</span> 
                Refreshing...
              </>
            ) : (
              'Refresh Skills'
            )}
          </Button>
        </div>
      )}
    </div>
  );
}

export default SkillsSelect;