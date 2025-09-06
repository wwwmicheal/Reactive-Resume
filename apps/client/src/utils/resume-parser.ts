import { createId } from "@paralleldrive/cuid2";
import type { ResumeData, Experience, Education } from "@reactive-resume/schema";
import { defaultResumeData } from "@reactive-resume/schema";

interface ParsedResume {
  basics: {
    name: string;
    email: string;
    phone: string;
    location?: string;
    headline?: string;
  };
  experience: Experience[];
  education: Education[];
  summary?: string;
}

export function parseResumeText(text: string): ParsedResume {
  const lines = text.split('\n').map(line => line.trim()).filter(line => line.length > 0);
  
  const result: ParsedResume = {
    basics: {
      name: '',
      email: '',
      phone: '',
      location: '',
      headline: ''
    },
    experience: [],
    education: [],
    summary: ''
  };

  let currentSection = 'header';
  let currentExperience: Partial<Experience> | null = null;
  let currentEducation: Partial<Education> | null = null;
  let summaryLines: string[] = [];

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const nextLine = i + 1 < lines.length ? lines[i + 1] : '';

    // Parse header information (name, contact details)
    if (currentSection === 'header') {
      // First line is usually the name
      if (!result.basics.name && line && !line.includes('@') && !line.includes('(')) {
        result.basics.name = line;
        continue;
      }

      // Extract email
      const emailMatch = line.match(/([a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,})/);
      if (emailMatch) {
        result.basics.email = emailMatch[1];
      }

      // Extract phone number
      const phoneMatch = line.match(/(\(?\d{3}\)?[-.\s]?\d{3}[-.\s]?\d{4})/);
      if (phoneMatch) {
        result.basics.phone = phoneMatch[1];
      }

      // Extract LinkedIn or other profiles
      if (line.toLowerCase().includes('linkedin')) {
        // Could add profile parsing here
      }

      // Check if we're moving to experience section
      if (line.toLowerCase().includes('software engineer') || 
          line.toLowerCase().includes('developer') ||
          line.toLowerCase().includes('engineer') ||
          line.toLowerCase().includes('technician') ||
          line.toLowerCase().includes('analyst')) {
        result.basics.headline = line;
        currentSection = 'experience';
        
        // This line is also the first job title
        currentExperience = {
          id: createId(),
          visible: true,
          company: '',
          location: '',
          position: line,
          date: '',
          summary: '',
          url: { label: '', href: '' }
        };
        continue;
      }
    }

    // Parse experience section
    if (currentSection === 'experience') {
      // Check for education section
      if (line.toUpperCase() === 'EDUCATION') {
        if (currentExperience) {
          result.experience.push(finalizeExperience(currentExperience));
          currentExperience = null;
        }
        currentSection = 'education';
        continue;
      }

      // New job entry (company name and location)
      if (line.includes(',') && (line.includes('CA') || line.includes('NY') || line.includes('TX') || 
          line.includes('San Francisco') || line.includes('New York') || line.includes('Solutions') ||
          line.includes('Co-op') || line.includes('Inc') || line.includes('LLC'))) {
        
        if (currentExperience && currentExperience.company) {
          result.experience.push(finalizeExperience(currentExperience));
        }

        const parts = line.split(',');
        if (currentExperience && !currentExperience.company) {
          // Update existing experience with company info
          currentExperience.company = parts[0].trim();
          currentExperience.location = parts.slice(1).join(',').trim();
        } else {
          // Create new experience entry
          currentExperience = {
            id: createId(),
            visible: true,
            company: parts[0].trim(),
            location: parts.slice(1).join(',').trim(),
            position: '',
            date: '',
            summary: '',
            url: { label: '', href: '' }
          };
        }
        continue;
      }

      // Date range
      const dateMatch = line.match(/([A-Za-z]+ \d{4})\s*[–-]\s*([A-Za-z]+ \d{4}|Present)/);
      if (dateMatch && currentExperience) {
        currentExperience.date = line;
        continue;
      }

      // Job responsibilities (bullet points)
      if (line.startsWith('•') && currentExperience) {
        const responsibility = line.substring(1).trim();
        currentExperience.summary = currentExperience.summary 
          ? currentExperience.summary + '\n' + responsibility
          : responsibility;
        continue;
      }

      // Job title (if not already set and not a bullet point and not a date)
      if (currentExperience && !currentExperience.position && !line.startsWith('•') && 
          !line.match(/([A-Za-z]+ \d{4})\s*[–-]\s*([A-Za-z]+ \d{4}|Present)/)) {
        currentExperience.position = line;
        continue;
      }
      
      // Handle job titles that appear after company but before dates
      if (currentExperience && currentExperience.company && !currentExperience.date && 
          !line.startsWith('•') && !line.includes(',') && 
          !line.match(/([A-Za-z]+ \d{4})\s*[–-]\s*([A-Za-z]+ \d{4}|Present)/) &&
          (line.toLowerCase().includes('engineer') || line.toLowerCase().includes('technician') ||
           line.toLowerCase().includes('developer') || line.toLowerCase().includes('analyst') ||
           line.toLowerCase().includes('manager') || line.toLowerCase().includes('specialist'))) {
        if (!currentExperience.position) {
          currentExperience.position = line;
        } else {
          // This might be a new job title, create new experience
          result.experience.push(finalizeExperience(currentExperience));
          currentExperience = {
            id: createId(),
            visible: true,
            company: '',
            location: '',
            position: line,
            date: '',
            summary: '',
            url: { label: '', href: '' }
          };
        }
        continue;
      }
    }

    // Parse education section
    if (currentSection === 'education') {
      // Degree and field
      if (line.toLowerCase().includes('bachelor') || line.toLowerCase().includes('master') || 
          line.toLowerCase().includes('degree') || line.toLowerCase().includes('science')) {
        
        if (currentEducation) {
          result.education.push(finalizeEducation(currentEducation));
        }

        currentEducation = {
          id: createId(),
          visible: true,
          institution: '',
          studyType: '',
          area: '',
          date: '',
          summary: '',
          score: '',
          url: { label: '', href: '' }
        };

        // Parse degree type and field
        if (line.toLowerCase().includes('bachelor')) {
          currentEducation.studyType = 'Bachelor\'s Degree';
          const areaMatch = line.match(/in (.+)/i);
          if (areaMatch) {
            currentEducation.area = areaMatch[1];
          }
        }
        continue;
      }

      // University name and graduation date
      if (currentEducation && line.includes('|')) {
        const parts = line.split('|');
        currentEducation.institution = parts[0].trim();
        if (parts[1]) {
          currentEducation.date = parts[1].trim();
        }
        continue;
      }

      // University name without date separator
      if (currentEducation && !currentEducation.institution && 
          (line.toLowerCase().includes('university') || line.toLowerCase().includes('college'))) {
        currentEducation.institution = line;
        continue;
      }
    }
  }

  // Finalize any remaining entries
  if (currentExperience) {
    result.experience.push(finalizeExperience(currentExperience));
  }
  if (currentEducation) {
    result.education.push(finalizeEducation(currentEducation));
  }

  return result;
}

