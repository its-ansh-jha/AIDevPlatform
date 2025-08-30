import { useState, useEffect, useRef } from "react";
import { Button } from "@/components/ui/button";
import { Trash2, Play, Square } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

interface ConsolePanelProps {
  projectId: string;
}

interface LogEntry {
  id: string;
  timestamp: Date;
  level: 'info' | 'warn' | 'error' | 'success';
  message: string;
}

export default function ConsolePanel({ projectId }: ConsolePanelProps) {
  const [logs, setLogs] = useState<LogEntry[]>([]);
  const [isRunning, setIsRunning] = useState(false);
  const logsEndRef = useRef<HTMLDivElement>(null);
  const { toast } = useToast();

  useEffect(() => {
    // Initialize with welcome logs
    const initialLogs: LogEntry[] = [
      {
        id: '1',
        timestamp: new Date(),
        level: 'info',
        message: '[DevAI] Starting development environment...'
      },
      {
        id: '2',
        timestamp: new Date(Date.now() + 1000),
        level: 'success',
        message: '[DevAI] Server running on http://localhost:3000'
      },
      {
        id: '3',
        timestamp: new Date(Date.now() + 2000),
        level: 'info',
        message: '[DevAI] Ready for development'
      }
    ];
    setLogs(initialLogs);
    setIsRunning(true);
  }, []);

  useEffect(() => {
    logsEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [logs]);

  // Simulate console logs
  useEffect(() => {
    if (!isRunning) return;

    const interval = setInterval(() => {
      // Randomly add console logs to simulate activity
      if (Math.random() > 0.7) {
        const messages = [
          '[Hot Reload] File changed: styles.css',
          '[Compiler] No errors found',
          '[DevAI] Auto-save enabled',
          '[Browser] Page refreshed',
          '[DevAI] Watching for file changes...'
        ];
        
        const randomMessage = messages[Math.floor(Math.random() * messages.length)];
        addLog('info', randomMessage);
      }
    }, 10000);

    return () => clearInterval(interval);
  }, [isRunning]);

  const addLog = (level: LogEntry['level'], message: string) => {
    const newLog: LogEntry = {
      id: Date.now().toString(),
      timestamp: new Date(),
      level,
      message
    };
    setLogs(prev => [...prev, newLog]);
  };

  const clearLogs = () => {
    setLogs([]);
    toast({
      title: "Console cleared",
      description: "All log messages have been cleared.",
    });
  };

  const toggleServer = () => {
    if (isRunning) {
      setIsRunning(false);
      addLog('warn', '[DevAI] Development server stopped');
    } else {
      setIsRunning(true);
      addLog('success', '[DevAI] Development server started');
    }
  };

  const formatTimestamp = (date: Date) => {
    return date.toLocaleTimeString('en-US', {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: false
    });
  };

  const getLogColor = (level: LogEntry['level']) => {
    switch (level) {
      case 'info':
        return 'text-blue-400';
      case 'success':
        return 'text-green-400';
      case 'warn':
        return 'text-yellow-400';
      case 'error':
        return 'text-red-400';
      default:
        return 'text-gray-300';
    }
  };

  return (
    <div className="h-full flex flex-col">
      {/* Console Header */}
      <div className="bg-card border-b border-border px-4 py-2 flex items-center justify-between">
        <div className="flex items-center space-x-3">
          <span className="text-sm font-medium">Console</span>
          <div className="flex items-center space-x-1">
            <div className={`w-2 h-2 rounded-full ${isRunning ? 'bg-green-500' : 'bg-gray-400'}`}></div>
            <span className="text-xs text-muted-foreground">
              {isRunning ? 'Running' : 'Stopped'}
            </span>
          </div>
        </div>
        <div className="flex items-center space-x-2">
          <Button
            variant="ghost"
            size="icon"
            onClick={toggleServer}
            title={isRunning ? 'Stop server' : 'Start server'}
            data-testid="toggle-server"
          >
            {isRunning ? (
              <Square className="w-4 h-4" />
            ) : (
              <Play className="w-4 h-4" />
            )}
          </Button>
          <Button
            variant="ghost"
            size="icon"
            onClick={clearLogs}
            title="Clear console"
            data-testid="clear-console"
          >
            <Trash2 className="w-4 h-4" />
          </Button>
        </div>
      </div>

      {/* Console Output */}
      <div className="flex-1 bg-black text-green-400 font-mono text-sm p-4 overflow-y-auto">
        {logs.length === 0 ? (
          <div className="text-gray-500 text-center py-8">
            Console is empty. Run your project to see output.
          </div>
        ) : (
          <div className="space-y-1">
            {logs.map((log) => (
              <div 
                key={log.id} 
                className={`${getLogColor(log.level)}`}
                data-testid={`log-entry-${log.id}`}
              >
                <span className="text-gray-500">
                  [{formatTimestamp(log.timestamp)}]
                </span>{' '}
                {log.message}
              </div>
            ))}
            <div className="flex items-center mt-2">
              <span className="text-green-400">$</span>
              <span className="ml-2 bg-gray-800 text-white px-1 animate-pulse">|</span>
            </div>
          </div>
        )}
        <div ref={logsEndRef} />
      </div>
    </div>
  );
}
