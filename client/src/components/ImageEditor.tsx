import React, { useState, useRef, useCallback } from "react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { X, Undo, Save, Palette } from "lucide-react";
import { VisuallyHidden } from "@radix-ui/react-visually-hidden";

interface DrawingPath {
  points: number[];
  color: string;
  strokeWidth: number;
}

interface ImageEditorProps {
  isOpen: boolean;
  onClose: () => void;
  imageSrc: string;
  onSave: (editedImageBlob: Blob) => void;
}

export function ImageEditor({ isOpen, onClose, imageSrc, onSave }: ImageEditorProps) {
  const [drawings, setDrawings] = useState<DrawingPath[]>([]);
  const [isDrawing, setIsDrawing] = useState(false);
  const [currentColor, setCurrentColor] = useState("#ef4444");
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const imageRef = useRef<HTMLImageElement>(null);

  const colors = [
    "#ef4444", // Red
    "#3b82f6", // Blue
    "#10b981", // Green
    "#f59e0b", // Yellow
    "#8b5cf6", // Purple
    "#000000", // Black
  ];

  const setupCanvas = useCallback(() => {
    const canvas = canvasRef.current;
    const img = imageRef.current;
    if (!canvas || !img) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Get the actual container dimensions - use viewport dimensions for fullscreen
    const container = canvas.parentElement;
    if (!container) return;
    
    // For mobile fullscreen, use high-resolution canvas for better quality
    const viewportWidth = window.innerWidth;
    const viewportHeight = window.innerHeight;
    const pixelRatio = window.devicePixelRatio || 1;
    
    // Scale canvas for high DPI displays
    canvas.width = viewportWidth * pixelRatio;
    canvas.height = viewportHeight * pixelRatio;
    canvas.style.width = viewportWidth + 'px';
    canvas.style.height = viewportHeight + 'px';
    
    // Scale the context to match device pixel ratio
    ctx.scale(pixelRatio, pixelRatio);
    
    const imgAspect = img.width / img.height;
    const canvasAspect = viewportWidth / viewportHeight;
    
    let drawWidth, drawHeight, offsetX = 0, offsetY = 0;
    
    // Leave minimal space for floating UI (80px top, 100px bottom)
    const availableHeight = viewportHeight - 180;
    const availableWidth = viewportWidth - 20; // 10px margin on each side
    
    if (imgAspect > (availableWidth / availableHeight)) {
      // Image is wider - fit to available width
      drawWidth = availableWidth;
      drawHeight = drawWidth / imgAspect;
      offsetX = 10; // Minimal left margin
      offsetY = 80 + (availableHeight - drawHeight) / 2; // Center vertically in available space
    } else {
      // Image is taller - fit to available height
      drawHeight = availableHeight;
      drawWidth = drawHeight * imgAspect;
      offsetX = (viewportWidth - drawWidth) / 2; // Center horizontally
      offsetY = 80; // Minimal top margin for UI
    }
    
    // Clear and draw with proper aspect ratio on black background
    ctx.fillStyle = 'black';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    
    // Use high-quality image rendering
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(img, offsetX, offsetY, drawWidth, drawHeight);
  }, []);

  const startDrawing = useCallback((e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>) => {
    e.preventDefault();
    const canvas = canvasRef.current;
    if (!canvas) return;

    const rect = canvas.getBoundingClientRect();
    const clientX = 'touches' in e ? e.touches[0].clientX : e.clientX;
    const clientY = 'touches' in e ? e.touches[0].clientY : e.clientY;
    
    const x = clientX - rect.left;
    const y = clientY - rect.top;
    
    setIsDrawing(true);
    
    const newPath: DrawingPath = {
      points: [x, y],
      color: currentColor,
      strokeWidth: 4 // Thicker for mobile
    };
    
    setDrawings(prev => [...prev, newPath]);
  }, [currentColor]);

  const draw = useCallback((e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>) => {
    e.preventDefault();
    if (!isDrawing) return;
    
    const canvas = canvasRef.current;
    if (!canvas) return;
    
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    
    const rect = canvas.getBoundingClientRect();
    const clientX = 'touches' in e ? e.touches[0].clientX : e.clientX;
    const clientY = 'touches' in e ? e.touches[0].clientY : e.clientY;
    
    const x = clientX - rect.left;
    const y = clientY - rect.top;
    
    setDrawings(prev => {
      const newDrawings = [...prev];
      const lastDrawing = newDrawings[newDrawings.length - 1];
      if (lastDrawing) {
        lastDrawing.points.push(x, y);
        
        // Draw the line segment with better mobile optimization
        ctx.strokeStyle = lastDrawing.color;
        ctx.lineWidth = lastDrawing.strokeWidth;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.globalCompositeOperation = 'source-over';
        
        const points = lastDrawing.points;
        if (points.length >= 4) {
          ctx.beginPath();
          ctx.moveTo(points[points.length - 4], points[points.length - 3]);
          ctx.lineTo(points[points.length - 2], points[points.length - 1]);
          ctx.stroke();
        }
      }
      return newDrawings;
    });
  }, [isDrawing]);

  const stopDrawing = useCallback(() => {
    setIsDrawing(false);
  }, []);

  const clearDrawings = useCallback(() => {
    setDrawings([]);
    setupCanvas();
  }, [setupCanvas]);

  const redrawAllPaths = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Redraw all stored drawing paths
    drawings.forEach((path) => {
      if (path.points.length < 2) return;

      ctx.strokeStyle = path.color;
      ctx.lineWidth = path.strokeWidth;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.globalCompositeOperation = 'source-over';

      ctx.beginPath();
      for (let i = 0; i < path.points.length; i += 2) {
        const x = path.points[i];
        const y = path.points[i + 1];
        if (i === 0) {
          ctx.moveTo(x, y);
        } else {
          ctx.lineTo(x, y);
        }
      }
      ctx.stroke();
    });
  }, [drawings]);

  const handleSave = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    // First redraw the base image and all drawings
    setupCanvas();
    redrawAllPaths();

    // Small delay to ensure rendering is complete
    setTimeout(() => {
      canvas.toBlob((blob) => {
        if (blob) {
          onSave(blob);
          onClose();
        }
      }, 'image/jpeg', 0.9);
    }, 100);
  }, [onSave, onClose, setupCanvas, redrawAllPaths]);

  const setupCanvasWithDrawings = useCallback(() => {
    setupCanvas();
    // Redraw all existing paths after a short delay
    setTimeout(() => {
      const canvas = canvasRef.current;
      if (!canvas) return;

      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      // Redraw all stored drawing paths
      drawings.forEach((path) => {
        if (path.points.length < 2) return;

        ctx.strokeStyle = path.color;
        ctx.lineWidth = path.strokeWidth;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.globalCompositeOperation = 'source-over';

        ctx.beginPath();
        for (let i = 0; i < path.points.length; i += 2) {
          const x = path.points[i];
          const y = path.points[i + 1];
          if (i === 0) {
            ctx.moveTo(x, y);
          } else {
            ctx.lineTo(x, y);
          }
        }
        ctx.stroke();
      });
    }, 50);
  }, [setupCanvas, drawings]);

  const handleImageLoad = useCallback(() => {
    setupCanvasWithDrawings();
  }, [setupCanvasWithDrawings]);

  // Handle window resize for mobile orientation changes
  const handleResize = useCallback(() => {
    if (isOpen) {
      setupCanvasWithDrawings();
    }
  }, [isOpen, setupCanvasWithDrawings]);

  // Set up resize listener
  React.useEffect(() => {
    if (isOpen) {
      window.addEventListener('resize', handleResize);
      window.addEventListener('orientationchange', handleResize);
      return () => {
        window.removeEventListener('resize', handleResize);
        window.removeEventListener('orientationchange', handleResize);
      };
    }
  }, [isOpen, handleResize]);

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="fullscreen-editor-dialog bg-black">
        <VisuallyHidden>
          <DialogHeader>
            <DialogTitle>Image Editor</DialogTitle>
          </DialogHeader>
        </VisuallyHidden>
        {/* Full Screen Canvas */}
        <div className="relative w-full h-full">
          <img
            ref={imageRef}
            src={imageSrc}
            alt="Screenshot to edit"
            className="absolute inset-0 opacity-0 pointer-events-none"
            onLoad={handleImageLoad}
          />
          <canvas
            ref={canvasRef}
            onMouseDown={startDrawing}
            onMouseMove={draw}
            onMouseUp={stopDrawing}
            onMouseLeave={stopDrawing}
            onTouchStart={startDrawing}
            onTouchMove={draw}
            onTouchEnd={stopDrawing}
            className="w-full h-full cursor-crosshair touch-none"
            style={{ background: 'black' }}
          />

          {/* Floating Toolbar - Bottom */}
          <div className="absolute bottom-4 left-1/2 transform -translate-x-1/2 bg-white/90 backdrop-blur-sm rounded-full px-3 py-2 shadow-lg">
            <div className="flex items-center gap-3">
              {/* Color Palette */}
              {colors.map((color) => (
                <button
                  key={color}
                  onClick={() => setCurrentColor(color)}
                  className={`w-8 h-8 rounded-full border-2 transition-all ${
                    currentColor === color 
                      ? 'border-white scale-110 shadow-lg' 
                      : 'border-gray-300 hover:scale-105'
                  }`}
                  style={{ backgroundColor: color }}
                />
              ))}
            </div>
          </div>

          {/* Simplified Top Navigation - Compact */}
          <div className="absolute top-4 left-2 right-2 flex justify-between items-center pt-4">
            <Button
              variant="secondary"
              size="sm"
              onClick={clearDrawings}
              className="bg-white/90 backdrop-blur-sm hover:bg-white/95 h-10 px-4"
            >
              <Undo className="w-4 h-4 mr-1" />
              Clear
            </Button>
            
            <div className="flex gap-2">
              <Button
                variant="outline" 
                size="sm"
                onClick={onClose}
                className="bg-white/90 backdrop-blur-sm hover:bg-white/95 h-10 px-4"
              >
                <X className="w-4 h-4" />
              </Button>
              <Button
                size="sm"
                onClick={handleSave}
                className="bg-primary hover:bg-primary/90 h-10 px-4"
              >
                <Save className="w-4 h-4 mr-1" />
                Save
              </Button>
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}