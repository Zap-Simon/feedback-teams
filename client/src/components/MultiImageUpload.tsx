import { useState, useRef, useCallback } from "react";
import { Button } from "@/components/ui/button";
import { Camera, X } from "lucide-react";
import { ImageEditor } from "./ImageEditor";

interface ImageWithData {
  id: string;
  file: File;
  preview: string;
  savedUrl?: string; // Track the actual saved URL
  isEdited?: boolean; // Track if image has been edited
}

interface MultiImageUploadProps {
  onImagesChange: (urls: string[]) => void;
  maxImages?: number;
}

export function MultiImageUpload({ onImagesChange, maxImages = 5 }: MultiImageUploadProps) {
  const [images, setImages] = useState<ImageWithData[]>([]);
  const [editingImage, setEditingImage] = useState<ImageWithData | null>(null);
  const [longPressTimer, setLongPressTimer] = useState<NodeJS.Timeout | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleImageSelect = useCallback((event: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(event.target.files || []);
    
    files.forEach(file => {
      if (file.type.startsWith("image/") && images.length < maxImages) {
        const reader = new FileReader();
        reader.onload = (e) => {
          const newImage: ImageWithData = {
            id: Date.now().toString() + Math.random(),
            file,
            preview: e.target?.result as string,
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
  }, []);

  const handleLongPressStart = useCallback((image: ImageWithData) => {
    // Clear any existing timer
    if (longPressTimer) {
      clearTimeout(longPressTimer);
    }
    
    const timer = setTimeout(() => {
      setEditingImage(image);
      setLongPressTimer(null);
    }, 350); // Much more sensitive - 350ms
    setLongPressTimer(timer);
  }, [longPressTimer]);

  const handleLongPressEnd = useCallback(() => {
    if (longPressTimer) {
      clearTimeout(longPressTimer);
      setLongPressTimer(null);
    }
  }, [longPressTimer]);

  const handleSaveEditedImage = useCallback(async (editedBlob: Blob) => {
    try {
      // Get upload URL
      const response = await fetch('/api/objects/upload', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' }
      });
      const { uploadURL } = await response.json();
      
      // Upload the edited image
      await fetch(uploadURL, {
        method: 'PUT',
        body: editedBlob,
        headers: { 'Content-Type': editedBlob.type }
      });
      
      // Convert uploadURL to our object path
      const objectPath = uploadURL.replace('https://storage.googleapis.com', '').split('?')[0];
      const normalizedPath = `/objects${objectPath.split('/.private')[1]}`;
      
      // Replace the original image with the edited version
      if (editingImage) {
        console.log('Saving edited image:', {
          imageId: editingImage.id,
          normalizedPath,
          blobSize: editedBlob.size
        });
        
        // Create a new blob URL for the edited image
        const editedBlobUrl = URL.createObjectURL(editedBlob);
        
        // Replace the image entirely with the edited version
        setImages(prev => prev.map(img => 
          img.id === editingImage.id 
            ? { 
                ...img, 
                preview: editedBlobUrl,  // Use edited blob for immediate preview
                savedUrl: normalizedPath,  // Keep server URL for form submission
                isEdited: true  // Mark as edited
              }
            : img
        ));
        
        // For form submission, use the server URL
        const currentUrls = images.map(img => 
          img.id === editingImage.id ? normalizedPath : (img.savedUrl || img.preview)
        );
        console.log('Updated URLs for form:', currentUrls);
        onImagesChange(currentUrls);
      }
      
      setEditingImage(null);
    } catch (error) {
      console.error('Upload failed:', error);
    }
  }, [images, onImagesChange]);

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
              <div 
                className="w-full h-32 cursor-pointer relative select-none long-press-container"
                style={{ 
                  WebkitUserSelect: 'none',
                  userSelect: 'none',
                  WebkitTouchCallout: 'none',
                  WebkitTapHighlightColor: 'transparent'
                }}
                onMouseDown={(e) => {
                  e.preventDefault();
                  handleLongPressStart(image);
                }}
                onMouseUp={handleLongPressEnd}
                onMouseLeave={handleLongPressEnd}
                onTouchStart={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  handleLongPressStart(image);
                }}
                onTouchEnd={(e) => {
                  e.preventDefault();
                  handleLongPressEnd();
                }}
                onTouchCancel={(e) => {
                  e.preventDefault();
                  handleLongPressEnd();
                }}
                onContextMenu={(e) => e.preventDefault()}
              >
                <img
                  src={image.preview}
                  alt="Screenshot"
                  className="w-full h-full object-cover pointer-events-none select-none"
                  style={{ 
                    WebkitUserSelect: 'none',
                    userSelect: 'none',
                    WebkitTouchCallout: 'none'
                  }}
                  draggable={false}
                />
                {longPressTimer && (
                  <div className="absolute inset-0 bg-blue-500/20 flex items-center justify-center">
                    <div className="text-white text-xs font-medium bg-black/50 px-2 py-1 rounded">
                      Hold to edit...
                    </div>
                  </div>
                )}
              </div>
              <div className="absolute top-1 right-1 z-10">
                <Button
                  type="button"
                  size="sm"
                  variant="destructive"
                  onClick={(e) => {
                    e.stopPropagation();
                    removeImage(image.id);
                  }}
                  className="h-6 w-6 p-0"
                >
                  <X className="w-3 h-3" />
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Image Editor Modal */}
      {editingImage && (
        <ImageEditor
          isOpen={!!editingImage}
          onClose={() => setEditingImage(null)}
          imageSrc={editingImage.preview} // Always use preview (edited blob URL if edited, original if not)
          onSave={handleSaveEditedImage}
        />
      )}
    </div>
  );
}