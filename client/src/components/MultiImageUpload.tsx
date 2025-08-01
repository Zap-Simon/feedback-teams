import { useState, useRef, useCallback } from "react";
import { Button } from "@/components/ui/button";
import { Camera, X, Edit3, Save, Undo } from "lucide-react";

interface DrawingPath {
  points: number[];
  color: string;
  strokeWidth: number;
}

interface ImageWithDrawing {
  id: string;
  file: File;
  preview: string;
  drawings: DrawingPath[];
  isEditing: boolean;
  canvas?: HTMLCanvasElement;
}

interface MultiImageUploadProps {
  onImagesChange: (urls: string[]) => void;
  maxImages?: number;
}

export function MultiImageUpload({ onImagesChange, maxImages = 5 }: MultiImageUploadProps) {
  const [images, setImages] = useState<ImageWithDrawing[]>([]);
  const [isDrawing, setIsDrawing] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const canvasRefs = useRef<Map<string, HTMLCanvasElement>>(new Map());

  const handleImageSelect = useCallback((event: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(event.target.files || []);
    
    files.forEach(file => {
      if (file.type.startsWith("image/") && images.length < maxImages) {
        const reader = new FileReader();
        reader.onload = (e) => {
          const newImage: ImageWithDrawing = {
            id: Date.now().toString() + Math.random(),
            file,
            preview: e.target?.result as string,
            drawings: [],
            isEditing: false
          };
          setImages(prev => [...prev, newImage]);
        };
        reader.readAsDataURL(file);
      }
    });
    
    // Reset file input
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  }, [images.length, maxImages]);

  const removeImage = useCallback((id: string) => {
    setImages(prev => prev.filter(img => img.id !== id));
    canvasRefs.current.delete(id);
  }, []);

  const toggleEdit = useCallback((id: string) => {
    setImages(prev => prev.map(img => 
      img.id === id ? { ...img, isEditing: !img.isEditing, drawings: [] } : img
    ));
  }, []);

  const setupCanvas = useCallback((canvas: HTMLCanvasElement, image: ImageWithDrawing) => {
    const ctx = canvas.getContext('2d');
    const img = new Image();
    
    img.onload = () => {
      canvas.width = img.width;
      canvas.height = img.height;
      ctx?.drawImage(img, 0, 0);
    };
    img.src = image.preview;
    
    canvasRefs.current.set(image.id, canvas);
  }, []);

  const startDrawing = useCallback((e: React.MouseEvent<HTMLCanvasElement>, imageId: string) => {
    const canvas = canvasRefs.current.get(imageId);
    if (!canvas) return;
    
    const rect = canvas.getBoundingClientRect();
    const x = (e.clientX - rect.left) * (canvas.width / rect.width);
    const y = (e.clientY - rect.top) * (canvas.height / rect.height);
    
    setIsDrawing(true);
    
    const newPath: DrawingPath = {
      points: [x, y],
      color: '#ef4444',
      strokeWidth: 3
    };
    
    setImages(prev => prev.map(img =>
      img.id === imageId 
        ? { ...img, drawings: [...img.drawings, newPath] }
        : img
    ));
  }, []);

  const draw = useCallback((e: React.MouseEvent<HTMLCanvasElement>, imageId: string) => {
    if (!isDrawing) return;
    
    const canvas = canvasRefs.current.get(imageId);
    if (!canvas) return;
    
    const rect = canvas.getBoundingClientRect();
    const x = (e.clientX - rect.left) * (canvas.width / rect.width);
    const y = (e.clientY - rect.top) * (canvas.height / rect.height);
    
    setImages(prev => prev.map(img => {
      if (img.id !== imageId) return img;
      
      const drawings = [...img.drawings];
      const lastDrawing = drawings[drawings.length - 1];
      if (lastDrawing) {
        lastDrawing.points.push(x, y);
      }
      
      // Draw on canvas
      const ctx = canvas.getContext('2d');
      if (ctx && lastDrawing) {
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
      
      return { ...img, drawings };
    }));
  }, [isDrawing]);

  const stopDrawing = useCallback(() => {
    setIsDrawing(false);
  }, []);

  const clearDrawings = useCallback((id: string) => {
    const canvas = canvasRefs.current.get(id);
    const image = images.find(img => img.id === id);
    
    if (canvas && image) {
      const ctx = canvas.getContext('2d');
      const img = new Image();
      
      img.onload = () => {
        ctx?.clearRect(0, 0, canvas.width, canvas.height);
        ctx?.drawImage(img, 0, 0);
      };
      img.src = image.preview;
    }
    
    setImages(prev => prev.map(img =>
      img.id === id ? { ...img, drawings: [] } : img
    ));
  }, [images]);

  const saveDrawing = useCallback(async (id: string) => {
    const canvas = canvasRefs.current.get(id);
    if (!canvas) return;

    try {
      // Convert canvas to blob
      canvas.toBlob(async (blob) => {
        if (!blob) return;
        
        // Get upload URL
        const response = await fetch('/api/objects/upload', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' }
        });
        const { uploadURL } = await response.json();
        
        // Upload image
        await fetch(uploadURL, {
          method: 'PUT',
          body: blob,
          headers: { 'Content-Type': blob.type }
        });
        
        // Convert uploadURL to our object path
        const objectPath = uploadURL.replace('https://storage.googleapis.com', '').split('?')[0];
        const normalizedPath = `/objects${objectPath.split('/.private')[1]}`;
        
        // Update state and notify parent
        setImages(prev => {
          const updated = prev.map(img => 
            img.id === id ? { ...img, isEditing: false } : img
          );
          
          // Collect all uploaded URLs
          const urls = updated.map(() => normalizedPath).filter(Boolean);
          onImagesChange(urls);
          return updated;
        });
      }, 'image/jpeg', 0.9);
    } catch (error) {
      console.error('Upload failed:', error);
    }
  }, [onImagesChange]);

  return (
    <div className="space-y-4">
      {/* upload Button */}
      <div className="flex items-center gap-2">
        <Button
          type="button"
          variant="outline"
          onClick={() => fileInputRef.current?.click()}
          disabled={images.length >= maxImages}
          className="flex-1"
        >
          <Camera className="w-4 h-4 mr-2" />
          Add Screenshot ({images.length}/{maxImages})
        </Button>
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          multiple
          onChange={handleImageSelect}
          className="hidden"
        />
      </div>

      {/* Images Grid */}
      {images.length > 0 && (
        <div className="grid grid-cols-2 gap-3">
          {images.map((image) => (
            <div key={image.id} className="relative bg-gray-50 rounded-lg overflow-hidden">
              {!image.isEditing ? (
                <>
                  <img
                    src={image.preview}
                    alt="Screenshot"
                    className="w-full h-32 object-cover"
                  />
                  <div className="absolute top-1 right-1 flex gap-1">
                    <Button
                      type="button"
                      size="sm"
                      variant="secondary"
                      onClick={() => toggleEdit(image.id)}
                      className="h-6 w-6 p-0"
                    >
                      <Edit3 className="w-3 h-3" />
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant="destructive"
                      onClick={() => removeImage(image.id)}
                      className="h-6 w-6 p-0"
                    >
                      <X className="w-3 h-3" />
                    </Button>
                  </div>
                </>
              ) : (
                <div className="relative">
                  <canvas
                    ref={(canvas) => canvas && setupCanvas(canvas, image)}
                    onMouseDown={(e) => startDrawing(e, image.id)}
                    onMouseMove={(e) => draw(e, image.id)}
                    onMouseUp={stopDrawing}
                    onMouseLeave={stopDrawing}
                    className="w-full h-32 cursor-crosshair border-2 border-primary"
                    style={{ maxWidth: '200px', maxHeight: '128px', objectFit: 'contain' }}
                  />
                  
                  {/* Drawing Tools */}
                  <div className="absolute bottom-1 left-1 right-1 flex gap-1 justify-center">
                    <Button
                      type="button"
                      size="sm"
                      variant="secondary"
                      onClick={() => clearDrawings(image.id)}
                      className="h-6 px-2"
                    >
                      <Undo className="w-3 h-3" />
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant="default"
                      onClick={() => saveDrawing(image.id)}
                      className="h-6 px-2"
                    >
                      <Save className="w-3 h-3" />
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() => toggleEdit(image.id)}
                      className="h-6 px-2"
                    >
                      <X className="w-3 h-3" />
                    </Button>
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}