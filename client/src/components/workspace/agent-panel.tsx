import { useState, useRef, useEffect } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { 
  Bot, 
  User, 
  Check, 
  Clock, 
  AlertCircle, 
  Paperclip, 
  Mic, 
  Send,
  Undo,
  History
} from "lucide-react";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { useMcp } from "@/hooks/use-mcp";
import type { ChatMessage } from "@shared/schema";

interface AgentPanelProps {
  projectId: string;
}

export default function AgentPanel({ projectId }: AgentPanelProps) {
  const [message, setMessage] = useState("");
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const { toast } = useToast();
  const mcp = useMcp(projectId);

  const { data: messages = [], isLoading } = useQuery({
    queryKey: ["/api/projects", projectId, "chat"],
    refetchInterval: 5000, // Poll for new messages
  });

  const { data: actions = [] } = useQuery({
    queryKey: ["/api/projects", projectId, "actions"],
    refetchInterval: 2000, // Poll for action updates
  });

  const sendMessageMutation = useMutation({
    mutationFn: async (content: string) => {
      // Send user message
      await apiRequest("POST", `/api/projects/${projectId}/chat`, {
        role: "user",
        content,
      });

      // Simulate AI response (in production, integrate with actual AI service)
      setTimeout(async () => {
        await apiRequest("POST", `/api/projects/${projectId}/chat`, {
          role: "assistant",
          content: "I'll help you with that. Let me analyze your request and create a plan.",
          metadata: { type: "plan", status: "pending" }
        });
      }, 1000);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/projects", projectId, "chat"] });
      setMessage("");
    },
    onError: (error) => {
      toast({
        title: "Failed to send message",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const handleSendMessage = () => {
    if (!message.trim()) return;
    sendMessageMutation.mutate(message);
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const formatTimestamp = (date: string) => {
    return new Date(date).toLocaleTimeString('en-US', {
      hour: 'numeric',
      minute: '2-digit',
      hour12: true
    });
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'completed':
        return <Check className="w-4 h-4 text-green-500" />;
      case 'pending':
        return <Clock className="w-4 h-4 text-yellow-500" />;
      case 'failed':
        return <AlertCircle className="w-4 h-4 text-red-500" />;
      default:
        return null;
    }
  };

  if (isLoading) {
    return (
      <div className="h-full flex items-center justify-center">
        <div className="text-center">
          <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-muted-foreground">Loading conversation...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="h-full flex flex-col">
      {/* Agent Status */}
      <div className="bg-card border-b border-border px-4 py-3 flex items-center justify-between">
        <div className="flex items-center space-x-3">
          <div className="flex items-center space-x-2">
            <div className="w-3 h-3 bg-green-500 rounded-full animate-pulse"></div>
            <span className="text-sm font-medium">Agent Active</span>
          </div>
          <div className="text-xs text-muted-foreground">GPT-5 • MCP Connected</div>
        </div>
        <div className="flex items-center space-x-2">
          <Button variant="secondary" size="sm" data-testid="rollback-changes">
            <Undo className="w-4 h-4 mr-1" />
            Rollback
          </Button>
          <Button variant="outline" size="sm" data-testid="view-changes">
            <History className="w-4 h-4 mr-1" />
            Changes
          </Button>
        </div>
      </div>

      {/* Chat Messages */}
      <div className="flex-1 overflow-y-auto px-4 py-4 space-y-4">
        {messages.length === 0 ? (
          <div className="text-center py-8">
            <Bot className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
            <h3 className="text-lg font-semibold mb-2">Start a conversation</h3>
            <p className="text-muted-foreground">
              Ask me to create, modify, or debug your project. I can help with HTML, CSS, and JavaScript.
            </p>
          </div>
        ) : (
          messages.map((msg: ChatMessage) => (
            <div key={msg.id} className="flex space-x-3" data-testid={`message-${msg.id}`}>
              <div className="w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0">
                {msg.role === 'user' ? (
                  <div className="w-8 h-8 bg-secondary rounded-full flex items-center justify-center">
                    <User className="w-4 h-4" />
                  </div>
                ) : (
                  <div className="w-8 h-8 bg-primary rounded-full flex items-center justify-center">
                    <Bot className="w-4 h-4 text-primary-foreground" />
                  </div>
                )}
              </div>
              <div className="flex-1 space-y-2">
                <Card className={`p-3 ${msg.role === 'user' ? 'bg-muted' : 'bg-card'}`}>
                  {msg.metadata?.type === 'plan' ? (
                    <div>
                      <div className="text-sm font-medium mb-2">📋 Plan: Create Your Project</div>
                      <div className="text-sm space-y-1 text-muted-foreground">
                        <div>• Analyze your requirements</div>
                        <div>• Create HTML structure</div>
                        <div>• Add CSS styling</div>
                        <div>• Implement JavaScript functionality</div>
                      </div>
                      {msg.metadata?.status === 'pending' && (
                        <div className="mt-3 flex space-x-2">
                          <Button size="sm" data-testid="approve-plan">Approve</Button>
                          <Button variant="secondary" size="sm" data-testid="modify-plan">
                            Modify
                          </Button>
                        </div>
                      )}
                    </div>
                  ) : (
                    <p className="text-sm">{msg.content}</p>
                  )}
                </Card>
                <div className="text-xs text-muted-foreground flex items-center space-x-2">
                  <span>{formatTimestamp(msg.createdAt)}</span>
                  {msg.metadata?.status && (
                    <div className="flex items-center space-x-1">
                      {getStatusIcon(msg.metadata.status)}
                      <span className="capitalize">{msg.metadata.status}</span>
                    </div>
                  )}
                </div>
              </div>
            </div>
          ))
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Agent Input */}
      <div className="bg-card border-t border-border p-4">
        <div className="relative">
          <Input
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            onKeyPress={handleKeyPress}
            placeholder="Make anything..."
            className="pr-24"
            disabled={sendMessageMutation.isPending}
            data-testid="agent-input"
          />
          <div className="absolute right-2 top-1/2 -translate-y-1/2 flex items-center space-x-1">
            <Button 
              variant="ghost" 
              size="icon"
              className="h-8 w-8"
              data-testid="attach-file"
            >
              <Paperclip className="w-4 h-4" />
            </Button>
            <Button 
              variant="ghost" 
              size="icon"
              className="h-8 w-8"
              data-testid="voice-input"
            >
              <Mic className="w-4 h-4" />
            </Button>
            <Button 
              onClick={handleSendMessage}
              disabled={!message.trim() || sendMessageMutation.isPending}
              size="icon"
              className="h-8 w-8"
              data-testid="send-message"
            >
              <Send className="w-4 h-4" />
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
