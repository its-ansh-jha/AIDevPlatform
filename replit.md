# DevAI Platform

## Overview

DevAI Platform is a mobile-first Progressive Web Application (PWA) designed for AI-powered web development. The platform provides a complete development environment with project isolation, real-time collaboration, and offline capabilities. Users can create, edit, and preview HTML/CSS/JavaScript projects with AI assistance through GPT-5 integration and Model Context Protocol (MCP) support.

The application features a touch-optimized interface built with React, TypeScript, and Tailwind CSS, offering a native app-like experience on mobile devices while maintaining full functionality on desktop platforms.

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend Architecture
- **Framework**: React 18 with TypeScript for type safety and modern development
- **Styling**: Tailwind CSS with shadcn/ui component library for consistent, mobile-first design
- **Routing**: Wouter for lightweight client-side routing
- **State Management**: TanStack React Query for server state management and caching
- **Build Tool**: Vite for fast development and optimized production builds
- **Code Editor**: Monaco Editor integration for syntax highlighting and code editing

### Backend Architecture
- **Runtime**: Node.js with Express.js server framework
- **Language**: TypeScript with ES modules for modern JavaScript features
- **Database**: PostgreSQL with Drizzle ORM for type-safe database operations
- **Real-time Communication**: WebSocket integration for live updates and collaboration
- **MCP Integration**: Custom Model Context Protocol server for AI tool execution
- **Session Management**: Express sessions with PostgreSQL storage

### Mobile-First Design
- **PWA Features**: Service worker for offline functionality, web app manifest for installation
- **Responsive Layout**: Bottom navigation pattern optimized for mobile interaction
- **Touch Optimization**: Large touch targets and gesture-friendly interface
- **Performance**: Lazy loading, code splitting, and optimized assets for mobile networks

### Project Isolation
- **Sandboxed Environments**: Each project runs in isolated containers with secure file access
- **Version Control**: File-level tracking with creation and modification timestamps
- **Preview System**: Live preview with instant updates and real-time synchronization
- **Resource Management**: Memory and storage limits per project for security

### AI Integration
- **GPT-5 Integration**: Direct API integration for code generation and assistance
- **MCP Protocol**: Custom tool registry for file operations, web search, and code interpretation
- **Action Logging**: Complete audit trail of AI actions with metadata tracking
- **Context Management**: Project-aware AI with access to file structure and content

### Data Architecture
- **User Management**: User profiles with authentication and project ownership
- **Project Storage**: JSON-based file structure with metadata and settings
- **Chat System**: Conversational interface with role-based message handling
- **Action Tracking**: MCP action logging with execution context and results

## External Dependencies

### Database
- **PostgreSQL**: Primary database via Neon serverless platform
- **Drizzle ORM**: Type-safe database operations with schema migrations
- **Connection Pooling**: Optimized connection management for serverless environments

### UI Framework
- **Radix UI**: Accessible component primitives for complex UI interactions
- **shadcn/ui**: Pre-built component library with Tailwind CSS integration
- **Lucide Icons**: Consistent icon system throughout the application

### Development Tools
- **Monaco Editor**: VS Code editor engine for in-browser code editing
- **Vite**: Build tool with hot module replacement and optimized bundling
- **TypeScript**: Static type checking and enhanced developer experience

### AI Services
- **OpenAI GPT-5**: Language model integration for code generation and assistance
- **Model Context Protocol**: Custom protocol for AI tool integration and execution

### PWA Infrastructure
- **Service Worker**: Offline functionality and background synchronization
- **Web App Manifest**: Native app installation and behavior configuration
- **WebSocket**: Real-time communication for collaborative features

### Deployment
- **Node.js Runtime**: Server-side JavaScript execution environment
- **Express.js**: Web application framework for API and static file serving
- **ESBuild**: Fast bundling for production server builds