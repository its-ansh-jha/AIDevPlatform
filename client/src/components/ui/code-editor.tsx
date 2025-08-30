import { useRef, useEffect } from 'react';
import { cn } from '@/lib/utils';

// Monaco Editor types
declare global {
  interface Window {
    monaco: any;
    MonacoEnvironment: any;
  }
}

interface CodeEditorProps {
  value: string;
  onChange: (value: string) => void;
  language: 'html' | 'css' | 'javascript';
  className?: string;
  'data-testid'?: string;
}

export default function CodeEditor({ 
  value, 
  onChange, 
  language, 
  className,
  'data-testid': testId 
}: CodeEditorProps) {
  const editorRef = useRef<HTMLDivElement>(null);
  const monacoRef = useRef<any>(null);
  const editorInstanceRef = useRef<any>(null);

  useEffect(() => {
    // Load Monaco Editor
    const loadMonaco = async () => {
      if (window.monaco) {
        initializeEditor();
        return;
      }

      // Configure Monaco Environment
      window.MonacoEnvironment = {
        getWorkerUrl: function (workerId: string, label: string) {
          return `data:text/javascript;charset=utf-8,${encodeURIComponent(`
            self.MonacoEnvironment = {
              baseUrl: 'https://cdn.jsdelivr.net/npm/monaco-editor@0.45.0/min/'
            };
            importScripts('https://cdn.jsdelivr.net/npm/monaco-editor@0.45.0/min/vs/base/worker/workerMain.js');`
          )}`;
        }
      };

      // Load Monaco from CDN
      const script = document.createElement('script');
      script.src = 'https://cdn.jsdelivr.net/npm/monaco-editor@0.45.0/min/vs/loader.js';
      script.onload = () => {
        window.require.config({ 
          paths: { vs: 'https://cdn.jsdelivr.net/npm/monaco-editor@0.45.0/min/vs' } 
        });
        window.require(['vs/editor/editor.main'], () => {
          monacoRef.current = window.monaco;
          initializeEditor();
        });
      };
      document.head.appendChild(script);
    };

    const initializeEditor = () => {
      if (!editorRef.current || !monacoRef.current || editorInstanceRef.current) return;

      // Configure themes
      monacoRef.current.editor.defineTheme('devai-light', {
        base: 'vs',
        inherit: true,
        rules: [
          { token: 'comment', foreground: '6a737d', fontStyle: 'italic' },
          { token: 'keyword', foreground: 'd73a49' },
          { token: 'string', foreground: '032f62' },
          { token: 'number', foreground: '005cc5' },
          { token: 'function', foreground: '6f42c1' },
        ],
        colors: {
          'editor.background': '#ffffff',
          'editor.foreground': '#24292e',
          'editorLineNumber.foreground': '#959da5',
          'editorCursor.foreground': '#044289',
        }
      });

      monacoRef.current.editor.defineTheme('devai-dark', {
        base: 'vs-dark',
        inherit: true,
        rules: [
          { token: 'comment', foreground: '8b949e', fontStyle: 'italic' },
          { token: 'keyword', foreground: 'ff7b72' },
          { token: 'string', foreground: 'a5d6ff' },
          { token: 'number', foreground: '79c0ff' },
          { token: 'function', foreground: 'd2a8ff' },
        ],
        colors: {
          'editor.background': '#0d1117',
          'editor.foreground': '#c9d1d9',
          'editorLineNumber.foreground': '#484f58',
          'editorCursor.foreground': '#58a6ff',
        }
      });

      // Create editor instance
      editorInstanceRef.current = monacoRef.current.editor.create(editorRef.current, {
        value,
        language: language === 'javascript' ? 'javascript' : language,
        theme: document.documentElement.hasAttribute('data-theme') ? 'devai-dark' : 'devai-light',
        fontFamily: 'JetBrains Mono, Consolas, monospace',
        fontSize: 14,
        lineHeight: 1.5,
        automaticLayout: true,
        minimap: { enabled: false },
        scrollBeyondLastLine: false,
        wordWrap: 'on',
        tabSize: 2,
        insertSpaces: true,
        folding: true,
        lineNumbers: 'on',
        glyphMargin: false,
        rulers: [],
        scrollbar: {
          vertical: 'auto',
          horizontal: 'auto',
          useShadows: false,
          verticalHasArrows: false,
          horizontalHasArrows: false,
        },
      });

      // Listen for changes
      editorInstanceRef.current.onDidChangeModelContent(() => {
        const currentValue = editorInstanceRef.current.getValue();
        onChange(currentValue);
      });

      // Listen for theme changes
      const observer = new MutationObserver(() => {
        const isDark = document.documentElement.hasAttribute('data-theme');
        monacoRef.current.editor.setTheme(isDark ? 'devai-dark' : 'devai-light');
      });
      observer.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
    };

    loadMonaco();

    return () => {
      if (editorInstanceRef.current) {
        editorInstanceRef.current.dispose();
        editorInstanceRef.current = null;
      }
    };
  }, []);

  useEffect(() => {
    if (editorInstanceRef.current && editorInstanceRef.current.getValue() !== value) {
      editorInstanceRef.current.setValue(value);
    }
  }, [value]);

  useEffect(() => {
    if (editorInstanceRef.current && monacoRef.current) {
      const model = editorInstanceRef.current.getModel();
      if (model) {
        const monacoLanguage = language === 'javascript' ? 'javascript' : language;
        monacoRef.current.editor.setModelLanguage(model, monacoLanguage);
      }
    }
  }, [language]);

  return (
    <div 
      ref={editorRef}
      className={cn("h-full w-full code-editor", className)}
      data-testid={testId}
    />
  );
}
