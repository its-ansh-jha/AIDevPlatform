import { useLocation } from "wouter";
import { Home, FolderOpen, User, Plus } from "lucide-react";
import { cn } from "@/lib/utils";

export default function BottomNavigation() {
  const [location, setLocation] = useLocation();

  const navItems = [
    {
      id: 'projects',
      label: 'Apps',
      icon: FolderOpen,
      path: '/projects'
    },
    {
      id: 'home',
      label: 'Create',
      icon: Plus,
      path: '/'
    },
    {
      id: 'account',
      label: 'Account',
      icon: User,
      path: '/account'
    }
  ];

  const isActive = (path: string) => {
    if (path === '/') {
      return location === '/';
    }
    return location.startsWith(path);
  };

  return (
    <nav className="bottom-nav bg-card border-t border-border px-4 flex items-center justify-around">
      {navItems.map((item) => {
        const Icon = item.icon;
        const active = isActive(item.path);
        
        return (
          <button
            key={item.id}
            onClick={() => setLocation(item.path)}
            className={cn(
              "flex flex-col items-center py-2 px-3 transition-colors",
              active ? "text-primary" : "text-muted-foreground"
            )}
            data-testid={`nav-${item.id}`}
          >
            <Icon className="text-lg mb-1 w-6 h-6" />
            <span className="text-xs">{item.label}</span>
          </button>
        );
      })}
    </nav>
  );
}
