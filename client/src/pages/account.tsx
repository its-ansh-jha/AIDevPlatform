import { useQuery } from "@tanstack/react-query";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { User, Settings, Trash2 } from "lucide-react";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { useState, useEffect } from "react";

export default function Account() {
  const [autoSave, setAutoSave] = useState(true);
  const [darkMode, setDarkMode] = useState(false);

  const { data: user } = useQuery({
    queryKey: ["/api/users/me"],
  });

  const { data: projects = [] } = useQuery({
    queryKey: ["/api/projects"],
  });

  useEffect(() => {
    // Check current theme
    const isDark = document.documentElement.hasAttribute('data-theme');
    setDarkMode(isDark);
  }, []);

  const handleDarkModeToggle = (checked: boolean) => {
    setDarkMode(checked);
    if ((window as any).toggleTheme) {
      (window as any).toggleTheme();
    }
  };

  const calculateUsage = () => {
    // Mock usage calculation
    const projectCount = projects.length;
    const tokensUsed = projectCount * 150000; // Rough estimate
    const tokenLimit = 5000000; // 5M tokens
    const usagePercentage = (tokensUsed / tokenLimit) * 100;
    
    return {
      projectsThisMonth: projectCount,
      tokensUsed: tokensUsed.toLocaleString(),
      tokenLimit: tokenLimit.toLocaleString(),
      usagePercentage: Math.min(usagePercentage, 100)
    };
  };

  const usage = calculateUsage();

  return (
    <div className="content-area">
      <header className="bg-card border-b border-border px-4 py-3">
        <h1 className="text-xl font-semibold">Account</h1>
      </header>

      <div className="flex-1 overflow-y-auto px-4 py-6 space-y-6">
        {/* Profile Section */}
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center space-x-4">
              <div className="w-16 h-16 bg-gradient-to-br from-blue-400 to-purple-500 rounded-full flex items-center justify-center">
                <span className="text-white text-xl font-bold" data-testid="user-initials">
                  {user?.firstName?.[0] || user?.username?.[0] || 'U'}
                  {user?.lastName?.[0] || user?.username?.[1] || ''}
                </span>
              </div>
              <div>
                <h2 className="text-lg font-semibold" data-testid="user-name">
                  {user?.firstName && user?.lastName 
                    ? `${user.firstName} ${user.lastName}`
                    : user?.username || 'Anonymous User'
                  }
                </h2>
                <p className="text-muted-foreground" data-testid="user-email">
                  {user?.email || 'No email provided'}
                </p>
                <p className="text-sm text-muted-foreground">
                  Joined {user?.createdAt ? new Date(user.createdAt).toLocaleDateString('en-US', { 
                    month: 'long', 
                    year: 'numeric' 
                  }) : 'Recently'}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Usage Stats */}
        <Card>
          <CardContent className="p-6">
            <h3 className="text-lg font-semibold mb-4">Usage This Month</h3>
            <div className="grid grid-cols-2 gap-4">
              <div className="text-center">
                <div className="text-2xl font-bold text-primary" data-testid="projects-count">
                  {usage.projectsThisMonth}
                </div>
                <div className="text-sm text-muted-foreground">Projects Created</div>
              </div>
              <div className="text-center">
                <div className="text-2xl font-bold text-primary" data-testid="tokens-used">
                  {usage.tokensUsed}
                </div>
                <div className="text-sm text-muted-foreground">Tokens Used</div>
              </div>
            </div>
            <div className="mt-4">
              <div className="flex justify-between text-sm mb-1">
                <span>Token Usage</span>
                <span data-testid="token-usage-ratio">
                  {usage.tokensUsed} / {usage.tokenLimit}
                </span>
              </div>
              <div className="w-full bg-muted rounded-full h-2">
                <div 
                  className="bg-primary h-2 rounded-full transition-all" 
                  style={{ width: `${usage.usagePercentage}%` }}
                  data-testid="usage-progress"
                ></div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Settings */}
        <div className="space-y-4">
          <h3 className="text-lg font-semibold">Settings</h3>
          
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <div className="font-medium">Dark Mode</div>
                  <div className="text-sm text-muted-foreground">Toggle dark theme</div>
                </div>
                <Switch 
                  checked={darkMode}
                  onCheckedChange={handleDarkModeToggle}
                  data-testid="dark-mode-toggle"
                />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <div className="font-medium">Auto-save</div>
                  <div className="text-sm text-muted-foreground">Automatically save changes</div>
                </div>
                <Switch 
                  checked={autoSave}
                  onCheckedChange={setAutoSave}
                  data-testid="auto-save-toggle"
                />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <div className="font-medium">
                    <Settings className="w-4 h-4 inline mr-2" />
                    Advanced Settings
                  </div>
                  <div className="text-sm text-muted-foreground">Configure MCP server and tools</div>
                </div>
                <Button variant="outline" size="sm" data-testid="advanced-settings">
                  Configure
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Danger Zone */}
        <Card className="border-destructive/20 bg-destructive/5">
          <CardContent className="p-4">
            <h4 className="font-semibold text-destructive mb-2 flex items-center">
              <Trash2 className="w-4 h-4 mr-2" />
              Danger Zone
            </h4>
            <p className="text-sm text-muted-foreground mb-4">
              These actions cannot be undone. Please be careful.
            </p>
            <AlertDialog>
              <AlertDialogTrigger asChild>
                <Button variant="destructive" size="sm" data-testid="delete-account">
                  Delete Account
                </Button>
              </AlertDialogTrigger>
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>Are you absolutely sure?</AlertDialogTitle>
                  <AlertDialogDescription>
                    This action cannot be undone. This will permanently delete your account
                    and remove all your projects, files, and data from our servers.
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel>Cancel</AlertDialogCancel>
                  <AlertDialogAction className="bg-destructive text-destructive-foreground hover:bg-destructive/90">
                    Yes, delete my account
                  </AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
