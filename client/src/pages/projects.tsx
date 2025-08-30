import { useQuery, useMutation } from "@tanstack/react-query";
import { useLocation } from "wouter";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Globe, ShoppingCart, Gamepad2, Plus, MoreVertical, Edit, Trash, Play, Calendar } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { useState } from "react";
import type { Project } from "@shared/schema";

export default function Projects() {
  const [, setLocation] = useLocation();
  const [deleteProject, setDeleteProject] = useState<Project | null>(null);
  const { toast } = useToast();

  const { data: projects = [], isLoading } = useQuery({
    queryKey: ["/api/projects"],
  });

  const deleteProjectMutation = useMutation({
    mutationFn: async (projectId: string) => {
      await apiRequest("DELETE", `/api/projects/${projectId}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/projects"] });
      toast({
        title: "Project deleted",
        description: "The project has been permanently deleted.",
      });
      setDeleteProject(null);
    },
    onError: (error) => {
      toast({
        title: "Failed to delete project",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const getProjectIcon = (project: Project) => {
    const name = project.name.toLowerCase();
    if (name.includes('shop') || name.includes('ecommerce') || name.includes('store')) {
      return ShoppingCart;
    }
    if (name.includes('game')) {
      return Gamepad2;
    }
    return Globe;
  };

  const getProjectGradient = (project: Project) => {
    const name = project.name.toLowerCase();
    if (name.includes('shop') || name.includes('ecommerce') || name.includes('store')) {
      return "from-blue-400 to-purple-500";
    }
    if (name.includes('game')) {
      return "from-green-400 to-blue-500";
    }
    return "from-orange-400 to-pink-500";
  };

  // Group projects by time period
  const now = new Date();
  const thisMonth = now.getMonth();
  const thisYear = now.getFullYear();

  const thisMonthProjects = projects.filter((project: Project) => {
    const projectDate = new Date(project.createdAt);
    return projectDate.getMonth() === thisMonth && projectDate.getFullYear() === thisYear;
  });

  const thisYearProjects = projects.filter((project: Project) => {
    const projectDate = new Date(project.createdAt);
    return projectDate.getFullYear() === thisYear && 
           !thisMonthProjects.some((monthProject: Project) => monthProject.id === project.id);
  });

  const olderProjects = projects.filter((project: Project) => {
    const projectDate = new Date(project.createdAt);
    return projectDate.getFullYear() < thisYear;
  });

  const ProjectCard = ({ project }: { project: Project }) => {
    const Icon = getProjectIcon(project);
    const gradient = getProjectGradient(project);

    return (
      <Card className="hover:bg-accent/50 transition-colors" data-testid={`project-card-${project.id}`}>
        <CardContent className="p-4">
          <div className="flex items-start justify-between">
            <div 
              className="flex items-start space-x-3 flex-1 cursor-pointer"
              onClick={() => setLocation(`/workspace/${project.id}`)}
            >
              <div className={`w-12 h-12 bg-gradient-to-br ${gradient} rounded-lg flex items-center justify-center`}>
                <Icon className="w-6 h-6 text-white" />
              </div>
              <div className="flex-1">
                <h3 className="font-semibold" data-testid={`project-name-${project.id}`}>
                  {project.name}
                </h3>
                <p className="text-sm text-muted-foreground" data-testid={`project-description-${project.id}`}>
                  {project.description || "No description"}
                </p>
                <div className="flex items-center space-x-4 mt-2">
                  <span className="text-xs text-muted-foreground">
                    by {project.userId === 'demo-user-1' ? 'Alex' : 'You'}
                  </span>
                  <Badge variant={project.visibility === 'public' ? 'default' : 'secondary'}>
                    {project.visibility}
                  </Badge>
                  <span className="text-xs text-muted-foreground">
                    {Math.floor(Math.random() * 5 + 0.5).toFixed(1)} MB
                  </span>
                </div>
              </div>
            </div>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="icon" data-testid={`project-menu-${project.id}`}>
                  <MoreVertical className="w-4 h-4" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuItem onClick={() => setLocation(`/workspace/${project.id}`)}>
                  <Play className="w-4 h-4 mr-2" />
                  Open
                </DropdownMenuItem>
                <DropdownMenuItem>
                  <Edit className="w-4 h-4 mr-2" />
                  Rename
                </DropdownMenuItem>
                <DropdownMenuItem 
                  onClick={() => setDeleteProject(project)}
                  className="text-destructive"
                >
                  <Trash className="w-4 h-4 mr-2" />
                  Delete
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </CardContent>
      </Card>
    );
  };

  if (isLoading) {
    return (
      <div className="content-area flex items-center justify-center">
        <div className="text-center">
          <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-muted-foreground">Loading projects...</p>
        </div>
      </div>
    );
  }

  return (
    <>
      <div className="content-area">
        <header className="bg-card border-b border-border px-4 py-3 flex items-center justify-between">
          <h1 className="text-xl font-semibold">My Projects</h1>
          <Button onClick={() => setLocation('/')} data-testid="new-project">
            <Plus className="w-4 h-4 mr-2" />
            New Project
          </Button>
        </header>

        <div className="flex-1 overflow-y-auto px-4 py-6 space-y-6">
          {projects.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-full text-center">
              <div className="w-16 h-16 bg-muted rounded-full flex items-center justify-center mb-4">
                <Calendar className="w-8 h-8 text-muted-foreground" />
              </div>
              <h2 className="text-xl font-semibold mb-2">No projects yet</h2>
              <p className="text-muted-foreground mb-6 max-w-sm">
                Create your first project to start building amazing web applications with AI assistance.
              </p>
              <Button onClick={() => setLocation('/')} data-testid="create-first-project">
                <Plus className="w-4 h-4 mr-2" />
                Create Your First Project
              </Button>
            </div>
          ) : (
            <>
              {thisMonthProjects.length > 0 && (
                <div className="space-y-3">
                  <h2 className="text-lg font-semibold text-muted-foreground">This Month</h2>
                  <div className="grid gap-3">
                    {thisMonthProjects.map((project: Project) => (
                      <ProjectCard key={project.id} project={project} />
                    ))}
                  </div>
                </div>
              )}

              {thisYearProjects.length > 0 && (
                <div className="space-y-3">
                  <h2 className="text-lg font-semibold text-muted-foreground">This Year</h2>
                  <div className="grid gap-3">
                    {thisYearProjects.map((project: Project) => (
                      <ProjectCard key={project.id} project={project} />
                    ))}
                  </div>
                </div>
              )}

              {olderProjects.length > 0 && (
                <div className="space-y-3">
                  <h2 className="text-lg font-semibold text-muted-foreground">Older</h2>
                  <div className="grid gap-3">
                    {olderProjects.map((project: Project) => (
                      <ProjectCard key={project.id} project={project} />
                    ))}
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      </div>

      {/* Delete Confirmation Dialog */}
      <AlertDialog open={!!deleteProject} onOpenChange={() => setDeleteProject(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Project</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete "{deleteProject?.name}"? This action cannot be undone.
              All files and chat history will be permanently deleted.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel data-testid="cancel-delete">Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => deleteProject && deleteProjectMutation.mutate(deleteProject.id)}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              data-testid="confirm-delete"
            >
              Delete Project
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
