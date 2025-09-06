import { t } from "@lingui/macro";
import { FileText, Sparkle, Check } from "@phosphor-icons/react";
import { Button, Card, CardContent, CardDescription, CardHeader, CardTitle, AspectRatio } from "@reactive-resume/ui";
import { cn, templatesList } from "@reactive-resume/utils";
import { useState } from "react";

import { useResumeStore } from "@/client/stores/resume";
import { parseResumeText, applyParsedDataToResume } from "@/client/utils/resume-parser";

export const ResumeParser = () => {
  const [resumeText, setResumeText] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [showParser, setShowParser] = useState(false);
  const [showTemplateSelection, setShowTemplateSelection] = useState(false);
  const [selectedTemplate, setSelectedTemplate] = useState<string>("");

  const resume = useResumeStore((state) => state.resume);
  const setValue = useResumeStore((state) => state.setValue);
  const currentTemplate = useResumeStore((state) => state.resume.data.metadata.template);

  const handleParseResume = async () => {
    if (!resumeText.trim()) return;

    setIsLoading(true);
    try {
      // Parse the resume text
      const parsedData = parseResumeText(resumeText);
      
      // Apply parsed data to current resume
      const updatedResumeData = applyParsedDataToResume(parsedData, resume.data);
      
      // Update the resume store with parsed data
      setValue("basics.name", parsedData.basics.name);
      setValue("basics.email", parsedData.basics.email);
      setValue("basics.phone", parsedData.basics.phone);
      setValue("basics.location", parsedData.basics.location);
      setValue("basics.headline", parsedData.basics.headline);
      
      // Update experience section
      setValue("sections.experience.items", parsedData.experience);
      
      // Update education section
      setValue("sections.education.items", parsedData.education);
      
      // Update summary if available
      if (parsedData.summary) {
        setValue("sections.summary.content", parsedData.summary);
      }

      // Clear the textarea and show template selection
      setResumeText("");
      setShowParser(false);
      setShowTemplateSelection(true);
    } catch (error) {
      console.error("Error parsing resume:", error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleTemplateSelect = (template: string) => {
    setValue("metadata.template", template);
    setSelectedTemplate(template);
    setShowTemplateSelection(false);
  };

  const handleSkipTemplateSelection = () => {
    setShowTemplateSelection(false);
  };

  // Template selection view
  if (showTemplateSelection) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Sparkle className="h-5 w-5" />
            {t`Choose a Template`}
          </CardTitle>
          <CardDescription>
            {t`Select a template for your newly imported resume, or skip to use the current template.`}
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            {templatesList.slice(0, 6).map((template) => (
              <AspectRatio key={template} ratio={1 / 1.4142}>
                <div
                  className={cn(
                    "relative cursor-pointer rounded-sm ring-primary transition-all hover:ring-2 group",
                    currentTemplate === template && "ring-2",
                  )}
                  onClick={() => handleTemplateSelect(template)}
                >
                  <img 
                    src={`/templates/jpg/${template}.jpg`} 
                    alt={template} 
                    className="rounded-sm w-full h-full object-cover" 
                  />
                  <div className="absolute inset-0 bg-black/0 group-hover:bg-black/10 transition-colors rounded-sm" />
                  <div className="absolute inset-x-0 bottom-0 h-16 w-full bg-gradient-to-b from-transparent to-background/90">
                    <p className="absolute inset-x-0 bottom-1 text-center text-xs font-medium capitalize text-primary">
                      {template}
                    </p>
                  </div>
                  {currentTemplate === template && (
                    <div className="absolute top-2 right-2 bg-primary text-primary-foreground rounded-full p-1">
                      <Check className="h-3 w-3" />
                    </div>
                  )}
                </div>
              </AspectRatio>
            ))}
          </div>
          <div className="flex gap-2">
            <Button variant="outline" onClick={handleSkipTemplateSelection} className="flex-1">
              {t`Skip Template Selection`}
            </Button>
          </div>
          <p className="text-xs text-muted-foreground text-center">
            {t`You can always change the template later from the right sidebar.`}
          </p>
        </CardContent>
      </Card>
    );
  }

  if (!showParser) {
    return (
      <Card className="border-dashed border-2 border-primary/20 bg-primary/5">
        <CardContent className="p-6">
          <div className="flex flex-col items-center text-center space-y-4">
            <div className="p-3 rounded-full bg-primary/10">
              <Sparkle className="h-6 w-6 text-primary" />
            </div>
            <div>
              <h3 className="font-semibold text-lg">{t`Quick Resume Import`}</h3>
              <p className="text-sm text-muted-foreground mt-1">
                {t`Paste your resume text and let AI parse it into structured data`}
              </p>
            </div>
            <Button 
              onClick={() => setShowParser(true)}
              variant="outline"
              className="w-full"
            >
              <FileText className="mr-2 h-4 w-4" />
              {t`Import Resume Text`}
            </Button>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <FileText className="h-5 w-5" />
          {t`Import Resume Text`}
        </CardTitle>
        <CardDescription>
          {t`Paste your resume text below and we'll automatically parse it into structured data.`}
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <textarea
          value={resumeText}
          onChange={(e) => setResumeText(e.target.value)}
          placeholder={t`Paste your resume text here...

Example:
John Chen
(555) 123-4567 | john.chen@email.com

Software Engineer
CloudWave Solutions, San Francisco, CA
June 2023 – Present

• Built RESTful APIs in Python using Flask
• Collaborated with front-end team
• Wrote unit tests in PyTest

EDUCATION
Bachelor of Science in Computer Science
University of California, Berkeley | May 2023`}
          className="min-h-[200px] font-mono text-sm w-full p-3 border border-border rounded-md bg-background text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 resize-none"
        />
        <div className="flex gap-2">
          <Button 
            onClick={handleParseResume}
            disabled={!resumeText.trim() || isLoading}
            className="flex-1"
          >
            <Sparkle className="mr-2 h-4 w-4" />
            {isLoading ? t`Parsing...` : t`Parse Resume`}
          </Button>
          <Button 
            variant="outline" 
            onClick={() => {
              setShowParser(false);
              setResumeText("");
            }}
          >
            {t`Cancel`}
          </Button>
        </div>
        <p className="text-xs text-muted-foreground">
          {t`This will automatically populate your resume sections with the parsed information.`}
        </p>
      </CardContent>
    </Card>
  );
};