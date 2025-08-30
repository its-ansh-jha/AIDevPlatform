import { useState, useEffect, useCallback } from 'react';
import { useQuery, useMutation } from '@tanstack/react-query';
import { mcpClient } from '@/lib/mcp-client';
import { apiRequest, queryClient } from '@/lib/queryClient';
import { useToast } from '@/hooks/use-toast';
import type { McpAction } from '@shared/schema';

export interface McpTool {
  name: string;
  description: string;
  schema: any;
}

export interface McpExecutionResult {
  success: boolean;
  data?: any;
  error?: string;
}

export function useMcp(projectId: string) {
  const [isConnected, setIsConnected] = useState(false);
  const [tools, setTools] = useState<McpTool[]>([]);
  const { toast } = useToast();

  // Get MCP actions for the project
  const { data: actions = [] } = useQuery({
    queryKey: ["/api/projects", projectId, "actions"],
    enabled: !!projectId,
  });

  // Initialize MCP connection
  useEffect(() => {
    if (!projectId) return;

    const initMcp = async () => {
      try {
        await mcpClient.connect();
        setIsConnected(true);
        
        // Get available tools
        const availableTools = await mcpClient.getTools();
        setTools(availableTools);
      } catch (error) {
        console.error('Failed to initialize MCP:', error);
        toast({
          title: "MCP Connection Failed",
          description: "Could not connect to Model Context Protocol server.",
          variant: "destructive",
        });
      }
    };

    initMcp();

    return () => {
      mcpClient.disconnect();
      setIsConnected(false);
    };
  }, [projectId, toast]);

  // Execute tool mutation
  const executeToolMutation = useMutation({
    mutationFn: async ({ tool, inputs }: { tool: string; inputs: any }) => {
      const result = await mcpClient.executeTool(tool, inputs, {
        projectId,
        userId: 'demo-user-1', // In production, get from auth context
        executedBy: 'ai'
      });
      return result;
    },
    onSuccess: (result, variables) => {
      queryClient.invalidateQueries({ queryKey: ["/api/projects", projectId, "actions"] });
      
      if (result.success) {
        toast({
          title: "Tool executed successfully",
          description: `${variables.tool} completed without errors.`,
        });
      } else {
        toast({
          title: "Tool execution failed",
          description: result.error || "Unknown error occurred.",
          variant: "destructive",
        });
      }
    },
    onError: (error) => {
      toast({
        title: "Tool execution error",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  // File operations
  const createFile = useCallback(async (path: string, content: string, language: string) => {
    return executeToolMutation.mutateAsync({
      tool: 'file_generation',
      inputs: {
        action: 'create',
        path,
        content,
        language
      }
    });
  }, [executeToolMutation]);

  const updateFile = useCallback(async (path: string, content: string) => {
    return executeToolMutation.mutateAsync({
      tool: 'file_generation',
      inputs: {
        action: 'update',
        path,
        content
      }
    });
  }, [executeToolMutation]);

  const deleteFile = useCallback(async (path: string) => {
    return executeToolMutation.mutateAsync({
      tool: 'file_generation',
      inputs: {
        action: 'delete',
        path
      }
    });
  }, [executeToolMutation]);

  // Web search
  const searchWeb = useCallback(async (query: string, topK: number = 5) => {
    return executeToolMutation.mutateAsync({
      tool: 'web_search',
      inputs: {
        query,
        topK
      }
    });
  }, [executeToolMutation]);

  // Code interpreter
  const runCode = useCallback(async (code: string, language: string) => {
    return executeToolMutation.mutateAsync({
      tool: 'code_interpreter',
      inputs: {
        code,
        language
      }
    });
  }, [executeToolMutation]);

  // File search
  const searchFiles = useCallback(async (query: string, fileTypes?: string[]) => {
    return executeToolMutation.mutateAsync({
      tool: 'file_search',
      inputs: {
        query,
        fileTypes
      }
    });
  }, [executeToolMutation]);

  // Get recent actions
  const recentActions = actions.slice(-10); // Last 10 actions
  const pendingActions = actions.filter((action: McpAction) => action.status === 'pending');
  const failedActions = actions.filter((action: McpAction) => action.status === 'failed');

  return {
    isConnected,
    tools,
    actions,
    recentActions,
    pendingActions,
    failedActions,
    isExecuting: executeToolMutation.isPending,
    
    // Tool execution methods
    executeTool: executeToolMutation.mutate,
    
    // Convenience methods for common operations
    createFile,
    updateFile,
    deleteFile,
    searchWeb,
    runCode,
    searchFiles,
  };
}
