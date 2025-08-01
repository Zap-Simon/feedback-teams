import { useState, useRef, useCallback } from "react";
import { Button } from "@/components/ui/button";
import { Camera, X, Edit3, Save, Undo } from "lucide-react";
import { Stage, Layer, Line } from "react-konva";
import Konva from "konva";

interface DrawingPath {
  tool: string;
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
}

interface EnhancedImageUploadProps {
  onImagesChange: (images: string[]) => void;
  maxImages?: number;
}

export function EnhancedImageUpload({ onImagesChange, maxImages = 5 }: EnhancedImageUploadProps) {
  const [images, setImages] = useState<ImageWithDrawing[]>([]);
  const [currentTool, setCurrentTool] = useState("pen");
  const [isDrawing, setIsDrawing] = useState(false);
  const stageRef = useRef<Konva.Stage>(null);
  const isDrawingRef = useRef(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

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
  }, [images.length, maxImages]);

  const removeImage = useCallback((id: string) => {
    setImages(prev => prev.filter(img => img.id !== id));
  }, []);

  const toggleEdit = useCallback((id: string) => {
    setImages(prev => prev.map(img => 
      img.id === id ? { ...img, isEditing: !img.isEditing } : img
    ));
  }, []);

  const saveDrawing = useCallback(async (id: string) => {
    const image = images.find(img => img.id === id);
    if (!image) return;

    // Create canvas with drawing
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    const img = new Image();
    
    img.onload = () => {
      canvas.width = img.width;
      canvas.height = img.height;
      
      // Draw original image
      ctx?.drawImage(img, 0, 0);
      
      // Draw annotations
      image.drawings.forEach(drawing => {
        if (!ctx) return;
        ctx.strokeStyle = drawing.color;
        ctx.lineWidth = drawing.strokeWidth;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        
        ctx.beginPath();
        for (let i = 0; i < drawing.points.length; i += 2) {
          if (i === 0) {
            ctx.moveTo(drawing.points[i], drawing.points[i + 1]);
          } else {
            ctx.lineTo(drawing.points[i], drawing.points[i + 1]);
          }
        }
        ctx.stroke();
      });
      
      // Convert to blob and upload
      canvas.toBlob(async (blob) => {
        if (blob) {
          try {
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
            
            // Update images state and notify parent
            setImages(prev => {
              const updated = prev.map(img => 
                img.id === id ? { ...img, isEditing: false } : img
              );
              const urls = updated.map(img => uploadURL); // This would need proper URL handling
              onImagesChange(urls);
              return updated;
            });
          } catch (error) {
            console.error('Upload failed:', error);
          }
        }
      }, 'image/jpeg', 0.9);
    };
    
    img.src = image.preview;
  }, [images, onImagesChange]);

  const handleMouseDown = useCallback((e: Konva.KonvaEventObject<MouseEvent>, imageId: string) => {
    if (!images.find(img => img.id === imageId)?.isEditing) return;
    
    isDrawingRef.current = true;
    const pos = e.target.getStage().getPointerPosition();
    const newPath: DrawingPath = {
      tool: currentTool,
      points: [pos.x, pos.y],
      color: '#ef4444',
      strokeWidth: 3
    };
    
    setImages(prev => prev.map(img =>
      img.id === imageId 
        ? { ...img, drawings: [...img.drawings, newPath] }
        : img
    ));
  }, [currentTool, images]);

  const handleMouseMove = useCallback((e: Konva.KonvaEventObject<MouseEvent>, imageId: string) => {
    if (!isDrawingRef.current) return;
    
    const stage = e.target.getStage();
    const point = stage.getPointerPosition();
    
    setImages(prev => prev.map(img => {
      if (img.id !== imageId) return img;
      
      const drawings = [...img.drawings];
      const lastDrawing = drawings[drawings.length - 1];
      lastDrawing.points = lastDrawing.points.concat([point.x, point.y]);
      
      return { ...img, drawings };
    }));
  }, []);

  const handleMouseUp = useCallback(() => {
    isDrawingRef.current = false;
  }, []);

  const clearDrawings = useCallback((id: string) => {
    setImages(prev => prev.map(img =>
      img.id === id ? { ...img, drawings: [] } : img
    ));
  }, []);

  return (
    <div className="space-y-4">
      {/* Upload Button */}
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
                  <Stage
                    ref={stageRef}
                    width={200}
                    height={128}
                    onMouseDown={(e) => handleMouseDown(e, image.id)}
                    onMousemove={(e) => handleMouseMove(e, image.id)}
                    onMouseup={handleMouseUp}
                    style={{ backgroundImage: `url(${image.preview})`, backgroundSize: 'cover' }}
                  >
                    <Layer>
                      {image.drawings.map((line, i) => (
                        <Line
                          key={i}
                          points={line.points}
                          stroke={line.color}
                          strokeWidth={line.strokeWidth}
                          tension={0.5}
                          lineCap="round"
                          lineJoin="round"
                        />
                      ))}
                    </Layer>
                  </Stage>
                  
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