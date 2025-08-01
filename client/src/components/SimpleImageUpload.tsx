import { useState, useRef } from "react";
import { Camera, Upload, X } from "lucide-react";
import { Button } from "@/components/ui/button";


interface SimpleImageUploadProps {
  onImageSelect: (file: File) => void;
  onImageRemove: () => void;
  imageUrl?: string;
  className?: string;
}

export function SimpleImageUpload({ 
  onImageSelect, 
  onImageRemove, 
  imageUrl, 
  className 
}: SimpleImageUploadProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileSelect = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      // Validate file type
      if (!file.type.match(/^image\/(jpeg|jpg|png|webp|heic)$/i)) {
        alert("Please select a valid image file (JPG, PNG, WEBP, or HEIC)");
        return;
      }
      
      // Validate file size (5MB)
      if (file.size > 5242880) {
        alert("Image must be smaller than 5MB");
        return;
      }
      
      onImageSelect(file);
    }
  };

  const triggerFileSelect = () => {
    fileInputRef.current?.click();
  };

  return (
    <div className={className}>
      <input
        ref={fileInputRef}
        type="file"
        accept="image/jpeg,image/jpg,image/png,image/webp,image/heic"
        onChange={handleFileSelect}
        className="hidden"
      />
      
      {imageUrl ? (
        <div className="relative">
          <img 
            src={imageUrl} 
            alt="Selected image" 
            className="w-full h-32 object-cover rounded-lg border border-gray-200"
          />
          <Button
            type="button"
            variant="destructive"
            size="sm"
            onClick={onImageRemove}
            className="absolute top-2 right-2 h-6 w-6 p-0"
          >
            <X className="w-3 h-3" />
          </Button>
        </div>
      ) : (
        <Button
          type="button"
          variant="outline"
          onClick={triggerFileSelect}
          className="w-full h-20 border-2 border-dashed border-gray-300 hover:border-primary/50 bg-gray-50 hover:bg-primary/5 transition-all duration-200"
        >
          <div className="flex flex-col items-center space-y-2">
            <Camera className="w-6 h-6 text-gray-400" />
            <span className="text-sm text-gray-600">Add Photo</span>
          </div>
        </Button>
      )}
    </div>
  );
}