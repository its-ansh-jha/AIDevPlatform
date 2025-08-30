import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { mcpServer } from "./mcp";
import { aiService } from "./ai-service";
import { WebSocketServer, WebSocket } from "ws";
import { z } from "zod";

export async function registerRoutes(app: Express): Promise<Server> {
  const httpServer = createServer(app);

  // Initialize MCP server
  mcpServer.initialize(httpServer);

  // WebSocket for real-time updates
  const wss = new WebSocketServer({ server: httpServer, path: '/ws' });
  const clients = new Map<string, WebSocket>();

  wss.on('connection', (ws) => {
    const clientId = Math.random().toString(36).substr(2, 9);
    clients.set(clientId, ws);

    ws.on('close', () => {
      clients.delete(clientId);
    });
  });

  function broadcast(message: any) {
    clients.forEach((client) => {
      if (client.readyState === WebSocket.OPEN) {
        client.send(JSON.stringify(message));
      }
    });
  }

  // Demo user middleware
  app.use((req: any, res, next) => {
    req.user = { id: 'demo-user-1' }; // Demo user
    next();
  });

  // User routes
  app.get('/api/users/me', async (req: any, res) => {
    try {
      const user = await storage.getUser(req.user.id);
      if (!user) {
        return res.status(404).json({ message: 'User not found' });
      }
      res.json(user);
    } catch (error) {
      res.status(500).json({ message: 'Failed to fetch user' });
    }
  });

  // Project routes
  app.get('/api/projects', async (req: any, res) => {
    try {
      const projects = await storage.getProjectsByUser(req.user.id);
      res.json(projects);
    } catch (error) {
      res.status(500).json({ message: 'Failed to fetch projects' });
    }
  });

  app.post('/api/projects', async (req: any, res) => {
    try {
      const createProjectSchema = z.object({
        name: z.string().min(1),
        description: z.string().optional(),
        visibility: z.enum(['private', 'public']).default('private')
      });

      const data = createProjectSchema.parse(req.body);
      const project = await storage.createProject({
        ...data,
        userId: req.user.id,
        files: {},
        settings: {},
        isRunning: false
      });

      // Create initial files
      const initialFiles = [
        {
          projectId: project.id,
          path: 'index.html',
          content: `<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>${project.name}</title>
    <link rel="stylesheet" href="styles.css">
</head>
<body>
    <div class="container">
        <h1>Welcome to ${project.name}</h1>
        <p>Start building your amazing project!</p>
    </div>
    <script src="script.js"></script>
</body>
</html>`,
          language: 'html' as const
        },
        {
          projectId: project.id,
          path: 'styles.css',
          content: `body {
    font-family: system-ui, -apple-system, sans-serif;
    margin: 0;
    padding: 20px;
    background-color: #f5f5f5;
}

.container {
    max-width: 800px;
    margin: 0 auto;
    background: white;
    padding: 40px;
    border-radius: 8px;
    box-shadow: 0 2px 10px rgba(0, 0, 0, 0.1);
}

h1 {
    color: #333;
    margin-bottom: 20px;
}

p {
    color: #666;
    line-height: 1.6;
}`,
          language: 'css' as const
        },
        {
          projectId: project.id,
          path: 'script.js',
          content: `// Welcome to your new project!
console.log('Project loaded successfully');

document.addEventListener('DOMContentLoaded', function() {
    console.log('DOM is ready');
    
    // Your JavaScript code goes here
});`,
          language: 'javascript' as const
        }
      ];

      for (const file of initialFiles) {
        await storage.createProjectFile(file);
      }

      broadcast({ type: 'project_created', project });
      res.json(project);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: 'Invalid project data', errors: error.errors });
      }
      res.status(500).json({ message: 'Failed to create project' });
    }
  });

  app.get('/api/projects/:id', async (req: any, res) => {
    try {
      const project = await storage.getProject(req.params.id);
      if (!project || project.userId !== req.user.id) {
        return res.status(404).json({ message: 'Project not found' });
      }
      res.json(project);
    } catch (error) {
      res.status(500).json({ message: 'Failed to fetch project' });
    }
  });

  app.put('/api/projects/:id', async (req: any, res) => {
    try {
      const project = await storage.getProject(req.params.id);
      if (!project || project.userId !== req.user.id) {
        return res.status(404).json({ message: 'Project not found' });
      }

      const updateProjectSchema = z.object({
        name: z.string().min(1).optional(),
        description: z.string().optional(),
        visibility: z.enum(['private', 'public']).optional(),
        isRunning: z.boolean().optional()
      });

      const updates = updateProjectSchema.parse(req.body);
      const updatedProject = await storage.updateProject(req.params.id, updates);
      
      broadcast({ type: 'project_updated', project: updatedProject });
      res.json(updatedProject);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: 'Invalid update data', errors: error.errors });
      }
      res.status(500).json({ message: 'Failed to update project' });
    }
  });

  app.delete('/api/projects/:id', async (req: any, res) => {
    try {
      const project = await storage.getProject(req.params.id);
      if (!project || project.userId !== req.user.id) {
        return res.status(404).json({ message: 'Project not found' });
      }

      await storage.deleteProject(req.params.id);
      broadcast({ type: 'project_deleted', projectId: req.params.id });
      res.json({ success: true });
    } catch (error) {
      res.status(500).json({ message: 'Failed to delete project' });
    }
  });

  // Project files routes
  app.get('/api/projects/:id/files', async (req: any, res) => {
    try {
      const project = await storage.getProject(req.params.id);
      if (!project || project.userId !== req.user.id) {
        return res.status(404).json({ message: 'Project not found' });
      }

      const files = await storage.getProjectFiles(req.params.id);
      res.json(files);
    } catch (error) {
      res.status(500).json({ message: 'Failed to fetch files' });
    }
  });

  app.post('/api/projects/:id/files', async (req: any, res) => {
    try {
      const project = await storage.getProject(req.params.id);
      if (!project || project.userId !== req.user.id) {
        return res.status(404).json({ message: 'Project not found' });
      }

      const createFileSchema = z.object({
        path: z.string().min(1),
        content: z.string().default(''),
        language: z.enum(['html', 'css', 'javascript'])
      });

      const data = createFileSchema.parse(req.body);
      const file = await storage.createProjectFile({
        ...data,
        projectId: req.params.id
      });

      broadcast({ type: 'file_created', file });
      res.json(file);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: 'Invalid file data', errors: error.errors });
      }
      res.status(500).json({ message: 'Failed to create file' });
    }
  });

  app.put('/api/projects/:projectId/files/:fileId', async (req: any, res) => {
    try {
      const project = await storage.getProject(req.params.projectId);
      if (!project || project.userId !== req.user.id) {
        return res.status(404).json({ message: 'Project not found' });
      }

      const updateFileSchema = z.object({
        content: z.string().optional(),
        path: z.string().optional()
      });

      const updates = updateFileSchema.parse(req.body);
      const file = await storage.updateProjectFile(req.params.fileId, updates);
      
      broadcast({ type: 'file_updated', file });
      res.json(file);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: 'Invalid file data', errors: error.errors });
      }
      res.status(500).json({ message: 'Failed to update file' });
    }
  });

  app.delete('/api/projects/:projectId/files/:fileId', async (req: any, res) => {
    try {
      const project = await storage.getProject(req.params.projectId);
      if (!project || project.userId !== req.user.id) {
        return res.status(404).json({ message: 'Project not found' });
      }

      await storage.deleteProjectFile(req.params.fileId);
      broadcast({ type: 'file_deleted', fileId: req.params.fileId });
      res.json({ success: true });
    } catch (error) {
      res.status(500).json({ message: 'Failed to delete file' });
    }
  });

  // Chat routes
  app.get('/api/projects/:id/chat', async (req: any, res) => {
    try {
      const project = await storage.getProject(req.params.id);
      if (!project || project.userId !== req.user.id) {
        return res.status(404).json({ message: 'Project not found' });
      }

      const messages = await storage.getChatMessages(req.params.id);
      res.json(messages);
    } catch (error) {
      res.status(500).json({ message: 'Failed to fetch chat messages' });
    }
  });

  app.post('/api/projects/:id/chat', async (req: any, res) => {
    try {
      const project = await storage.getProject(req.params.id);
      if (!project || project.userId !== req.user.id) {
        return res.status(404).json({ message: 'Project not found' });
      }

      const createMessageSchema = z.object({
        role: z.enum(['user', 'assistant', 'system']),
        content: z.string().min(1),
        metadata: z.record(z.any()).optional().default({})
      });

      const data = createMessageSchema.parse(req.body);
      
      // Store user message
      const userMessage = await storage.createChatMessage({
        ...data,
        projectId: req.params.id
      });

      broadcast({ type: 'chat_message', message: userMessage });

      // If it's a user message, generate AI response
      if (data.role === 'user') {
        try {
          // Process with AI service
          const aiResponse = await aiService.processChat({
            projectId: req.params.id,
            message: data.content,
            context: data.metadata
          });

          // Store AI response
          const aiMessage = await storage.createChatMessage({
            role: 'assistant',
            content: aiResponse.message,
            projectId: req.params.id,
            metadata: {
              model: aiResponse.model,
              tokens_used: aiResponse.tokens_used,
              cost_estimate: aiResponse.cost_estimate,
              tool_calls: aiResponse.toolCalls,
              type: 'ai_response'
            }
          });

          broadcast({ 
            type: 'chat_message', 
            message: aiMessage,
            ai_response: aiResponse 
          });

        } catch (aiError) {
          // Store error response
          const errorMessage = await storage.createChatMessage({
            role: 'assistant',
            content: `I apologize, but I encountered an error: ${aiError.message}. Please try again.`,
            projectId: req.params.id,
            metadata: { type: 'error', error: aiError.message }
          });

          broadcast({ type: 'chat_message', message: errorMessage });
        }
      }

      res.json(userMessage);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: 'Invalid message data', errors: error.errors });
      }
      res.status(500).json({ message: 'Failed to create message' });
    }
  });

  // MCP action routes
  app.get('/api/projects/:id/actions', async (req: any, res) => {
    try {
      const project = await storage.getProject(req.params.id);
      if (!project || project.userId !== req.user.id) {
        return res.status(404).json({ message: 'Project not found' });
      }

      const actions = await storage.getMcpActions(req.params.id);
      res.json(actions);
    } catch (error) {
      res.status(500).json({ message: 'Failed to fetch actions' });
    }
  });

  // Preview route - serve project files as static HTML
  app.get('/api/projects/:id/preview', async (req: any, res) => {
    try {
      const project = await storage.getProject(req.params.id);
      if (!project) {
        return res.status(404).send('Project not found');
      }

      const indexFile = await storage.getProjectFile(req.params.id, 'index.html');
      if (!indexFile) {
        return res.status(404).send('index.html not found');
      }

      let html = indexFile.content;
      
      // Inject CSS and JS inline for preview
      const cssFile = await storage.getProjectFile(req.params.id, 'styles.css');
      const jsFile = await storage.getProjectFile(req.params.id, 'script.js');
      
      if (cssFile) {
        html = html.replace(
          '<link rel="stylesheet" href="styles.css">',
          `<style>${cssFile.content}</style>`
        );
      }
      
      if (jsFile) {
        html = html.replace(
          '<script src="script.js"></script>',
          `<script>${jsFile.content}</script>`
        );
      }

      res.setHeader('Content-Type', 'text/html');
      res.send(html);
    } catch (error) {
      res.status(500).send('Failed to load preview');
    }
  });

  return httpServer;
}
