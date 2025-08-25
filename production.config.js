// Production optimization configuration
const productionConfig = {
  // Bundle optimization settings
  build: {
    // Minimize bundle sizes through strategic chunking
    chunks: {
      vendor: ['react', 'react-dom'],
      ui: ['@radix-ui/react-dialog', '@radix-ui/react-dropdown-menu'],
      query: ['@tanstack/react-query'],
      canvas: ['html2canvas', 'konva', 'react-konva', 'fabric'],
      charts: ['recharts'],
      uppy: ['@uppy/core', '@uppy/dashboard']
    },
    
    // Tree shaking optimization
    treeShaking: true,
    minification: 'esbuild',
    
    // Code splitting thresholds
    chunkSizeLimit: 1000,
    
    // Remove development tools in production
    excludeFromBundle: [
      '@replit/vite-plugin-cartographer',
      '@replit/vite-plugin-runtime-error-modal'
    ]
  },
  
  // Performance optimizations
  performance: {
    // Lazy loading routes
    lazyRoutes: ['/admin', '/training', '/community'],
    
    // Critical path optimization
    criticalPath: ['/'],
    
    // Preload essential assets
    preload: ['fonts', 'critical-css'],
    
    // Image optimization
    images: {
      formats: ['webp', 'avif'],
      quality: 85,
      lazy: true
    }
  },
  
  // Memory optimization
  memory: {
    // PM2 configuration for production
    maxMemory: '150M',
    instances: 1,
    autorestart: true,
    
    // Garbage collection optimization
    nodeOptions: '--max-old-space-size=128'
  },
  
  // Caching strategy
  cache: {
    // Static assets caching (1 year)
    staticAssets: '31536000',
    
    // API responses caching
    apiResponses: '300', // 5 minutes
    
    // Bundle versioning for cache busting
    bundleVersioning: true
  }
};

module.exports = productionConfig;