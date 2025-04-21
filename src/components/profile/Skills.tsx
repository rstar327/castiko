import React from 'react';
import { Badge } from '@/components/ui/badge';
import { Award } from 'lucide-react';
import { extractSkillName } from '@/services/skills.service';

interface SkillsProps {
  skills: string[];
}

export function Skills({ skills }: SkillsProps) {
  if (!skills || skills.length === 0) return null;
  
  return (
    <div>
      <h3 className="text-base font-medium flex items-center gap-2 mb-3">
        <Award className="h-4 w-4" />
        Skills
      </h3>
      <div className="flex flex-wrap gap-2">
        {skills.map((skill, index) => (
          <Badge key={index} variant="secondary" className="px-3 py-1 text-sm">
            {extractSkillName(skill)}
          </Badge>
        ))}
      </div>
    </div>
  );
}

export default Skills; 