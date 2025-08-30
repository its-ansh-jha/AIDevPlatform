import { useParams, useLocation } from "wouter";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ArrowLeft, Share, MoreVertical, Eye, Bot, Folder, Terminal, RefreshCw, ExternalLink, Play } from "lucide-react";
import PreviewPanel from "@/components/workspace/preview-panel";
import AgentPanel from "@/components/workspace/agent-panel";
import FilesPanel from "@/components/workspace/files-panel";
import ConsolePanel from "@/components/workspace/console-panel";
import { useWorkspace } from "@/hooks/use-workspace";
import type { Project } from "@shared/schema";

export default function Workspace() {
  const { id } = useParams<{ id: string }>();
  const [, setLocation] = useLocation();
  const [activeTab, setActiveTab] = useState<'preview' | 'agent' | 'files' | 'console'>('preview');
  
  const { data: project, isLoading } = useQuery({
    queryKey: ["/api/projects", id],
    enabled: !!id,
  });

  const workspace = useWorkspace(id);

  if (isLoading) {
    return (
      <div className="workspace-panels flex items-center justify-center">
        <div className="text-center">
          <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-muted-foreground">Loading workspace...</p>
        </div>
      </div>
    );
  }

  if (!project) {
    return (
      <div className="workspace-panels flex items-center justify-center">
        <div className="text-center">
          <h2 className="text-xl font-semibold mb-2">Project not found</h2>
          <p className="text-muted-foreground mb-4">The project you're looking for doesn't exist.</p>
          <Button onClick={() => setLocation('/')}>
            Go Home
          </Button>
        </div>
      </div>
    );
  }

  const getProjectIcon = (project: Project) => {
    const name = project.name.toLowerCase();
    if (name.includes('shop') || name.includes('ecommerce') || name.includes('store')) {
      return '🛒';
    }
    if (name.includes('game')) {
      return '🎮';
    }
    return '🌐';
  };

  const tabs = [
    { id: 'preview', label: 'Preview', icon: Eye },
    { id: 'agent', label: 'Agent', icon: Bot, badge: workspace.unreadMessages },
    { id: 'files', label: 'Files', icon: Folder },
    { id: 'console', label: 'Console', icon: Terminal },
  ];

  return (
    <div className="workspace-panels">
      {/* Workspace Header */}
      <header className="bg-card border-b border-border px-4 py-3 flex items-center justify-between">
        <div className="flex items-center space-x-3">
          <Button 
            variant="ghost" 
            size="icon" 
            className="lg:hidden"
            onClick={() => setLocation('/')}
            data-testid="back-btn"
          >
            <ArrowLeft className="w-4 h-4" />
          </Button>
          <div className="flex items-center space-x-2">
            <div className="w-6 h-6 bg-gradient-to-br from-blue-400 to-purple-500 rounded flex items-center justify-center">
              <span className="text-white text-xs">{getProjectIcon(project)}</span>
            </div>
            <span className="font-semibold" data-testid="project-name">
              {project.name}
            </span>
          </div>
        </div>
        <div className="flex items-center space-x-2">
          <div className="hidden md:flex items-center space-x-1 text-sm text-muted-foreground">
            <div className="flex items-center space-x-1">
              <div className={`w-2 h-2 rounded-full ${project.isRunning ? 'bg-green-500' : 'bg-gray-400'}`}></div>
              <span>{project.isRunning ? 'Running' : 'Stopped'}</span>
            </div>
          </div>
          <Button variant="ghost" size="icon" data-testid="share-project">
            <Share className="w-4 h-4" />
          </Button>
          <Button variant="ghost" size="icon" data-testid="project-menu">
            <MoreVertical className="w-4 h-4" />
          </Button>
        </div>
      </header>

      {/* Workspace Tabs */}
      <div className="bg-card border-b border-border">
        <div className="workspace-tabs px-4 flex overflow-x-auto">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id as any)}
                className={`px-4 py-3 text-sm font-medium whitespace-nowrap flex items-center space-x-2 transition-colors ${
                  isActive 
                    ? 'tab-active border-b-2 border-primary text-primary' 
                    : 'text-muted-foreground hover:text-foreground'
                }`}
                data-testid={`tab-${tab.id}`}
              >
                <Icon className="w-4 h-4" />
                <span>{tab.label}</span>
                {tab.badge && tab.badge > 0 && (
                  <Badge variant="default" className="text-xs px-1.5 py-0.5">
                    {tab.badge}
                  </Badge>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Tab Content */}
      <div className="panel-content bg-background">
        {activeTab === 'preview' && <PreviewPanel projectId={id!} project={project} />}
        {activeTab === 'agent' && <AgentPanel projectId={id!} />}
        {activeTab === 'files' && <FilesPanel projectId={id!} />}
        {activeTab === 'console' && <ConsolePanel projectId={id!} />}
      </div>

      {/* Floating Run Button */}
      <Button 
        className="floating-run-btn w-12 h-12 rounded-full shadow-lg hover:shadow-xl transition-shadow"
        onClick={workspace.runProject}
        disabled={workspace.isRunning}
        data-testid="run-project"
      >
        <Play className="w-5 h-5" />
      </Button>
    </div>
  );
}
