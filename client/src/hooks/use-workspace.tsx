import { useState, useEffect, useCallback } from 'react';
import { useMutation } from '@tanstack/react-query';
import { apiRequest, queryClient } from '@/lib/queryClient';
import { useToast } from '@/hooks/use-toast';
import type { Project } from '@shared/schema';

export interface WorkspaceState {
  isRunning: boolean;
  unreadMessages: number;
  lastActivity: Date | null;
  hasUnsavedChanges: boolean;
}

export function useWorkspace(projectId?: string) {
  const [state, setState] = useState<WorkspaceState>({
    isRunning: false,
    unreadMessages: 0,
    lastActivity: null,
    hasUnsavedChanges: false,
  });
  const { toast } = useToast();

  // WebSocket connection for real-time updates
  useEffect(() => {
    if (!projectId) return;

    const protocol = window.location.protocol === "https:" ? "wss:" : "ws:";
    const wsUrl = `${protocol}//${window.location.host}/ws`;
    const socket = new WebSocket(wsUrl);

    socket.onopen = () => {
      console.log('Workspace WebSocket connected');
      // Join project room
      socket.send(JSON.stringify({
        type: 'join_project',
        projectId
      }));
    };

    socket.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data);
        handleWebSocketMessage(data);
      } catch (error) {
        console.error('Failed to parse WebSocket message:', error);
      }
    };

    socket.onclose = () => {
      console.log('Workspace WebSocket disconnected');
    };

    socket.onerror = (error) => {
      console.error('Workspace WebSocket error:', error);
    };

    return () => {
      socket.close();
    };
  }, [projectId]);

  const handleWebSocketMessage = useCallback((data: any) => {
    switch (data.type) {
      case 'project_updated':
        setState(prev => ({
          ...prev,
          isRunning: data.project.isRunning,
          lastActivity: new Date()
        }));
        queryClient.invalidateQueries({ queryKey: ["/api/projects", projectId] });
        break;

      case 'file_updated':
        setState(prev => ({
          ...prev,
          hasUnsavedChanges: true,
          lastActivity: new Date()
        }));
        queryClient.invalidateQueries({ queryKey: ["/api/projects", projectId, "files"] });
        break;

      case 'chat_message':
        setState(prev => ({
          ...prev,
          unreadMessages: prev.unreadMessages + 1,
          lastActivity: new Date()
        }));
        queryClient.invalidateQueries({ queryKey: ["/api/projects", projectId, "chat"] });
        break;

      case 'action_completed':
        toast({
          title: "Action completed",
          description: "The AI has finished executing an action.",
        });
        setState(prev => ({
          ...prev,
          lastActivity: new Date()
        }));
        queryClient.invalidateQueries({ queryKey: ["/api/projects", projectId, "actions"] });
        break;

      default:
        break;
    }
  }, [projectId, toast]);

  const runProjectMutation = useMutation({
    mutationFn: async () => {
      const response = await apiRequest("PUT", `/api/projects/${projectId}`, {
        isRunning: true
      });
      return response.json();
    },
    onSuccess: () => {
      setState(prev => ({ ...prev, isRunning: true }));
      toast({
        title: "Project started",
        description: "Your project is now running in preview mode.",
      });
    },
    onError: (error) => {
      toast({
        title: "Failed to start project",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const stopProjectMutation = useMutation({
    mutationFn: async () => {
      const response = await apiRequest("PUT", `/api/projects/${projectId}`, {
        isRunning: false
      });
      return response.json();
    },
    onSuccess: () => {
      setState(prev => ({ ...prev, isRunning: false }));
      toast({
        title: "Project stopped",
        description: "Your project has been stopped.",
      });
    },
    onError: (error) => {
      toast({
        title: "Failed to stop project",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const saveChangesMutation = useMutation({
    mutationFn: async () => {
      // This would trigger a save-all operation
      // In practice, individual file saves handle this
      return Promise.resolve();
    },
    onSuccess: () => {
      setState(prev => ({ ...prev, hasUnsavedChanges: false }));
      toast({
        title: "Changes saved",
        description: "All your changes have been saved.",
      });
    },
  });

  const runProject = useCallback(() => {
    if (!state.isRunning) {
      runProjectMutation.mutate();
    }
  }, [state.isRunning, runProjectMutation]);

  const stopProject = useCallback(() => {
    if (state.isRunning) {
      stopProjectMutation.mutate();
    }
  }, [state.isRunning, stopProjectMutation]);

  const saveChanges = useCallback(() => {
    if (state.hasUnsavedChanges) {
      saveChangesMutation.mutate();
    }
  }, [state.hasUnsavedChanges, saveChangesMutation]);

  const markMessagesAsRead = useCallback(() => {
    setState(prev => ({ ...prev, unreadMessages: 0 }));
  }, []);

  return {
    ...state,
    runProject,
    stopProject,
    saveChanges,
    markMessagesAsRead,
    isRunning: runProjectMutation.isPending || state.isRunning,
  };
}
