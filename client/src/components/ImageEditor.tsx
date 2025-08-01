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

    // Set canvas size to maintain aspect ratio
    const rect = canvas.getBoundingClientRect();
    const imgAspect = img.width / img.height;
    const canvasAspect = rect.width / rect.height;
    
    let drawWidth, drawHeight, offsetX = 0, offsetY = 0;
    
    if (imgAspect > canvasAspect) {
      // Image is wider - fit to width
      drawWidth = rect.width;
      drawHeight = rect.width / imgAspect;
      offsetY = (rect.height - drawHeight) / 2;
    } else {
      // Image is taller - fit to height
      drawHeight = rect.height;
      drawWidth = rect.height * imgAspect;
      offsetX = (rect.width - drawWidth) / 2;
    }
    
    canvas.width = rect.width * 2; // High DPI
    canvas.height = rect.height * 2;
    ctx.scale(2, 2);
    
    // Clear and draw with proper aspect ratio
    ctx.clearRect(0, 0, rect.width, rect.height);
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
      strokeWidth: 3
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
        
        // Draw the line segment
        ctx.strokeStyle = lastDrawing.color;
        ctx.lineWidth = lastDrawing.strokeWidth;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        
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
      <DialogContent className="max-w-lg mx-auto p-0 overflow-hidden">
        <DialogHeader className="p-4 pb-2">
          <DialogTitle className="text-lg font-semibold">Edit Screenshot</DialogTitle>
        </DialogHeader>
        
        <div className="p-4 pt-0">
          {/* Canvas Container */}
          <div className="relative mb-4 bg-gray-100 rounded-lg overflow-hidden flex items-center justify-center" style={{ height: '320px' }}>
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
              className="cursor-crosshair touch-none max-w-full max-h-full"
              style={{ height: '300px', width: 'auto' }}
            />
          </div>

          {/* Color Palette */}
          <div className="flex items-center justify-center gap-2 mb-4">
            <Palette className="w-4 h-4 text-gray-600" />
            {colors.map((color) => (
              <button
                key={color}
                onClick={() => setCurrentColor(color)}
                className={`w-8 h-8 rounded-full border-2 transition-transform ${
                  currentColor === color 
                    ? 'border-gray-800 scale-110' 
                    : 'border-gray-300 hover:scale-105'
                }`}
                style={{ backgroundColor: color }}
              />
            ))}
          </div>

          {/* Action Buttons */}
          <div className="flex gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={clearDrawings}
              className="flex-1"
            >
              <Undo className="w-4 h-4 mr-1" />
              Clear
            </Button>
            <Button
              variant="outline" 
              size="sm"
              onClick={onClose}
              className="flex-1"
            >
              <X className="w-4 h-4 mr-1" />
              Cancel
            </Button>
            <Button
              size="sm"
              onClick={handleSave}
              className="flex-1"
            >
              <Save className="w-4 h-4 mr-1" />
              Save
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}