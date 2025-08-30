import { WebSocketServer, WebSocket } from "ws";
import type { Server } from "http";
import { storage } from "./storage";
import { randomUUID } from "crypto";

export interface McpTool {
  name: string;
  description: string;
  schema: any;
  handler: (inputs: any, context: McpContext) => Promise<any>;
}

export interface McpContext {
  projectId: string;
  userId: string;
  executedBy: 'ai' | 'user';
}

export interface McpRegistry {
  tools: Record<string, McpTool>;
}

class McpServer {
  private wss: WebSocketServer | null = null;
  private clients: Map<string, WebSocket> = new Map();
  private registry: McpRegistry = { tools: {} };

  constructor() {
    this.initializeDefaultTools();
  }

  initialize(server: Server): void {
    this.wss = new WebSocketServer({ 
      server, 
      path: '/mcp',
      verifyClient: (info) => {
        // Basic verification - in production, add proper auth
        return true;
      }
    });

    this.wss.on('connection', (ws, req) => {
      const clientId = randomUUID();
      this.clients.set(clientId, ws);

      ws.on('message', async (data) => {
        try {
          const message = JSON.parse(data.toString());
          await this.handleMessage(clientId, message);
        } catch (error) {
          this.sendError(clientId, 'Invalid message format');
        }
      });

      ws.on('close', () => {
        this.clients.delete(clientId);
      });

      // Send registry on connection
      this.sendMessage(clientId, {
        type: 'registry',
        data: this.getToolRegistry()
      });
    });
  }

  private async handleMessage(clientId: string, message: any): Promise<void> {
    const { type, tool, inputs, context, id } = message;

    if (type === 'execute') {
      await this.executeTool(clientId, tool, inputs, context, id);
    } else if (type === 'get_registry') {
      this.sendMessage(clientId, {
        type: 'registry',
        data: this.getToolRegistry()
      });
    }
  }

  private async executeTool(
    clientId: string, 
    toolName: string, 
    inputs: any, 
    context: McpContext, 
    requestId?: string
  ): Promise<void> {
    const tool = this.registry.tools[toolName];
    
    if (!tool) {
      this.sendError(clientId, `Tool ${toolName} not found`, requestId);
      return;
    }

    try {
      // Log the action
      const action = await storage.createMcpAction({
        projectId: context.projectId,
        tool: toolName,
        action: 'execute',
        inputs,
        executedBy: context.executedBy,
        status: 'pending'
      });

      // Execute the tool
      const result = await tool.handler(inputs, context);

      // Update action with result
      await storage.updateMcpAction(action.id, {
        outputs: result,
        status: 'completed'
      });

      // Send result back
      this.sendMessage(clientId, {
        type: 'result',
        tool: toolName,
        data: result,
        requestId
      });

      // Broadcast action to all clients
      this.broadcast({
        type: 'action_completed',
        action: await storage.getMcpActions(context.projectId)
      });

    } catch (error) {
      // Update action with error
      const action = await storage.createMcpAction({
        projectId: context.projectId,
        tool: toolName,
        action: 'execute',
        inputs,
        executedBy: context.executedBy,
        status: 'failed'
      });

      this.sendError(clientId, `Tool execution failed: ${error}`, requestId);
    }
  }

  private sendMessage(clientId: string, message: any): void {
    const client = this.clients.get(clientId);
    if (client && client.readyState === WebSocket.OPEN) {
      client.send(JSON.stringify(message));
    }
  }

  private sendError(clientId: string, error: string, requestId?: string): void {
    this.sendMessage(clientId, {
      type: 'error',
      error,
      requestId
    });
  }

  private broadcast(message: any): void {
    this.clients.forEach((client) => {
      if (client.readyState === WebSocket.OPEN) {
        client.send(JSON.stringify(message));
      }
    });
  }

