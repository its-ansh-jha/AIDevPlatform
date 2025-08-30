import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { RefreshCw, ExternalLink, Globe } from "lucide-react";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import type { Project } from "@shared/schema";

interface PreviewPanelProps {
  projectId: string;
  project: Project;
}

export default function PreviewPanel({ projectId, project }: PreviewPanelProps) {
  const [refreshKey, setRefreshKey] = useState(0);
  const { toast } = useToast();

  const deployMutation = useMutation({
    mutationFn: async () => {
      // In a real implementation, this would deploy the project
      await new Promise(resolve => setTimeout(resolve, 2000));
      return { url: `https://deployed-${projectId}.app` };
    },
    onSuccess: (data) => {
      toast({
        title: "Project deployed!",
        description: `Your project is now live at ${data.url}`,
      });
    },
    onError: () => {
      toast({
        title: "Deployment failed",
        description: "There was an error deploying your project.",
        variant: "destructive",
      });
    },
  });

  const handleRefresh = () => {
    setRefreshKey(prev => prev + 1);
  };

  const handleOpenInNewTab = () => {
    const previewUrl = `/api/projects/${projectId}/preview`;
    window.open(previewUrl, '_blank');
  };

  return (
    <div className="h-full flex flex-col">
      {/* Preview Controls */}
      <div className="bg-card border-b border-border px-4 py-2 flex items-center space-x-3">
        <div className="flex items-center space-x-2">
          <Button 
            variant="ghost" 
            size="sm"
            onClick={handleRefresh}
            title="Refresh preview"
            data-testid="refresh-preview"
          >
            <RefreshCw className="w-4 h-4" />
          </Button>
          <Button 
            variant="ghost" 
            size="sm"
            onClick={handleOpenInNewTab}
            title="Open in new tab"
            data-testid="open-preview"
          >
            <ExternalLink className="w-4 h-4" />
          </Button>
        </div>
        <div className="flex-1 bg-muted rounded px-3 py-1.5 text-sm text-muted-foreground flex items-center">
          <Globe className="w-4 h-4 mr-2" />
          localhost:3000
        </div>
        <Button 
          onClick={() => deployMutation.mutate()}
          disabled={deployMutation.isPending}
          size="sm"
          data-testid="deploy-project"
        >
          {deployMutation.isPending ? "Deploying..." : "Deploy"}
        </Button>
      </div>
      
      {/* Preview Content */}
      <div className="flex-1 bg-white">
        <iframe 
          key={refreshKey}
          src={`/api/projects/${projectId}/preview`}
          className="w-full h-full border-0"
          title="Project Preview"
          data-testid="preview-iframe"
        />
      </div>
    </div>
  );
}
