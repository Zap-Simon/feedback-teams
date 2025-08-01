import { useState, useRef, useCallback } from "react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { X, Undo, Save, Palette } from "lucide-react";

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

    // Full screen canvas setup with proper viewport handling
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
    
    const imgAspect = img.width / img.height;
    const screenAspect = canvas.width / canvas.height;
    
    let drawWidth, drawHeight, offsetX = 0, offsetY = 0;
    
    if (imgAspect > screenAspect) {
      // Image is wider - fit to width with padding for UI
      drawWidth = canvas.width * 0.9; // Leave 10% for UI margins
      drawHeight = drawWidth / imgAspect;
      offsetX = canvas.width * 0.05; // Center horizontally
      offsetY = (canvas.height - drawHeight) / 2;
    } else {
      // Image is taller - fit to height with padding for UI
      drawHeight = canvas.height * 0.8; // Leave 20% for floating UI
      drawWidth = drawHeight * imgAspect;
      offsetX = (canvas.width - drawWidth) / 2;
      offsetY = canvas.height * 0.1; // Top margin for UI
    }
    
    // Clear and draw with proper aspect ratio on black background
    ctx.fillStyle = 'black';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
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
    const canvas = canvasRef.current;
    const img = imageRef.current;
    if (canvas && img) {
      const ctx = canvas.getContext('2d');
      if (ctx) {
        // Redraw just the image without drawings
        canvas.width = window.innerWidth;
        canvas.height = window.innerHeight;
        
        const imgAspect = img.width / img.height;
        const screenAspect = canvas.width / canvas.height;
        
        let drawWidth, drawHeight, offsetX = 0, offsetY = 0;
        
        if (imgAspect > screenAspect) {
          drawWidth = canvas.width * 0.9;
          drawHeight = drawWidth / imgAspect;
          offsetX = canvas.width * 0.05;
          offsetY = (canvas.height - drawHeight) / 2;
        } else {
          drawHeight = canvas.height * 0.8;
          drawWidth = drawHeight * imgAspect;
          offsetX = (canvas.width - drawWidth) / 2;
          offsetY = canvas.height * 0.1;
        }
        
        ctx.fillStyle = 'black';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(img, offsetX, offsetY, drawWidth, drawHeight);
      }
    }
  }, []);

  const handleSave = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    canvas.toBlob((blob) => {
      if (blob) {
        onSave(blob);
        onClose();
      }
    }, 'image/jpeg', 0.9);
  }, [onSave, onClose]);

  const handleImageLoad = useCallback(() => {
    setupCanvas();
  }, [setupCanvas]);

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="fixed inset-0 w-full h-full max-w-none p-0 m-0 bg-black">
        {/* Full Screen Canvas */}
        <div className="relative w-full h-full flex flex-col">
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
            className="absolute inset-0 cursor-crosshair touch-none"
            style={{ 
              background: 'black',
              width: '100vw',
              height: '100vh'
            }}
          />

          {/* Floating Toolbar - Bottom */}
          <div className="absolute bottom-6 left-1/2 transform -translate-x-1/2 bg-white/90 backdrop-blur-sm rounded-full px-4 py-3 shadow-lg">
            <div className="flex items-center gap-3">
              {/* Color Palette */}
              {colors.map((color) => (
                <button
                  key={color}
                  onClick={() => setCurrentColor(color)}
                  className={`w-10 h-10 rounded-full border-3 transition-all ${
                    currentColor === color 
                      ? 'border-white scale-110 shadow-lg' 
                      : 'border-gray-300 hover:scale-105'
                  }`}
                  style={{ backgroundColor: color }}
                />
              ))}
            </div>
          </div>

          {/* Floating Action Buttons - Top */}
          <div className="absolute top-6 left-4 right-4 flex justify-between">
            <Button
              variant="secondary"
              size="lg"
              onClick={clearDrawings}
              className="bg-white/90 backdrop-blur-sm hover:bg-white/95"
            >
              <Undo className="w-5 h-5 mr-2" />
              Clear
            </Button>
            
            <div className="flex gap-2">
              <Button
                variant="outline" 
                size="lg"
                onClick={onClose}
                className="bg-white/90 backdrop-blur-sm hover:bg-white/95"
              >
                <X className="w-5 h-5 mr-2" />
                Cancel
              </Button>
              <Button
                size="lg"
                onClick={handleSave}
                className="bg-primary hover:bg-primary/90"
              >
                <Save className="w-5 h-5 mr-2" />
                Save
              </Button>
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}