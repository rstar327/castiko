import React, { useState, useRef, useEffect } from 'react';
import { Badge } from '@/components/ui/badge';
import { X, Search, Check, ChevronDown } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { skillsList, allSkills } from '@/data/skillsData';
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { ScrollArea } from '@/components/ui/scroll-area';
import { cn } from "@/lib/utils";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';

interface SkillsSelectProps {
  selectedSkills: string[];
  onChange: (skills: string[]) => void;
  maxSkills?: number;
}

export function CategorizedSkillsSelect({
  selectedSkills,
  onChange,
  maxSkills = 15
}: SkillsSelectProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [open, setOpen] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  
  // Filter skills based on search query
  const filteredSkills = searchQuery.trim() === '' 
    ? allSkills 
    : allSkills.filter(skill => 
        skill.label.toLowerCase().includes(searchQuery.toLowerCase()) ||
        skill.category.toLowerCase().includes(searchQuery.toLowerCase())
      );

  // Group filtered skills by category for display
  const groupedSkills = React.useMemo(() => {
    const grouped: Record<string, typeof allSkills> = {};
    
    filteredSkills.forEach(skill => {
      if (!grouped[skill.category]) {
        grouped[skill.category] = [];
      }
      grouped[skill.category].push(skill);
    });
    
    return grouped;
  }, [filteredSkills]);

  // Handle skill selection
  const handleSelectSkill = (skillLabel: string) => {
    if (selectedSkills.includes(skillLabel)) {
      // Remove skill if already selected
      onChange(selectedSkills.filter(s => s !== skillLabel));
    } else if (selectedSkills.length < maxSkills) {
      // Add skill if under the maximum limit
      onChange([...selectedSkills, skillLabel]);
    }
    
    // Keep the dropdown open for multiple selections
    // But clear the search query to show all categories again
    setSearchQuery('');
  };
  
  // Remove a skill from the selection
  const handleRemoveSkill = (skillLabel: string) => {
    onChange(selectedSkills.filter(s => s !== skillLabel));
  };
  
  // Add a custom skill that might not be in the list
  const addCustomSkill = () => {
    if (!searchQuery.trim()) return;
    if (selectedSkills.includes(searchQuery.trim())) return;
    if (selectedSkills.length >= maxSkills) return;
    
    onChange([...selectedSkills, searchQuery.trim()]);
    setSearchQuery('');
  };

  return (
    <div className="space-y-4">
      {/* Selected Skills Display */}
      <div className="mb-2">
        <div className="text-sm font-medium mb-2">
          Selected Skills ({selectedSkills.length}/{maxSkills})
        </div>
        <div className="flex flex-wrap gap-2">
          {selectedSkills.map((skill, index) => (
            <Badge 
              key={index}
              variant="secondary"
              className="bg-[#780177]/10 text-[#780177] hover:bg-[#780177]/20 px-2 py-1 flex items-center gap-1"
            >
              {skill}
              <X 
                className="h-3 w-3 cursor-pointer" 
                onClick={() => handleRemoveSkill(skill)}
              />
            </Badge>
          ))}
        </div>
      </div>
      
      {/* Search Input and Dropdown */}
      <div className="relative w-full">
        <Popover open={open} onOpenChange={setOpen}>
          <PopoverTrigger asChild>
            <div className="relative">
              <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-gray-500" />
              <Input
                type="text"
                placeholder="Search skills or select from categories..."
                className="pl-9 pr-4 py-2"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                onFocus={() => setOpen(true)}
                ref={inputRef}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && searchQuery.trim()) {
                    e.preventDefault();
                    addCustomSkill();
                  }
                }}
              />
              <Button
                type="button"
                size="sm"
                variant="ghost"
                className="absolute right-0 top-0 h-full px-3"
                onClick={() => setOpen(!open)}
              >
                <ChevronDown className="h-4 w-4" />
              </Button>
            </div>
          </PopoverTrigger>
          
          <PopoverContent 
            className="p-0 w-[min(calc(100vw-2rem),28rem)] max-h-[60vh] overflow-hidden" 
            align="start"
            sideOffset={8}
            onOpenAutoFocus={(e) => e.preventDefault()}
          >
            <div className="border-b px-3 py-2">
              <Input 
                placeholder="Search skills..." 
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="border-none focus-visible:ring-0 focus-visible:ring-offset-0 px-0"
              />
            </div>
            
            <ScrollArea className="h-[300px]">
              {searchQuery.trim() ? (
                // Show flat list when searching
                <div className="py-2">
                  {Object.entries(groupedSkills).map(([category, skills]) => (
                    <div key={category} className="mb-2">
                      <div className="px-3 py-1.5 text-sm font-medium text-muted-foreground">{category}</div>
                      <div className="space-y-1">
                        {skills.map((skill) => (
                          <div 
                            key={skill.label}
                            onClick={() => handleSelectSkill(skill.label)}
                            className={cn(
                              "flex items-center justify-between px-3 py-1.5 text-sm cursor-pointer hover:bg-accent",
                              selectedSkills.includes(skill.label) && "bg-[#780177]/10 text-[#780177]",
                              selectedSkills.length >= maxSkills && !selectedSkills.includes(skill.label) && "opacity-50 cursor-not-allowed"
                            )}
                          >
                            <span>{skill.label}</span>
                            {selectedSkills.includes(skill.label) && (
                              <Check className="h-4 w-4" />
                            )}
                          </div>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                // Show accordion when not searching
                <Accordion type="multiple" defaultValue={[skillsList[0].category]} className="w-full">
                  {skillsList.map((group) => (
                    <AccordionItem key={group.category} value={group.category}>
                      <AccordionTrigger className="px-3 py-1.5 text-sm font-medium">
                        {group.category}
                      </AccordionTrigger>
                      <AccordionContent>
                        <div className="space-y-1 px-1">
                          {group.skills.map((skill) => (
                            <div
                              key={skill}
                              onClick={() => handleSelectSkill(skill)}
                              className={cn(
                                "flex items-center justify-between px-3 py-1.5 text-sm cursor-pointer hover:bg-accent rounded-sm",
                                selectedSkills.includes(skill) && "bg-[#780177]/10 text-[#780177]",
                                selectedSkills.length >= maxSkills && !selectedSkills.includes(skill) && "opacity-50 cursor-not-allowed"
                              )}
                            >
                              <span>{skill}</span>
                              {selectedSkills.includes(skill) && (
                                <Check className="h-4 w-4" />
                              )}
                            </div>
                          ))}
                        </div>
                      </AccordionContent>
                    </AccordionItem>
                  ))}
                </Accordion>
              )}
              
              {/* No items found with search */}
              {searchQuery.trim() && Object.keys(groupedSkills).length === 0 && (
                <div className="py-6 text-center text-sm">
                  <p>No skills found matching "{searchQuery}"</p>
                  <div className="mt-2">
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={addCustomSkill}
                      disabled={selectedSkills.length >= maxSkills}
                      type="button"
                    >
                      Add "{searchQuery}" as new skill
                    </Button>
                  </div>
                </div>
              )}
            </ScrollArea>
          </PopoverContent>
        </Popover>
      </div>
      
      {/* Add Button - For mobile or when Enter key might not work */}
      <Button 
        type="button" 
        size="sm" 
        onClick={addCustomSkill}
        disabled={!searchQuery.trim() || selectedSkills.length >= maxSkills}
        className="mt-2"
      >
        Add Custom Skill
      </Button>
    </div>
  );
}

export default CategorizedSkillsSelect; 