function finalizeExperience(exp: Partial<Experience>): Experience {
  return {
    id: exp.id || createId(),
    visible: true,
    company: exp.company || '',
    position: exp.position || '',
    location: exp.location || '',
    date: exp.date || '',
    summary: exp.summary || '',
    url: exp.url || { label: '', href: '' }
  };
}

function finalizeEducation(edu: Partial<Education>): Education {
  return {
    id: edu.id || createId(),
    visible: true,
    institution: edu.institution || '',
    studyType: edu.studyType || '',
    area: edu.area || '',
    score: edu.score || '',
    date: edu.date || '',
    summary: edu.summary || '',
    url: edu.url || { label: '', href: '' }
  };
}

export function applyParsedDataToResume(parsedData: ParsedResume, currentResumeData: ResumeData): ResumeData {
  const updatedData = { ...currentResumeData };

  // Update basics
  updatedData.basics.name = parsedData.basics.name;
  updatedData.basics.email = parsedData.basics.email;
  updatedData.basics.phone = parsedData.basics.phone;
  updatedData.basics.location = parsedData.basics.location || '';
  updatedData.basics.headline = parsedData.basics.headline || '';

  // Update experience
  updatedData.sections.experience.items = parsedData.experience;

  // Update education
  updatedData.sections.education.items = parsedData.education;

  // Update summary if available
  if (parsedData.summary) {
    updatedData.sections.summary.content = parsedData.summary;
  }

  return updatedData;
}