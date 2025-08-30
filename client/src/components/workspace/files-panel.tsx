import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { 
  Plus, 
  Folder,
  FileText,
  MoreVertical,
  Trash,
  Edit,
  Save
} from "lucide-react";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import CodeEditor from "@/components/ui/code-editor";
import type { ProjectFile } from "@shared/schema";

interface FilesPanelProps {
  projectId: string;
}

export default function FilesPanel({ projectId }: FilesPanelProps) {
  const [selectedFile, setSelectedFile] = useState<ProjectFile | null>(null);
  const [editingFile, setEditingFile] = useState<string | null>(null);
  const [newFileName, setNewFileName] = useState("");
  const [isCreatingFile, setIsCreatingFile] = useState(false);
  const { toast } = useToast();

  const { data: files = [], isLoading } = useQuery({
    queryKey: ["/api/projects", projectId, "files"],
  });

  const createFileMutation = useMutation({
    mutationFn: async (data: { path: string; language: string }) => {
      const response = await apiRequest("POST", `/api/projects/${projectId}/files`, {
        path: data.path,
        content: getDefaultContent(data.language),
        language: data.language,
      });
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/projects", projectId, "files"] });
      setIsCreatingFile(false);
      setNewFileName("");
      toast({
        title: "File created",
        description: "New file has been created successfully.",
      });
    },
    onError: (error) => {
      toast({
        title: "Failed to create file",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const updateFileMutation = useMutation({
    mutationFn: async (data: { fileId: string; content: string }) => {
      const response = await apiRequest("PUT", `/api/projects/${projectId}/files/${data.fileId}`, {
        content: data.content,
      });
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/projects", projectId, "files"] });
      toast({
        title: "File saved",
        description: "Your changes have been saved.",
      });
    },
    onError: (error) => {
      toast({
        title: "Failed to save file",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const deleteFileMutation = useMutation({
    mutationFn: async (fileId: string) => {
      await apiRequest("DELETE", `/api/projects/${projectId}/files/${fileId}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/projects", projectId, "files"] });
      setSelectedFile(null);
      toast({
        title: "File deleted",
        description: "The file has been deleted successfully.",
      });
    },
    onError: (error) => {
      toast({
        title: "Failed to delete file",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const getDefaultContent = (language: string) => {
    switch (language) {
      case 'html':
        return `<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>New Page</title>
</head>
<body>
    <h1>Hello World</h1>
</body>
</html>`;
      case 'css':
        return `/* Add your styles here */
body {
    font-family: system-ui, sans-serif;
    margin: 0;
    padding: 20px;
}`;
      case 'javascript':
        return `// Add your JavaScript code here
console.log('Hello, World!');`;
      default:
        return '';
    }
  };

  const getLanguageFromPath = (path: string) => {
    const extension = path.split('.').pop()?.toLowerCase();
    switch (extension) {
      case 'html':
        return 'html';
      case 'css':
        return 'css';
      case 'js':
        return 'javascript';
      default:
        return 'html';
    }
  };

  const getFileIcon = (language: string) => {
    switch (language) {
      case 'html':
        return '🌐';
      case 'css':
        return '🎨';
      case 'javascript':
        return '⚡';
      default:
        return '📄';
    }
  };

  const handleCreateFile = () => {
    if (!newFileName.trim()) return;
    
    const language = getLanguageFromPath(newFileName);
    createFileMutation.mutate({
      path: newFileName,
      language,
    });
  };

  const handleSaveFile = () => {
    if (!selectedFile) return;
    
    updateFileMutation.mutate({
      fileId: selectedFile.id,
      content: selectedFile.content,
    });
  };

  if (isLoading) {
    return (
      <div className="h-full flex items-center justify-center">
        <div className="text-center">
          <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-muted-foreground">Loading files...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="h-full flex">
      {/* File Explorer Sidebar */}
      <div className="w-64 bg-card border-r border-border flex flex-col">
        <div className="p-3 border-b border-border">
          <div className="flex items-center justify-between">
            <span className="font-medium text-sm">Files</span>
            <Button 
              variant="ghost" 
              size="icon"
              onClick={() => setIsCreatingFile(true)}
              title="New file"
              data-testid="new-file"
            >
              <Plus className="w-4 h-4" />
            </Button>
          </div>
        </div>
        
        <div className="flex-1 overflow-y-auto p-2">
          {isCreatingFile && (
            <div className="mb-2 p-2 border rounded">
              <Input
                value={newFileName}
                onChange={(e) => setNewFileName(e.target.value)}
                placeholder="filename.html"
                className="text-sm mb-2"
                onKeyPress={(e) => e.key === 'Enter' && handleCreateFile()}
                autoFocus
                data-testid="new-file-input"
              />
              <div className="flex space-x-1">
                <Button size="sm" onClick={handleCreateFile} data-testid="save-new-file">
                  Save
                </Button>
                <Button 
                  variant="outline" 
                  size="sm" 
                  onClick={() => {
                    setIsCreatingFile(false);
                    setNewFileName("");
                  }}
                  data-testid="cancel-new-file"
                >
                  Cancel
                </Button>
              </div>
            </div>
          )}
          
          <div className="space-y-1">
            {files.map((file: ProjectFile) => (
              <div
                key={file.id}
                className={`flex items-center space-x-2 p-2 rounded cursor-pointer hover:bg-muted group ${
                  selectedFile?.id === file.id ? 'bg-muted' : ''
                }`}
                onClick={() => setSelectedFile(file)}
                data-testid={`file-item-${file.path}`}
              >
                <span className="text-sm">{getFileIcon(file.language)}</span>
                <span className="text-sm flex-1">{file.path}</span>
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button 
                      variant="ghost" 
                      size="icon"
                      className="h-6 w-6 opacity-0 group-hover:opacity-100"
                      onClick={(e) => e.stopPropagation()}
                      data-testid={`file-menu-${file.path}`}
                    >
                      <MoreVertical className="w-3 h-3" />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end">
                    <DropdownMenuItem onClick={() => setEditingFile(file.id)}>
                      <Edit className="w-4 h-4 mr-2" />
                      Rename
                    </DropdownMenuItem>
                    <DropdownMenuItem 
                      onClick={() => deleteFileMutation.mutate(file.id)}
                      className="text-destructive"
                    >
                      <Trash className="w-4 h-4 mr-2" />
                      Delete
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Code Editor */}
      <div className="flex-1 flex flex-col">
        {selectedFile ? (
          <>
            {/* Editor Tabs */}
            <div className="bg-card border-b border-border flex items-center">
              <div className="flex items-center space-x-1 px-3 py-2 bg-background border-r border-border">
                <span className="text-sm">{getFileIcon(selectedFile.language)}</span>
                <span className="text-sm">{selectedFile.path}</span>
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-4 w-4 ml-2"
                  onClick={() => setSelectedFile(null)}
                  data-testid="close-file"
                >
                  ✕
                </Button>
              </div>
              <div className="flex-1"></div>
              <Button
                variant="ghost"
                size="sm"
                onClick={handleSaveFile}
                disabled={updateFileMutation.isPending}
                className="mr-2"
                data-testid="save-file"
              >
                <Save className="w-4 h-4 mr-1" />
                {updateFileMutation.isPending ? "Saving..." : "Save"}
              </Button>
            </div>

            {/* Editor Content */}
            <div className="flex-1 bg-background">
              <CodeEditor
                value={selectedFile.content}
                onChange={(value) => setSelectedFile({ ...selectedFile, content: value })}
                language={selectedFile.language}
                data-testid="code-editor"
              />
            </div>
          </>
        ) : (
          <div className="flex-1 flex items-center justify-center">
            <div className="text-center">
              <Folder className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
              <h3 className="text-lg font-semibold mb-2">No file selected</h3>
              <p className="text-muted-foreground">
                Select a file from the sidebar to start editing
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
