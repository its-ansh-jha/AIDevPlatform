import { useQuery, useMutation } from '@tanstack/react-query';
import { apiRequest, queryClient } from '@/lib/queryClient';
import { useToast } from '@/hooks/use-toast';
import type { Project, InsertProject } from '@shared/schema';

export function useProjects() {
  const { toast } = useToast();

  const {
    data: projects = [],
    isLoading,
    error
  } = useQuery({
    queryKey: ["/api/projects"],
  });

  const createProjectMutation = useMutation({
    mutationFn: async (data: InsertProject) => {
      const response = await apiRequest("POST", "/api/projects", data);
      return response.json();
    },
    onSuccess: (project: Project) => {
      queryClient.invalidateQueries({ queryKey: ["/api/projects"] });
      toast({
        title: "Project created",
        description: `"${project.name}" has been created successfully.`,
      });
      return project;
    },
    onError: (error) => {
      toast({
        title: "Failed to create project",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const updateProjectMutation = useMutation({
    mutationFn: async ({ id, data }: { id: string; data: Partial<Project> }) => {
      const response = await apiRequest("PUT", `/api/projects/${id}`, data);
      return response.json();
    },
    onSuccess: (project: Project) => {
      queryClient.invalidateQueries({ queryKey: ["/api/projects"] });
      queryClient.invalidateQueries({ queryKey: ["/api/projects", project.id] });
      toast({
        title: "Project updated",
        description: `"${project.name}" has been updated.`,
      });
    },
    onError: (error) => {
      toast({
        title: "Failed to update project",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const deleteProjectMutation = useMutation({
    mutationFn: async (projectId: string) => {
      await apiRequest("DELETE", `/api/projects/${projectId}`);
      return projectId;
    },
    onSuccess: (projectId: string) => {
      queryClient.invalidateQueries({ queryKey: ["/api/projects"] });
      queryClient.removeQueries({ queryKey: ["/api/projects", projectId] });
      toast({
        title: "Project deleted",
        description: "The project has been permanently deleted.",
      });
    },
    onError: (error) => {
      toast({
        title: "Failed to delete project",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  // Group projects by time period
  const groupedProjects = {
    thisMonth: projects.filter((project: Project) => {
      const now = new Date();
      const projectDate = new Date(project.createdAt);
      return projectDate.getMonth() === now.getMonth() && 
             projectDate.getFullYear() === now.getFullYear();
    }),
    thisYear: projects.filter((project: Project) => {
      const now = new Date();
      const projectDate = new Date(project.createdAt);
      return projectDate.getFullYear() === now.getFullYear() && 
             projectDate.getMonth() !== now.getMonth();
    }),
    older: projects.filter((project: Project) => {
      const now = new Date();
      const projectDate = new Date(project.createdAt);
      return projectDate.getFullYear() < now.getFullYear();
    })
  };

  const recentProjects = projects.slice(0, 3);

  return {
    projects,
    groupedProjects,
    recentProjects,
    isLoading,
    error,
    createProject: createProjectMutation.mutate,
    updateProject: updateProjectMutation.mutate,
    deleteProject: deleteProjectMutation.mutate,
    isCreating: createProjectMutation.isPending,
    isUpdating: updateProjectMutation.isPending,
    isDeleting: deleteProjectMutation.isPending,
  };
}

export function useProject(projectId: string) {
  const { toast } = useToast();

  const {
    data: project,
    isLoading,
    error
  } = useQuery({
    queryKey: ["/api/projects", projectId],
    enabled: !!projectId,
  });

  const updateProjectMutation = useMutation({
    mutationFn: async (data: Partial<Project>) => {
      const response = await apiRequest("PUT", `/api/projects/${projectId}`, data);
      return response.json();
    },
    onSuccess: (project: Project) => {
      queryClient.invalidateQueries({ queryKey: ["/api/projects"] });
      queryClient.invalidateQueries({ queryKey: ["/api/projects", projectId] });
    },
    onError: (error) => {
      toast({
        title: "Failed to update project",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  return {
    project,
    isLoading,
    error,
    updateProject: updateProjectMutation.mutate,
    isUpdating: updateProjectMutation.isPending,
  };
}
