import React, { useState, useRef, useCallback } from "react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { X, Undo, Save, Palette } from "lucide-react";
import { VisuallyHidden } from "@radix-ui/react-visually-hidden";

interface DrawingPath {
  points: number[];
  color: string;
  strokeWidth: number;
  shape?: 'line' | 'arrow' | 'rectangle' | 'circle' | 'freehand';
  startPoint?: { x: number; y: number };
  endPoint?: { x: number; y: number };
  bounds?: { x: number; y: number; width: number; height: number };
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
  const [lastRecognizedShape, setLastRecognizedShape] = useState<string | null>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const imageRef = useRef<HTMLImageElement>(null);

  // Shape recognition functions
  const analyzeShape = useCallback((points: number[]): DrawingPath['shape'] => {
    if (points.length < 4) return 'freehand';
    
    const startX = points[0];
    const startY = points[1];
    const endX = points[points.length - 2];
    const endY = points[points.length - 1];
    
    // Calculate total distance and straight-line distance
    const straightDistance = Math.sqrt(Math.pow(endX - startX, 2) + Math.pow(endY - startY, 2));
    let pathDistance = 0;
    for (let i = 2; i < points.length; i += 2) {
      const dx = points[i] - points[i - 2];
      const dy = points[i + 1] - points[i - 1];
      pathDistance += Math.sqrt(dx * dx + dy * dy);
    }
    
    const straightness = straightDistance / pathDistance;
    
    // If it's mostly straight (> 0.85), check for arrow or line
    if (straightness > 0.85 && straightDistance > 30) {
      // Check if it ends with a sharp angle (potential arrow)
      if (points.length > 8) {
        const lastSegments = points.slice(-12); // Last 6 points
        if (lastSegments.length >= 8) {
          // Check for direction change at the end
          const angle1 = Math.atan2(lastSegments[3] - lastSegments[1], lastSegments[2] - lastSegments[0]);
          const angle2 = Math.atan2(lastSegments[7] - lastSegments[5], lastSegments[6] - lastSegments[4]);
          const angleDiff = Math.abs(angle1 - angle2);
          
          if (angleDiff > 0.5 && angleDiff < Math.PI - 0.5) {
            return 'arrow';
          }
        }
      }
      return 'line';
    }
    
    // Check for rectangle (closed shape with 4 corners)
    if (isClosedShape(points) && hasRoughly4Corners(points)) {
      return 'rectangle';
    }
    
    // Check for circle (closed, roughly circular)
    if (isClosedShape(points) && isRoughlyCircular(points)) {
      return 'circle';
    }
    
    return 'freehand';
  }, []);

  const isClosedShape = (points: number[]): boolean => {
    if (points.length < 8) return false;
    const startX = points[0];
    const startY = points[1];
    const endX = points[points.length - 2];
    const endY = points[points.length - 1];
    const distance = Math.sqrt(Math.pow(endX - startX, 2) + Math.pow(endY - startY, 2));
    return distance < 20; // Close to starting point
  };

  const hasRoughly4Corners = (points: number[]): boolean => {
    // Simplified corner detection - count significant direction changes
    let corners = 0;
    const threshold = 0.7; // Radians
    
    for (let i = 4; i < points.length - 4; i += 2) {
      const angle1 = Math.atan2(points[i + 1] - points[i - 1], points[i] - points[i - 2]);
      const angle2 = Math.atan2(points[i + 3] - points[i + 1], points[i + 2] - points[i]);
      const angleDiff = Math.abs(angle1 - angle2);
      
      if (angleDiff > threshold && angleDiff < Math.PI - threshold) {
        corners++;
      }
    }
    
    return corners >= 3 && corners <= 5; // Roughly 4 corners
  };

  const isRoughlyCircular = (points: number[]): boolean => {
    if (points.length < 16) return false;
    
    // Calculate center
    let centerX = 0, centerY = 0;
    for (let i = 0; i < points.length; i += 2) {
      centerX += points[i];
      centerY += points[i + 1];
    }
    centerX /= points.length / 2;
    centerY /= points.length / 2;
    
    // Calculate average radius and check variance
    let totalRadius = 0;
    for (let i = 0; i < points.length; i += 2) {
      const radius = Math.sqrt(Math.pow(points[i] - centerX, 2) + Math.pow(points[i + 1] - centerY, 2));
      totalRadius += radius;
    }
    const avgRadius = totalRadius / (points.length / 2);
    
    // Check how consistent the radius is
    let variance = 0;
    for (let i = 0; i < points.length; i += 2) {
      const radius = Math.sqrt(Math.pow(points[i] - centerX, 2) + Math.pow(points[i + 1] - centerY, 2));
      variance += Math.pow(radius - avgRadius, 2);
    }
    variance /= points.length / 2;
    
    const consistency = 1 - (Math.sqrt(variance) / avgRadius);
    return consistency > 0.7 && avgRadius > 15; // Reasonably circular and not too small
  };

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