  private getToolRegistry(): any {
    return {
      tools: Object.keys(this.registry.tools).map(name => ({
        name,
        description: this.registry.tools[name].description,
        schema: this.registry.tools[name].schema
      }))
    };
  }

  private initializeDefaultTools(): void {
    // File Generation Tool
    this.registry.tools['file_generation'] = {
      name: 'file_generation',
      description: 'Create, update, or delete project files',
      schema: {
        type: 'object',
        properties: {
          action: { type: 'string', enum: ['create', 'update', 'delete'] },
          path: { type: 'string' },
          content: { type: 'string' },
          language: { type: 'string', enum: ['html', 'css', 'javascript'] }
        },
        required: ['action', 'path']
      },
      handler: async (inputs, context) => {
        const { action, path, content, language } = inputs;
        
        switch (action) {
          case 'create':
            const file = await storage.createProjectFile({
              projectId: context.projectId,
              path,
              content: content || '',
              language: language || 'html'
            });
            return { success: true, file };
            
          case 'update':
            const existingFile = await storage.getProjectFile(context.projectId, path);
            if (!existingFile) throw new Error('File not found');
            
            const updatedFile = await storage.updateProjectFile(existingFile.id, {
              content: content || existingFile.content
            });
            return { success: true, file: updatedFile };
            
          case 'delete':
            const fileToDelete = await storage.getProjectFile(context.projectId, path);
            if (!fileToDelete) throw new Error('File not found');
            
            await storage.deleteProjectFile(fileToDelete.id);
            return { success: true };
            
          default:
            throw new Error('Invalid action');
        }
      }
    };

    // Web Search Tool (stub)
    this.registry.tools['web_search'] = {
      name: 'web_search',
      description: 'Search the web for information',
      schema: {
        type: 'object',
        properties: {
          query: { type: 'string' },
          topK: { type: 'number', default: 5 },
          recency: { type: 'string' }
        },
        required: ['query']
      },
      handler: async (inputs) => {
        // Stub implementation - in production, integrate with real search API
        return {
          results: [
            {
              title: 'Search Result 1',
              url: 'https://example.com/1',
              snippet: 'This is a sample search result...'
            }
          ],
          summary: `Search results for: ${inputs.query}`
        };
      }
    };

    // Code Interpreter Tool (stub)
    this.registry.tools['code_interpreter'] = {
      name: 'code_interpreter',
      description: 'Execute code in a safe sandbox environment',
      schema: {
        type: 'object',
        properties: {
          code: { type: 'string' },
          language: { type: 'string', enum: ['javascript', 'html', 'css'] }
        },
        required: ['code', 'language']
      },
      handler: async (inputs) => {
        // Stub implementation - in production, use proper sandboxing
        return {
          output: `Executed ${inputs.language} code`,
          success: true,
          artifacts: []
        };
      }
    };

    // File Search Tool
    this.registry.tools['file_search'] = {
      name: 'file_search',
      description: 'Search through project files',
      schema: {
        type: 'object',
        properties: {
          query: { type: 'string' },
          fileTypes: { type: 'array', items: { type: 'string' } }
        },
        required: ['query']
      },
      handler: async (inputs, context) => {
        const files = await storage.getProjectFiles(context.projectId);
        const results = files.filter(file => 
          file.content.toLowerCase().includes(inputs.query.toLowerCase()) ||
          file.path.toLowerCase().includes(inputs.query.toLowerCase())
        );
        
        return {
          results: results.map(file => ({
            path: file.path,
            matches: [inputs.query], // Simplified matching
            snippet: file.content.slice(0, 200)
          }))
        };
      }
    };
  }

  // Add new tool to registry
  addTool(tool: McpTool): void {
    this.registry.tools[tool.name] = tool;
  }

  // Hot reload tools from configuration
  async reloadTools(): Promise<void> {
    // In production, read from tools configuration file
    console.log('Tools reloaded');
  }
}

export const mcpServer = new McpServer();
