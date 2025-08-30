export interface McpContext {
  projectId: string;
  userId: string;
  executedBy: 'ai' | 'user';
}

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

class McpClient {
  private ws: WebSocket | null = null;
  private tools: McpTool[] = [];
  private pendingRequests = new Map<string, (result: any) => void>();
  private requestId = 0;

  async connect(): Promise<void> {
    return new Promise((resolve, reject) => {
      const protocol = window.location.protocol === "https:" ? "wss:" : "ws:";
      const wsUrl = `${protocol}//${window.location.host}/mcp`;
      
      this.ws = new WebSocket(wsUrl);

      this.ws.onopen = () => {
        console.log('MCP Client connected');
        resolve();
      };

      this.ws.onmessage = (event) => {
        try {
          const message = JSON.parse(event.data);
          this.handleMessage(message);
        } catch (error) {
          console.error('Failed to parse MCP message:', error);
        }
      };

      this.ws.onclose = () => {
        console.log('MCP Client disconnected');
        this.ws = null;
      };

      this.ws.onerror = (error) => {
        console.error('MCP Client error:', error);
        reject(error);
      };
    });
  }

  disconnect(): void {
    if (this.ws) {
      this.ws.close();
      this.ws = null;
    }
    this.pendingRequests.clear();
  }

  private handleMessage(message: any): void {
    const { type, data, requestId, error } = message;

    if (requestId && this.pendingRequests.has(requestId)) {
      const resolve = this.pendingRequests.get(requestId)!;
      this.pendingRequests.delete(requestId);
      
      if (error) {
        resolve({ success: false, error });
      } else {
        resolve({ success: true, data });
      }
      return;
    }

    switch (type) {
      case 'registry':
        this.tools = data.tools || [];
        break;
      
      case 'action_completed':
        // Handle action completion notifications
        console.log('Action completed:', data);
        break;

      default:
        console.log('Unhandled MCP message:', message);
    }
  }

  private sendMessage(message: any): void {
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify(message));
    } else {
      throw new Error('MCP client is not connected');
    }
  }

  async getTools(): Promise<McpTool[]> {
    return new Promise((resolve) => {
      if (this.tools.length > 0) {
        resolve(this.tools);
        return;
      }

      const requestId = (++this.requestId).toString();
      this.pendingRequests.set(requestId, (result) => {
        if (result.success) {
          this.tools = result.data.tools || [];
          resolve(this.tools);
        } else {
          resolve([]);
        }
      });

      this.sendMessage({
        type: 'get_registry',
        id: requestId
      });
    });
  }

  async executeTool(
    toolName: string, 
    inputs: any, 
    context: McpContext
  ): Promise<McpExecutionResult> {
    return new Promise((resolve) => {
      const requestId = (++this.requestId).toString();
      
      this.pendingRequests.set(requestId, (result) => {
        resolve(result);
      });

      this.sendMessage({
        type: 'execute',
        tool: toolName,
        inputs,
        context,
        id: requestId
      });
    });
  }

  // Convenience methods for common operations
  async createFile(projectId: string, path: string, content: string, language: string): Promise<McpExecutionResult> {
    return this.executeTool('file_generation', {
      action: 'create',
      path,
      content,
      language
    }, {
      projectId,
      userId: 'demo-user-1', // In production, get from auth context
      executedBy: 'user'
    });
  }

  async updateFile(projectId: string, path: string, content: string): Promise<McpExecutionResult> {
    return this.executeTool('file_generation', {
      action: 'update',
      path,
      content
    }, {
      projectId,
      userId: 'demo-user-1',
      executedBy: 'user'
    });
  }

  async deleteFile(projectId: string, path: string): Promise<McpExecutionResult> {
    return this.executeTool('file_generation', {
      action: 'delete',
      path
    }, {
      projectId,
      userId: 'demo-user-1',
      executedBy: 'user'
    });
  }

  async searchWeb(query: string, topK: number = 5): Promise<McpExecutionResult> {
    return this.executeTool('web_search', {
      query,
      topK
    }, {
      projectId: '', // Not project-specific
      userId: 'demo-user-1',
      executedBy: 'user'
    });
  }

  async runCode(projectId: string, code: string, language: string): Promise<McpExecutionResult> {
    return this.executeTool('code_interpreter', {
      code,
      language
    }, {
      projectId,
      userId: 'demo-user-1',
      executedBy: 'user'
    });
  }

  async searchFiles(projectId: string, query: string, fileTypes?: string[]): Promise<McpExecutionResult> {
    return this.executeTool('file_search', {
      query,
      fileTypes
    }, {
      projectId,
      userId: 'demo-user-1',
      executedBy: 'user'
    });
  }
}

export const mcpClient = new McpClient();