  const drawSmartShape = useCallback((ctx: CanvasRenderingContext2D, path: DrawingPath) => {
    ctx.strokeStyle = path.color;
    ctx.lineWidth = path.strokeWidth;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.globalCompositeOperation = 'source-over';

    const startX = path.points[0];
    const startY = path.points[1];
    const endX = path.points[path.points.length - 2];
    const endY = path.points[path.points.length - 1];

    switch (path.shape) {
      case 'line':
        ctx.beginPath();
        ctx.moveTo(startX, startY);
        ctx.lineTo(endX, endY);
        ctx.stroke();
        break;

      case 'arrow':
        // Draw main line
        ctx.beginPath();
        ctx.moveTo(startX, startY);
        ctx.lineTo(endX, endY);
        ctx.stroke();
        
        // Draw arrowhead
        const angle = Math.atan2(endY - startY, endX - startX);
        const arrowLength = 20;
        const arrowAngle = Math.PI / 6;
        
        ctx.beginPath();
        ctx.moveTo(endX, endY);
        ctx.lineTo(
          endX - arrowLength * Math.cos(angle - arrowAngle),
          endY - arrowLength * Math.sin(angle - arrowAngle)
        );
        ctx.moveTo(endX, endY);
        ctx.lineTo(
          endX - arrowLength * Math.cos(angle + arrowAngle),
          endY - arrowLength * Math.sin(angle + arrowAngle)
        );
        ctx.stroke();
        break;

      case 'rectangle':
        const minX = Math.min(...path.points.filter((_, i) => i % 2 === 0));
        const maxX = Math.max(...path.points.filter((_, i) => i % 2 === 0));
        const minY = Math.min(...path.points.filter((_, i) => i % 2 === 1));
        const maxY = Math.max(...path.points.filter((_, i) => i % 2 === 1));
        
        ctx.beginPath();
        ctx.rect(minX, minY, maxX - minX, maxY - minY);
        ctx.stroke();
        break;

      case 'circle':
        // Calculate center and radius
        let centerX = 0, centerY = 0;
        for (let i = 0; i < path.points.length; i += 2) {
          centerX += path.points[i];
          centerY += path.points[i + 1];
        }
        centerX /= path.points.length / 2;
        centerY /= path.points.length / 2;
        
        let totalRadius = 0;
        for (let i = 0; i < path.points.length; i += 2) {
          const radius = Math.sqrt(Math.pow(path.points[i] - centerX, 2) + Math.pow(path.points[i + 1] - centerY, 2));
          totalRadius += radius;
        }
        const avgRadius = totalRadius / (path.points.length / 2);
        
        ctx.beginPath();
        ctx.arc(centerX, centerY, avgRadius, 0, 2 * Math.PI);
        ctx.stroke();
        break;

      default: // freehand
        if (path.points.length < 2) return;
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
        break;
    }
  }, []);

