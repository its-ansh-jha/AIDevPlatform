import { 
  users, projects, projectFiles, chatMessages, mcpActions,
  type User, type InsertUser,
  type Project, type InsertProject,
  type ProjectFile, type InsertProjectFile,
  type ChatMessage, type InsertChatMessage,
  type McpAction, type InsertMcpAction
} from "@shared/schema";
import { randomUUID } from "crypto";

export interface IStorage {
  // User operations
  getUser(id: string): Promise<User | undefined>;
  getUserByUsername(username: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;
  
  // Project operations
  getProject(id: string): Promise<Project | undefined>;
  getProjectsByUser(userId: string): Promise<Project[]>;
  createProject(project: InsertProject): Promise<Project>;
  updateProject(id: string, updates: Partial<Project>): Promise<Project>;
  deleteProject(id: string): Promise<void>;
  
  // Project file operations
  getProjectFiles(projectId: string): Promise<ProjectFile[]>;
  getProjectFile(projectId: string, path: string): Promise<ProjectFile | undefined>;
  createProjectFile(file: InsertProjectFile): Promise<ProjectFile>;
  updateProjectFile(id: string, updates: Partial<ProjectFile>): Promise<ProjectFile>;
  deleteProjectFile(id: string): Promise<void>;
  
  // Chat operations
  getChatMessages(projectId: string): Promise<ChatMessage[]>;
  createChatMessage(message: InsertChatMessage): Promise<ChatMessage>;
  
  // MCP action operations
  getMcpActions(projectId: string): Promise<McpAction[]>;
  createMcpAction(action: InsertMcpAction): Promise<McpAction>;
  updateMcpAction(id: string, updates: Partial<McpAction>): Promise<McpAction>;
}

export class MemStorage implements IStorage {
  private users: Map<string, User>;
  private projects: Map<string, Project>;
  private projectFiles: Map<string, ProjectFile>;
  private chatMessages: Map<string, ChatMessage>;
  private mcpActions: Map<string, McpAction>;

  constructor() {
    this.users = new Map();
    this.projects = new Map();
    this.projectFiles = new Map();
    this.chatMessages = new Map();
    this.mcpActions = new Map();
    
    // Initialize with demo user
    this.initializeDemoData();
  }

  private initializeDemoData() {
    const demoUser: User = {
      id: "demo-user-1",
      username: "alex",
      email: "alex@example.com",
      firstName: "Alex",
      lastName: "Developer",
      profileImageUrl: null,
      createdAt: new Date(),
      updatedAt: new Date(),
    };
    this.users.set(demoUser.id, demoUser);
  }

  async getUser(id: string): Promise<User | undefined> {
    return this.users.get(id);
  }

  async getUserByUsername(username: string): Promise<User | undefined> {
    return Array.from(this.users.values()).find(user => user.username === username);
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    const id = randomUUID();
    const user: User = { 
      ...insertUser, 
      id, 
      createdAt: new Date(), 
      updatedAt: new Date() 
    };
    this.users.set(id, user);
    return user;
  }

  async getProject(id: string): Promise<Project | undefined> {
    return this.projects.get(id);
  }

  async getProjectsByUser(userId: string): Promise<Project[]> {
    return Array.from(this.projects.values())
      .filter(project => project.userId === userId)
      .sort((a, b) => b.updatedAt.getTime() - a.updatedAt.getTime());
  }

  async createProject(insertProject: InsertProject): Promise<Project> {
    const id = randomUUID();
    const project: Project = {
      ...insertProject,
      id,
      createdAt: new Date(),
      updatedAt: new Date(),
    };
    this.projects.set(id, project);
    return project;
  }

  async updateProject(id: string, updates: Partial<Project>): Promise<Project> {
    const project = this.projects.get(id);
    if (!project) throw new Error("Project not found");
    
    const updatedProject = { ...project, ...updates, updatedAt: new Date() };
    this.projects.set(id, updatedProject);
    return updatedProject;
  }

  async deleteProject(id: string): Promise<void> {
    this.projects.delete(id);
    // Clean up related data
    Array.from(this.projectFiles.entries())
      .filter(([_, file]) => file.projectId === id)
      .forEach(([fileId]) => this.projectFiles.delete(fileId));
    Array.from(this.chatMessages.entries())
      .filter(([_, message]) => message.projectId === id)
      .forEach(([messageId]) => this.chatMessages.delete(messageId));
    Array.from(this.mcpActions.entries())
      .filter(([_, action]) => action.projectId === id)
      .forEach(([actionId]) => this.mcpActions.delete(actionId));
  }

  async getProjectFiles(projectId: string): Promise<ProjectFile[]> {
    return Array.from(this.projectFiles.values())
      .filter(file => file.projectId === projectId)
      .sort((a, b) => a.path.localeCompare(b.path));
  }

  async getProjectFile(projectId: string, path: string): Promise<ProjectFile | undefined> {
    return Array.from(this.projectFiles.values())
      .find(file => file.projectId === projectId && file.path === path);
  }

  async createProjectFile(insertFile: InsertProjectFile): Promise<ProjectFile> {
    const id = randomUUID();
    const file: ProjectFile = {
      ...insertFile,
      id,
      createdAt: new Date(),
      updatedAt: new Date(),
    };
    this.projectFiles.set(id, file);
    return file;
  }

  async updateProjectFile(id: string, updates: Partial<ProjectFile>): Promise<ProjectFile> {
    const file = this.projectFiles.get(id);
    if (!file) throw new Error("File not found");
    
    const updatedFile = { ...file, ...updates, updatedAt: new Date() };
    this.projectFiles.set(id, updatedFile);
    return updatedFile;
  }

  async deleteProjectFile(id: string): Promise<void> {
    this.projectFiles.delete(id);
  }

  async getChatMessages(projectId: string): Promise<ChatMessage[]> {
    return Array.from(this.chatMessages.values())
      .filter(message => message.projectId === projectId)
      .sort((a, b) => a.createdAt.getTime() - b.createdAt.getTime());
  }

  async createChatMessage(insertMessage: InsertChatMessage): Promise<ChatMessage> {
    const id = randomUUID();
    const message: ChatMessage = {
      ...insertMessage,
      id,
      createdAt: new Date(),
    };
    this.chatMessages.set(id, message);
    return message;
  }

  async getMcpActions(projectId: string): Promise<McpAction[]> {
    return Array.from(this.mcpActions.values())
      .filter(action => action.projectId === projectId)
      .sort((a, b) => a.createdAt.getTime() - b.createdAt.getTime());
  }

  async createMcpAction(insertAction: InsertMcpAction): Promise<McpAction> {
    const id = randomUUID();
    const action: McpAction = {
      ...insertAction,
      id,
      createdAt: new Date(),
    };
    this.mcpActions.set(id, action);
    return action;
  }

  async updateMcpAction(id: string, updates: Partial<McpAction>): Promise<McpAction> {
    const action = this.mcpActions.get(id);
    if (!action) throw new Error("Action not found");
    
    const updatedAction = { ...action, ...updates };
    this.mcpActions.set(id, updatedAction);
    return updatedAction;
  }
}

export const storage = new MemStorage();
