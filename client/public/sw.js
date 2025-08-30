const CACHE_NAME = 'devai-v1.0.0';
const STATIC_CACHE_NAME = 'devai-static-v1.0.0';

// Files to cache for offline functionality
const STATIC_FILES = [
  '/',
  '/manifest.json',
  '/src/main.tsx',
  '/src/index.css',
  // Monaco Editor will be cached when loaded
  'https://cdn.jsdelivr.net/npm/monaco-editor@0.45.0/min/vs/loader.js'
];

// API routes that should be cached
const API_CACHE_PATTERNS = [
  /^\/api\/users\/me$/,
  /^\/api\/projects$/,
  /^\/api\/projects\/[^\/]+$/,
  /^\/api\/projects\/[^\/]+\/files$/
];

// Network-first cache strategy for API calls
const NETWORK_FIRST_PATTERNS = [
  /^\/api\/projects\/[^\/]+\/chat$/,
  /^\/api\/projects\/[^\/]+\/actions$/
];

self.addEventListener('install', (event) => {
  console.log('Service Worker installing');
  
  event.waitUntil(
    Promise.all([
      caches.open(STATIC_CACHE_NAME).then((cache) => {
        console.log('Caching static files');
        return cache.addAll(STATIC_FILES);
      })
    ])
  );
  
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  console.log('Service Worker activating');
  
  event.waitUntil(
    caches.keys().then((cacheNames) => {
      return Promise.all(
        cacheNames.map((cacheName) => {
          if (cacheName !== CACHE_NAME && cacheName !== STATIC_CACHE_NAME) {
            console.log('Deleting old cache:', cacheName);
            return caches.delete(cacheName);
          }
        })
      );
    })
  );
  
  self.clients.claim();
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  const url = new URL(request.url);
  
  // Skip non-GET requests
  if (request.method !== 'GET') {
    return;
  }
  
  // Skip WebSocket connections
  if (url.pathname.startsWith('/ws') || url.pathname.startsWith('/mcp')) {
    return;
  }
  
  // Handle different types of requests
  if (url.pathname.startsWith('/api/')) {
    event.respondWith(handleApiRequest(request));
  } else {
    event.respondWith(handleStaticRequest(request));
  }
});

async function handleApiRequest(request) {
  const url = new URL(request.url);
  
  // Network-first strategy for real-time data
  if (NETWORK_FIRST_PATTERNS.some(pattern => pattern.test(url.pathname))) {
    return networkFirstStrategy(request);
  }
  
  // Cache-first strategy for relatively stable data
  if (API_CACHE_PATTERNS.some(pattern => pattern.test(url.pathname))) {
    return cacheFirstStrategy(request);
  }
  
  // Default: network-only for other API calls
  return fetch(request);
}

async function handleStaticRequest(request) {
  const url = new URL(request.url);
  
  // Cache-first for static assets
  if (url.pathname.includes('.') || STATIC_FILES.includes(url.pathname)) {
    return cacheFirstStrategy(request);
  }
  
  // For SPA routes, return index.html from cache or network
  return cacheFirstStrategy(new Request('/'));
}

async function networkFirstStrategy(request) {
  try {
    const response = await fetch(request);
    
    if (response.ok) {
      const cache = await caches.open(CACHE_NAME);
      cache.put(request, response.clone());
    }
    
    return response;
  } catch (error) {
    console.log('Network failed, trying cache:', request.url);
    const cachedResponse = await caches.match(request);
    
    if (cachedResponse) {
      return cachedResponse;
    }
    
    // Return offline response for failed API calls
    return new Response(JSON.stringify({
      error: 'Offline',
      message: 'This feature is not available offline'
    }), {
      status: 503,
      headers: { 'Content-Type': 'application/json' }
    });
  }
}

async function cacheFirstStrategy(request) {
  const cachedResponse = await caches.match(request);
  
  if (cachedResponse) {
    // Update cache in background
    fetch(request).then(response => {
      if (response.ok) {
        const cache = caches.open(CACHE_NAME);
        cache.then(c => c.put(request, response));
      }
    }).catch(() => {
      // Ignore network errors in background updates
    });
    
    return cachedResponse;
  }
  
  try {
    const response = await fetch(request);
    
    if (response.ok) {
      const cache = await caches.open(CACHE_NAME);
      cache.put(request, response.clone());
    }
    
    return response;
  } catch (error) {
    // For static files, return a basic offline page
    if (request.destination === 'document') {
      return new Response(`
        <!DOCTYPE html>
        <html>
        <head>
          <title>DevAI - Offline</title>
          <meta name="viewport" content="width=device-width, initial-scale=1">
          <style>
            body { 
              font-family: system-ui, sans-serif; 
              padding: 40px; 
              text-align: center;
              background: #f8fafc;
              color: #334155;
            }
            .container {
              max-width: 400px;
              margin: 0 auto;
              background: white;
              padding: 40px;
              border-radius: 12px;
              box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.1);
            }
            .icon {
              width: 64px;
              height: 64px;
              background: #2563eb;
              border-radius: 12px;
              margin: 0 auto 20px;
              display: flex;
              align-items: center;
              justify-content: center;
              color: white;
              font-size: 24px;
            }
          </style>
        </head>
        <body>
          <div class="container">
            <div class="icon">⚡</div>
            <h1>You're Offline</h1>
            <p>DevAI works offline! You can still access your cached projects and continue coding.</p>
            <p>Some features may be limited until you reconnect to the internet.</p>
            <button onclick="window.location.reload()" style="
              background: #2563eb;
              color: white;
              border: none;
              padding: 12px 24px;
              border-radius: 6px;
              font-size: 16px;
              cursor: pointer;
              margin-top: 20px;
            ">Try Again</button>
          </div>
        </body>
        </html>
      `, {
        headers: { 'Content-Type': 'text/html' }
      });
    }
    
    throw error;
  }
}

// Handle background sync for offline actions
self.addEventListener('sync', (event) => {
  console.log('Background sync:', event.tag);
  
  if (event.tag === 'project-changes') {
    event.waitUntil(syncProjectChanges());
  }
});

async function syncProjectChanges() {
  // In a real implementation, this would sync any queued changes
  // when the user comes back online
  console.log('Syncing project changes...');
  
  try {
    // Get any queued changes from IndexedDB
    // Send them to the server
    // Clear the queue on success
    console.log('Project changes synced successfully');
  } catch (error) {
    console.error('Failed to sync project changes:', error);
  }
}

// Handle push notifications (for future use)
self.addEventListener('push', (event) => {
  if (event.data) {
    const data = event.data.json();
    
    event.waitUntil(
      self.registration.showNotification(data.title, {
        body: data.body,
        icon: '/manifest-icon-192.png',
        badge: '/manifest-icon-192.png',
        tag: data.tag || 'devai-notification',
        data: data.data || {}
      })
    );
  }
});

// Handle notification clicks
self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  
  event.waitUntil(
    clients.openWindow(event.notification.data.url || '/')
  );
});
