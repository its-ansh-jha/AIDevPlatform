import OpenAI from "openai";
import { storage } from "./storage";
import { mcpServer } from "./mcp";
import type { ChatMessage } from "@shared/schema";
import type { McpContext } from "./mcp";

export interface AiChatRequest {
  projectId: string;
  message: string;
  context?: {
    files?: string[];
    recentActions?: any[];
    systemInstructions?: string;
  };
}

export interface AiChatResponse {
  message: string;
  toolCalls?: Array<{
    tool: string;
    inputs: any;
    result?: any;
  }>;
  tokens_used: number;
  cost_estimate: number;
  model: string;
}

class AiService {
  private openai: OpenAI;

  constructor() {
    this.openai = new OpenAI({
      apiKey: process.env.OPENAI_API_KEY
    });
  }

  async processChat(request: AiChatRequest): Promise<AiChatResponse> {
    try {
      // Get recent conversation context
      const recentMessages = await storage.getChatMessages(request.projectId);
      const projectFiles = await storage.getProjectFiles(request.projectId);
      
      // Build conversation history
      const messages = [
        {
          role: "system" as const,
          content: this.buildSystemPrompt(request.projectId, projectFiles, request.context)
        },
        ...recentMessages.slice(-5).map(msg => ({
          role: msg.role as "user" | "assistant",
          content: msg.content
        })),
        {
          role: "user" as const,
          content: request.message
        }
      ];

      // Define available tools for the AI
      const tools = this.getAvailableTools();

      // Make the API call with tool support
      const completion = await this.openai.chat.completions.create({
        model: "gpt-5", // the newest OpenAI model is "gpt-5" which was released August 7, 2025. do not change this unless explicitly requested by the user
        messages,
        tools,
        tool_choice: "auto",
        temperature: 0.1,
        max_completion_tokens: 4000
      });

      const response = completion.choices[0].message;
      const toolCalls = [];

      // Execute any tool calls
      if (response.tool_calls) {
        for (const toolCall of response.tool_calls) {
          const toolName = (toolCall as any).function.name;
          const inputs = JSON.parse((toolCall as any).function.arguments);
          
          try {
            // Execute the tool through MCP
            const result = await this.executeMcpTool(toolName, inputs, {
              projectId: request.projectId,
              userId: 'demo-user-1', // In production, get from auth
              executedBy: 'ai'
            });
            
            toolCalls.push({
              tool: toolName,
              inputs,
              result
            });
          } catch (error) {
            toolCalls.push({
              tool: toolName,
              inputs,
              result: { error: error instanceof Error ? error.message : 'Unknown error' }
            });
          }
        }
      }

      const finalMessage = response.content || "I've completed the requested actions.";
      const tokensUsed = completion.usage?.total_tokens || 0;
      const costEstimate = this.calculateCost(
        completion.usage?.prompt_tokens || 0,
        completion.usage?.completion_tokens || 0
      );

      return {
        message: finalMessage,
        toolCalls,
        tokens_used: tokensUsed,
        cost_estimate: costEstimate,
        model: "gpt-5"
      };

    } catch (error) {
      throw new Error(`AI service error: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  private buildSystemPrompt(projectId: string, files: any[], context?: any): string {
    const basePrompt = `You are DevAI, an expert AI assistant for web development. You help users build HTML, CSS, and JavaScript projects.

CAPABILITIES:
- Create, edit, and analyze files using file_generation and file_operations tools
- Search the web for real-time information using web_search
- Execute JavaScript code safely using code_interpreter
- Provide AI assistance and code generation using ai_assistant tool

PROJECT CONTEXT:
- Project ID: ${projectId}
- Current files: ${files.map(f => f.path).join(', ') || 'none'}
- Total lines of code: ${files.reduce((acc, f) => acc + f.content.split('\n').length, 0)}

INSTRUCTIONS:
- Always use appropriate tools for file operations
- Test code before suggesting it to users
- Provide clear explanations for your actions
- Use web search for current information
- Be helpful, accurate, and efficient

${context?.systemInstructions || ''}`;

    return basePrompt;
  }

  private getAvailableTools() {
    return [
      {
        type: "function" as const,
        function: {
          name: "file_generation",
          description: "Create, update, or delete project files",
          parameters: {
            type: "object",
            properties: {
              action: { type: "string", enum: ["create", "update", "delete"] },
              path: { type: "string" },
              content: { type: "string" },
              language: { type: "string", enum: ["html", "css", "javascript"] }
            },
            required: ["action", "path"]
          }
        }
      },
      {
        type: "function" as const,
        function: {
          name: "web_search",
          description: "Search the web for real-time information",
          parameters: {
            type: "object",
            properties: {
              query: { type: "string" },
              search_depth: { type: "string", enum: ["basic", "advanced"] },
              include_answer: { type: "boolean" },
              max_results: { type: "number", maximum: 10 }
            },
            required: ["query"]
          }
        }
      },
      {
        type: "function" as const,
        function: {
          name: "code_interpreter",
          description: "Execute JavaScript code in a secure sandbox",
          parameters: {
            type: "object",
            properties: {
              code: { type: "string" },
              timeout: { type: "number" },
              context: { type: "object" }
            },
            required: ["code"]
          }
        }
      },
      {
        type: "function" as const,
        function: {
          name: "file_operations",
          description: "Advanced file operations and analysis",
          parameters: {
            type: "object",
            properties: {
              operation: { 
                type: "string", 
                enum: ["batch_create", "search_replace", "analyze_structure", "optimize_code"] 
              },
              files: { 
                type: "array",
                items: {
                  type: "object",
                  properties: {
                    path: { type: "string" },
                    content: { type: "string" },
                    language: { type: "string" }
                  }
                }
              },
              pattern: { type: "string" },
              replacement: { type: "string" }
            },
            required: ["operation"]
          }
        }
      }
    ];
  }

  private async executeMcpTool(toolName: string, inputs: any, context: McpContext): Promise<any> {
    // Use the MCP server to execute tools
    const tool = (mcpServer as any).registry.tools[toolName];
    if (!tool) {
      throw new Error(`Tool ${toolName} not found`);
    }
    
    return await tool.handler(inputs, context);
  }

  private calculateCost(promptTokens: number, completionTokens: number): number {
    // GPT-5 pricing: $1.25/1M input tokens, $10/1M output tokens
    const inputCost = (promptTokens / 1000000) * 1.25;
    const outputCost = (completionTokens / 1000000) * 10;
    return Math.round((inputCost + outputCost) * 10000) / 10000; // Round to 4 decimal places
  }
}

export const aiService = new AiService();