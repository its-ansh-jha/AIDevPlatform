import { useState } from "react";
import { useLocation } from "wouter";
import { useMutation, useQuery } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Bell, Moon, Sun, Code, Paperclip, Mic, Type, Globe, BarChart3, Gamepad2, Code2 } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import type { Project } from "@shared/schema";

export default function Home() {
  const [, setLocation] = useLocation();
  const [projectDescription, setProjectDescription] = useState("");
  const { toast } = useToast();

  const { data: user } = useQuery({
    queryKey: ["/api/users/me"],
  });

  const { data: recentProjects = [] } = useQuery({
    queryKey: ["/api/projects"],
    select: (projects: Project[]) => projects.slice(0, 3)
  });

  const createProjectMutation = useMutation({
    mutationFn: async (description: string) => {
      // Extract project name from description or use default
      const name = description.length > 50 
        ? description.slice(0, 47) + "..." 
        : description || "New Project";
      
      const response = await apiRequest("POST", "/api/projects", {
        name,
        description,
        visibility: "private"
      });
      return response.json();
    },
    onSuccess: (project: Project) => {
      queryClient.invalidateQueries({ queryKey: ["/api/projects"] });
      toast({
        title: "Project created!",
        description: "Your new project is ready. Opening workspace...",
      });
      // Navigate to workspace
      setLocation(`/workspace/${project.id}`);
    },
    onError: (error) => {
      toast({
        title: "Failed to create project",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const handleStartChat = () => {
    if (!projectDescription.trim()) {
      toast({
        title: "Please describe your project",
        description: "Tell us what you want to build before starting.",
        variant: "destructive",
      });
      return;
    }
    createProjectMutation.mutate(projectDescription);
  };

  const suggestions = [
    { icon: Globe, label: "Web app", description: "Interactive web application" },
    { icon: BarChart3, label: "Data app", description: "Data visualization dashboard" },
    { icon: Gamepad2, label: "Game", description: "Browser-based game" },
    { icon: Code2, label: "Web app (Python)", description: "Will be converted to HTML/CSS/JS" },
  ];

  const handleSuggestionClick = (suggestion: string) => {
    setProjectDescription(`Create a ${suggestion.toLowerCase()}`);
  };

  const toggleTheme = () => {
    if ((window as any).toggleTheme) {
      (window as any).toggleTheme();
    }
  };

  return (
    <div className="content-area flex flex-col">
      {/* Header */}
      <header className="bg-card border-b border-border px-4 py-3 flex items-center justify-between">
        <div className="flex items-center space-x-3">
          <div className="w-8 h-8 bg-primary rounded-lg flex items-center justify-center">
            <Code className="text-primary-foreground w-4 h-4" />
          </div>
          <span className="font-semibold text-lg">DevAI</span>
        </div>
        <div className="flex items-center space-x-2">
          <Button variant="ghost" size="icon" data-testid="notifications-btn">
            <Bell className="w-4 h-4 text-muted-foreground" />
          </Button>
          <Button variant="ghost" size="icon" onClick={toggleTheme} data-testid="theme-toggle">
            <Moon className="w-4 h-4 text-muted-foreground dark:hidden" />
            <Sun className="w-4 h-4 text-muted-foreground hidden dark:block" />
          </Button>
          <div className="w-8 h-8 bg-secondary rounded-full flex items-center justify-center" data-testid="user-avatar">
            <span className="text-sm font-medium">
              {user?.firstName?.[0] || user?.username?.[0] || 'U'}
            </span>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <div className="flex-1 flex flex-col px-4 py-6 space-y-6 overflow-y-auto">
        {/* Greeting */}
        <div className="space-y-2">
          <h1 className="text-2xl font-bold" data-testid="greeting">
            Hi <span>{user?.firstName || user?.username || 'there'}</span>, what do you want to make?
          </h1>
          <p className="text-muted-foreground">
            Describe your idea and I'll help you build it with HTML, CSS, and JavaScript.
          </p>
        </div>

        {/* Main Input Area */}
        <div className="space-y-4">
          <div className="relative">
            <Textarea
              placeholder="Describe a website or app you want to make..."
              value={projectDescription}
              onChange={(e) => setProjectDescription(e.target.value)}
              className="min-h-32 resize-none pr-32"
              data-testid="project-description"
            />
            <div className="absolute bottom-3 right-3 flex items-center space-x-2">
              <Button variant="ghost" size="icon" title="Attach file" data-testid="attach-file">
                <Paperclip className="w-4 h-4" />
              </Button>
              <Button variant="ghost" size="icon" title="Voice input" data-testid="voice-input">
                <Mic className="w-4 h-4" />
              </Button>
              <Button variant="ghost" size="icon" title="Format" data-testid="format-text">
                <Type className="w-4 h-4" />
              </Button>
            </div>
          </div>

          {/* Quick Suggestions */}
          <div className="space-y-2">
            <p className="text-sm text-muted-foreground">Quick suggestions:</p>
            <div className="flex flex-wrap gap-2">
              {suggestions.map((suggestion) => {
                const Icon = suggestion.icon;
                return (
                  <Button
                    key={suggestion.label}
                    variant="secondary"
                    size="sm"
                    onClick={() => handleSuggestionClick(suggestion.label)}
                    className="text-sm"
                    data-testid={`suggestion-${suggestion.label.toLowerCase().replace(' ', '-')}`}
                  >
                    <Icon className="w-4 h-4 mr-2" />
                    {suggestion.label}
                  </Button>
                );
              })}
            </div>
          </div>

          {/* Start Chat Button */}
          <Button
            onClick={handleStartChat}
            disabled={createProjectMutation.isPending}
            className="w-full py-4 text-lg"
            data-testid="start-chat"
          >
            {createProjectMutation.isPending ? "Creating Project..." : "Start Chat"}
          </Button>
        </div>

        {/* Recent Projects Preview */}
        {recentProjects.length > 0 && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-semibold">Recent Projects</h2>
              <Button 
                variant="link" 
                onClick={() => setLocation('/projects')}
                data-testid="view-all-projects"
              >
                View all
              </Button>
            </div>
            <div className="grid gap-3">
              {recentProjects.map((project) => (
                <Card 
                  key={project.id} 
                  className="hover:bg-accent/50 transition-colors cursor-pointer"
                  onClick={() => setLocation(`/workspace/${project.id}`)}
                  data-testid={`project-card-${project.id}`}
                >
                  <CardContent className="p-4">
                    <div className="flex items-start justify-between">
                      <div className="flex items-start space-x-3">
                        <div className="w-10 h-10 bg-gradient-to-br from-blue-400 to-purple-500 rounded-lg flex items-center justify-center">
                          <Globe className="w-5 h-5 text-white" />
                        </div>
                        <div>
                          <h3 className="font-medium" data-testid={`project-name-${project.id}`}>
                            {project.name}
                          </h3>
                          <p className="text-sm text-muted-foreground" data-testid={`project-description-${project.id}`}>
                            {project.description || "No description"}
                          </p>
                          <p className="text-xs text-muted-foreground mt-1">
                            {new Date(project.updatedAt).toLocaleDateString()}
                          </p>
                        </div>
                      </div>
                      <Badge variant={project.visibility === 'public' ? 'default' : 'secondary'}>
                        {project.visibility}
                      </Badge>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