  const setupCanvasWithDrawings = useCallback(() => {
    setupCanvas();
    // Redraw all existing paths after a short delay using smart shapes
    setTimeout(() => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      
      // Redraw all stored drawing paths using smart shapes
      drawings.forEach((path) => {
        if (path.points.length < 2) return;
        drawSmartShape(ctx, path);
      });
    }, 50);
  }, [setupCanvas, drawings, drawSmartShape]);

  const stopDrawing = useCallback(() => {
    if (!isDrawing) return;
    
    setIsDrawing(false);
    
    // Analyze and optimize the last drawn path
    setDrawings(prev => {
      const newDrawings = [...prev];
      const lastDrawing = newDrawings[newDrawings.length - 1];
      
      if (lastDrawing && lastDrawing.points.length > 4) {
        // Analyze the shape
        const recognizedShape = analyzeShape(lastDrawing.points);
        lastDrawing.shape = recognizedShape;
        
        // Store helpful metadata for smart shapes
        if (recognizedShape !== 'freehand') {
          const startX = lastDrawing.points[0];
          const startY = lastDrawing.points[1];
          const endX = lastDrawing.points[lastDrawing.points.length - 2];
          const endY = lastDrawing.points[lastDrawing.points.length - 1];
          
          lastDrawing.startPoint = { x: startX, y: startY };
          lastDrawing.endPoint = { x: endX, y: endY };
          
          if (recognizedShape === 'rectangle') {
            const minX = Math.min(...lastDrawing.points.filter((_, i) => i % 2 === 0));
            const maxX = Math.max(...lastDrawing.points.filter((_, i) => i % 2 === 0));
            const minY = Math.min(...lastDrawing.points.filter((_, i) => i % 2 === 1));
            const maxY = Math.max(...lastDrawing.points.filter((_, i) => i % 2 === 1));
            lastDrawing.bounds = { x: minX, y: minY, width: maxX - minX, height: maxY - minY };
          }
          
          // Show shape recognition feedback
          setLastRecognizedShape(recognizedShape || null);
          setTimeout(() => setLastRecognizedShape(null), 2000);
          
          // Redraw the canvas with the smart shape
          setTimeout(() => {
            const canvas = canvasRef.current;
            if (!canvas) return;
            const ctx = canvas.getContext('2d');
            if (!ctx) return;
            
            // Clear and redraw everything
            setupCanvasWithDrawings();
          }, 10);
        }
      }
      
      return newDrawings;
    });
  }, [isDrawing, analyzeShape, setupCanvasWithDrawings]);

  const clearDrawings = useCallback(() => {
    setDrawings([]);
    setupCanvas();
  }, [setupCanvas]);

  const redrawAllPaths = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Redraw all stored drawing paths using smart shapes
    drawings.forEach((path) => {
      if (path.points.length < 2) return;
      drawSmartShape(ctx, path);
    });
  }, [drawings, drawSmartShape]);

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

          {/* Enhanced Floating Toolbar - Bottom */}
          <div className="absolute bottom-6 left-1/2 transform -translate-x-1/2 bg-black/60 backdrop-blur-md rounded-2xl px-4 py-3 shadow-2xl border border-white/10">
            <div className="flex items-center gap-4">
              {/* Drawing Tool Indicator */}
              <div className="text-white/70 text-xs font-medium tracking-wide">
                DRAW
              </div>
              
              {/* Color Palette */}
              <div className="flex items-center gap-2">
                {colors.map((color) => (
                  <button
                    key={color}
                    onClick={() => setCurrentColor(color)}
                    className={`w-9 h-9 rounded-full border-2 transition-all duration-200 ${
                      currentColor === color 
                        ? 'border-white scale-110 shadow-xl ring-2 ring-white/30' 
                        : 'border-white/30 hover:scale-105 hover:border-white/50'
                    }`}
                    style={{ backgroundColor: color }}
                  />
                ))}
              </div>
              
              {/* Smart shapes indicator */}
              <div className="text-white/50 text-xs font-medium border-l border-white/20 pl-4">
                AI SHAPES
              </div>
            </div>
          </div>

          {/* Enhanced Shape Recognition Feedback */}
          {lastRecognizedShape && lastRecognizedShape !== 'freehand' && (
            <div className="absolute top-1/3 left-1/2 transform -translate-x-1/2 -translate-y-1/2 bg-green-500/90 backdrop-blur-md text-white px-6 py-3 rounded-2xl shadow-2xl border border-green-400/30 animate-bounce">
              <div className="flex items-center space-x-3">
                <div className="w-3 h-3 bg-white rounded-full animate-pulse"></div>
                <span className="text-sm font-semibold tracking-wide">
                  {lastRecognizedShape === 'line' && '📏 Perfect Line Created!'}
                  {lastRecognizedShape === 'arrow' && '➡️ Smart Arrow Created!'}
                  {lastRecognizedShape === 'rectangle' && '⬜ Clean Rectangle Created!'}
                  {lastRecognizedShape === 'circle' && '⭕ Perfect Circle Created!'}
                </span>
              </div>
            </div>
          )}

          {/* Enhanced Top Navigation */}
          <div className="absolute top-0 left-0 right-0 bg-gradient-to-b from-black/70 via-black/30 to-transparent p-4 z-20">
            <div className="flex justify-between items-center">
              {/* Clear button - left side */}
              <Button
                variant="ghost"
                size="sm"
                onClick={clearDrawings}
                className="bg-white/10 hover:bg-white/20 text-white border border-white/20 backdrop-blur-md transition-all duration-200 h-10 px-4"
              >
                <Undo className="w-4 h-4 mr-2" />
                Clear
              </Button>

              {/* Center title */}
              <div className="text-white text-sm font-medium tracking-wide opacity-90">
                Image Editor
              </div>
              
              {/* Right side buttons */}
              <div className="flex gap-2">
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={onClose}
                  className="bg-red-500/20 hover:bg-red-500/40 text-white border border-red-400/30 backdrop-blur-md transition-all duration-200 h-10 px-3"
                >
                  <X className="w-4 h-4" />
                </Button>
                <Button
                  size="sm"
                  onClick={handleSave}
                  className="bg-blue-600/90 hover:bg-blue-500 text-white border border-blue-400/40 backdrop-blur-md shadow-lg transition-all duration-200 h-10 px-4 font-medium"
                >
                  <Save className="w-4 h-4 mr-2" />
                  Save
                </Button>
              </div>
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}