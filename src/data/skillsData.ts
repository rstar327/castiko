export const skillsList = [
  { category: "Acting & Performance", skills: [
    "Acting (Film)",
    "Acting (TV / Web Series)",
    "Theatre Acting",
    "Improvisation",
    "Comedy Acting",
    "Voice Acting",
    "Dubbing Artist",
    "Character Voices",
    "Mimicry",
    "Hosting / Anchoring",
    "Emoting Without Dialogue",
    "Script Reading",
    "Cold Reading",
    "Method Acting",
    "Monologue Performance"
  ]},
  { category: "Dance", skills: [
    "Dance (General)",
    "Bollywood Dance",
    "Classical Dance",
    "Bharatanatyam",
    "Kathak",
    "Odissi"
  ]},
  { category: "Fitness & Movement", skills: [
    "Yoga",
    "Pilates",
    "Gymnastics",
    "Acrobatics",
    "Parkour",
    "Horse Riding",
    "Bike Riding",
    "Car Driving",
    "Swimming",
    "Skating",
    "Rollerblading",
    "Cycling",
    "Climbing",
    "Running",
    "Dance-based Fitness"
  ]},
  { category: "Music & Vocals", skills: [
    "Singing (General)",
    "Playback Singing",
    "Indian Classical Singing",
    "Western Singing",
    "Rap",
    "Beatboxing",
    "Humming",
    "Guitar",
    "Tabla",
    "Piano / Keyboard",
    "Drums",
    "Flute",
    "Violin",
    "Harmonium",
    "Ukulele"
  ]},
  { category: "Modeling & Commercial", skills: [
    "Modeling (General)",
    "Ramp Walk",
    "Fashion Posing",
    "Print Modeling",
    "TVC Performance",
    "Product Demo Acting",
    "Lifestyle Shoot Experience",
    "Hair Modeling",
    "Hand Modeling",
    "Foot Modeling",
    "Expression Modeling"
  ]}
];

// Flatten the skills for searchable dropdown
export const allSkills = skillsList.flatMap(group => 
  group.skills.map(skill => ({
    label: skill,
    category: group.category
  }))
);

// Get all unique skill labels for simple dropdown
export const allSkillLabels = allSkills.map(skill => skill.label); 