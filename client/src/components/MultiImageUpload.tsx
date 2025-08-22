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
  originalUrl?: string; // Store original unedited image URL
  drawingsData?: any[]; // Store drawing data for re-editing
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

  const handleImageSelect = useCallback(async (event: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(event.target.files || []);
    
    for (const file of files) {
      if (file.type.startsWith("image/") && images.length < maxImages) {
        const reader = new FileReader();
        reader.onload = async (e) => {
          const previewUrl = e.target?.result as string;
          const newImage: ImageWithData = {
            id: Date.now().toString() + Math.random(),
            file,
            preview: previewUrl,
          };
          
          // Add image to state first for immediate UI feedback
          setImages(prev => [...prev, newImage]);
          
          // Upload to object storage in the background
          try {
            const formData = new FormData();
            formData.append('file', file);
            
            const uploadResponse = await fetch('/api/upload', {
              method: 'POST',
              body: formData,
            });
            
            if (uploadResponse.ok) {
              const uploadResult = await uploadResponse.json();
              const uploadedUrl = uploadResult.url;
              
              console.log('Image uploaded successfully:', uploadedUrl);
              
              // Update the image with the uploaded URL
              setImages(prev => {
                const updated = prev.map(img => 
                  img.id === newImage.id 
                    ? { ...img, preview: uploadedUrl, savedUrl: uploadedUrl }
                    : img
                );
                
                // Update the URLs for form submission using the updated state
                const updatedUrls = updated.map(img => img.savedUrl || img.preview).filter(Boolean);
                onImagesChange(updatedUrls);
                
                return updated;
              });
            } else {
              console.error('Failed to upload image:', await uploadResponse.text());
            }
          } catch (error) {
            console.error('Error uploading image:', error);
            // Keep the blob URL as fallback
          }
        };
        reader.readAsDataURL(file);
      }
    }
    
    // Reset file input
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  }, [images.length, maxImages, onImagesChange]);

  const removeImage = useCallback((id: string) => {
    setImages(prev => {
      const filteredImages = prev.filter(img => img.id !== id);
      // Update the URLs for form submission
      const updatedUrls = filteredImages.map(img => img.savedUrl || img.preview).filter(Boolean);
      onImagesChange(updatedUrls);
      return filteredImages;
    });
  }, [onImagesChange]);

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

  const handleSaveEditedImage = useCallback(async (editedBlob: Blob, drawingsData: any[]) => {
    if (!editingImage) return;
    
    console.log('Saving edited image - uploading to object storage...');
    
    try {
      // Upload edited image to object storage
      const formData = new FormData();
      const editedFile = new File([editedBlob], `edited-${editingImage.file.name}`, { type: editedBlob.type });
      formData.append('file', editedFile);
      
      const uploadResponse = await fetch('/api/upload', {
        method: 'POST',
        body: formData,
      });
      
      if (!uploadResponse.ok) {
        throw new Error('Failed to upload edited image');
      }
      
      const uploadResult = await uploadResponse.json();
      const uploadedUrl = uploadResult.url;
      
      console.log('Image uploaded successfully:', uploadedUrl);
      
      // Update the image with the uploaded URL
      setImages(prev => prev.map(img => 
        img.id === editingImage.id 
          ? { 
              ...img, 
              preview: uploadedUrl,  // Show uploaded version
              savedUrl: uploadedUrl, // Store the saved URL
              file: editedFile, // Replace file
              isEdited: true,
              originalUrl: img.originalUrl || img.preview, // Store original if not already stored
              drawingsData: drawingsData // Store drawings data for re-editing
            }
          : img
      ));
      
      // Update the URLs for form submission - use uploaded URLs
      const updatedUrls = images.map(img => 
        img.id === editingImage.id ? uploadedUrl : (img.savedUrl || img.preview)
      );
      
      console.log('Updated image URLs:', updatedUrls);
      onImagesChange(updatedUrls);
      
    } catch (error) {
      console.error('Failed to upload edited image:', error);
      // Fallback to blob URL for now
      const editedBlobUrl = URL.createObjectURL(editedBlob);
      
      setImages(prev => prev.map(img => 
        img.id === editingImage.id 
          ? { 
              ...img, 
              preview: editedBlobUrl,
              file: new File([editedBlob], `edited-${img.file.name}`, { type: editedBlob.type }),
              isEdited: true,
              originalUrl: img.originalUrl || img.preview,
              drawingsData: drawingsData
            }
          : img
      ));
      
      const currentUrls = images.map(img => 
        img.id === editingImage.id ? editedBlobUrl : img.preview
      );
      
      onImagesChange(currentUrls);
    }
    
    setEditingImage(null);
  }, [editingImage, images, onImagesChange]);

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
                onContextMenu={(e) => {
                  e.preventDefault();
                  // Right-click to edit on desktop
                  if (!('ontouchstart' in window)) {
                    setEditingImage(image);
                  }
                }}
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
          imageSrc={editingImage.originalUrl || editingImage.preview} // Use original if available, otherwise preview
          onSave={handleSaveEditedImage}
          initialDrawings={editingImage.drawingsData}
        />
      )}
    </div>
  );
}