import React, { useState, useRef, useCallback } from "react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { X, Undo, Save, Palette, Sparkles, Download, Move, Check, GraduationCap, Send, RefreshCw, RotateCw, RotateCcw } from "lucide-react";
import { VisuallyHidden } from "@radix-ui/react-visually-hidden";
import { useToast } from "@/hooks/use-toast";
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiRequest } from '@/lib/queryClient';
import html2canvas from 'html2canvas';

interface DrawingPath {
  points: number[];
  color: string;
  strokeWidth: number;
  shape?: 'line' | 'arrow' | 'double-arrow' | 'curved-arrow' | 'thick-arrow' | 'rectangle' | 'circle' | 'triangle' | 'diamond' | 'star' | 'heart' | 'pentagon' | 'hexagon' | 'freehand';
  startPoint?: { x: number; y: number };
  endPoint?: { x: number; y: number };
  bounds?: { x: number; y: number; width: number; height: number };
  originalFreehand?: DrawingPath; // Track original before smart conversion
  isSmartConverted?: boolean; // Flag for smart conversions
  rotation?: number; // Rotation angle in degrees
  arrowType?: 'single' | 'double' | 'curved' | 'thick'; // Different arrow styles
  grouped?: boolean; // Flag for shapes that should move as a group
}

interface ImageEditorProps {
  isOpen: boolean;
  onClose: () => void;
  imageSrc: string;
  onSave: (editedImageBlob: Blob, drawingsData: DrawingPath[]) => void;
  initialDrawings?: DrawingPath[];
}

export function ImageEditor({ isOpen, onClose, imageSrc, onSave, initialDrawings = [] }: ImageEditorProps) {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [drawings, setDrawings] = useState<DrawingPath[]>(initialDrawings);
  const [isDrawing, setIsDrawing] = useState(false);
  const [currentColor, setCurrentColor] = useState("#ef4444");
  const [lastRecognizedShape, setLastRecognizedShape] = useState<string | null>(null);
  const [showColorPicker, setShowColorPicker] = useState(false);
  const [smartMode, setSmartMode] = useState(true);
  const [selectedShapeIndex, setSelectedShapeIndex] = useState<number | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [moveMode, setMoveMode] = useState(false);
  const [dragStartPos, setDragStartPos] = useState<{ x: number; y: number } | null>(null);
  const [downloadState, setDownloadState] = useState<'idle' | 'downloading' | 'success'>('idle');
  const [showFlash, setShowFlash] = useState(false);
  const [trainingMode, setTrainingMode] = useState(false);
  const [pendingTraining, setPendingTraining] = useState<DrawingPath | null>(null);
  const [trainingShape, setTrainingShape] = useState<string>('');
  const [showTrainingDialog, setShowTrainingDialog] = useState(false);
  const [showTrainingBanner, setShowTrainingBanner] = useState(true);
  const [fixMode, setFixMode] = useState(false);
  const [showQuickCorrection, setShowQuickCorrection] = useState(false);
  const [previewRotation, setPreviewRotation] = useState(0);
  const [showRotationControls, setShowRotationControls] = useState(false);
  const [scale, setScale] = useState(1);
  const [panX, setPanX] = useState(0);
  const [panY, setPanY] = useState(0);
  const [isPanning, setIsPanning] = useState(false);
  const [lastPanPoint, setLastPanPoint] = useState({ x: 0, y: 0 });
  
  // Auto-hide training banner after 5 seconds
  React.useEffect(() => {
    if (trainingMode && showTrainingBanner) {
      const timer = setTimeout(() => {
        setShowTrainingBanner(false);
      }, 5000);
      return () => clearTimeout(timer);
    }
  }, [trainingMode, showTrainingBanner]);
  

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const imageRef = useRef<HTMLImageElement>(null);

  // Fetch learned thresholds for dynamic detection
  const { data: learnedThresholds } = useQuery({
    queryKey: ['/api/training/analysis/patterns'],
    staleTime: 5 * 60 * 1000, // Cache for 5 minutes
    refetchInterval: 10 * 60 * 1000, // Refetch every 10 minutes
  });

  // Training data mutation
  const submitTrainingMutation = useMutation({
    mutationFn: async (trainingData: any) => {
      const response = await fetch('/api/training/shapes', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(trainingData),
      });
      if (!response.ok) throw new Error('Failed to submit training data');
      return response.json();
    },
    onSuccess: () => {
      toast({
        title: "Training data saved!",
        description: "Thank you for helping improve shape detection",
      });
      setShowTrainingDialog(false);
      setPendingTraining(null);
      setTrainingShape('');
      // Refetch patterns to get updated thresholds
      queryClient.invalidateQueries({ queryKey: ['/api/training/analysis/patterns'] });
    },
    onError: () => {
      toast({
        title: "Error saving training data",
        description: "Please try again",
        variant: "destructive",
      });
    }
  });

  // Get dynamic thresholds with fallbacks to hardcoded values
  const getThresholds = useCallback(() => {
    const defaultThresholds = {
      straightness: { line: 0.90, arrow: 0.90 },
      angleDiff: { arrow: { min: 1.0, max: Math.PI - 1.0 }, curvedArrow: { min: 0.8, max: Math.PI - 0.8 } },
      aspectRatio: { circle: 2.5, rectangle: { min: 0.3, max: 4.0 } },
      thickness: { thickArrow: 15 },
      closureTolerance: 25,
      minSize: { rectangle: 40, circle: 25 }
    };

    if (!learnedThresholds || !learnedThresholds.aspectRatioRanges) return defaultThresholds;

    // Use learned data to adjust thresholds
    const learned = {
      straightness: {
        line: learnedThresholds.aspectRatioRanges.line?.avg ? Math.max(0.85, Math.min(0.95, learnedThresholds.aspectRatioRanges.line.avg / 10)) : defaultThresholds.straightness.line,
        arrow: learnedThresholds.aspectRatioRanges.arrow?.avg ? Math.max(0.85, Math.min(0.95, learnedThresholds.aspectRatioRanges.arrow.avg / 10)) : defaultThresholds.straightness.arrow
      },
      angleDiff: {
        arrow: {
          min: learnedThresholds.rotationPatterns?.arrow?.length > 5 ? 0.8 : defaultThresholds.angleDiff.arrow.min,
          max: learnedThresholds.rotationPatterns?.arrow?.length > 5 ? Math.PI - 0.8 : defaultThresholds.angleDiff.arrow.max
        },
        curvedArrow: defaultThresholds.angleDiff.curvedArrow
      },
      aspectRatio: {
        circle: learnedThresholds.aspectRatioRanges.circle?.max || defaultThresholds.aspectRatio.circle,
        rectangle: {
          min: learnedThresholds.aspectRatioRanges.rectangle?.min || defaultThresholds.aspectRatio.rectangle.min,
          max: learnedThresholds.aspectRatioRanges.rectangle?.max || defaultThresholds.aspectRatio.rectangle.max
        }
      },
      thickness: {
        thickArrow: learnedThresholds.aspectRatioRanges['thick-arrow']?.avg ? learnedThresholds.aspectRatioRanges['thick-arrow'].avg * 2 : defaultThresholds.thickness.thickArrow
      },
      closureTolerance: defaultThresholds.closureTolerance,
      minSize: defaultThresholds.minSize
    };

    return learned;
  }, [learnedThresholds]);

  // Enhanced shape recognition with dynamic thresholds
  const analyzeShape = useCallback((points: number[]): DrawingPath['shape'] => {
    const thresholds = getThresholds();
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
    
    // Use dynamic straightness threshold for line/arrow detection
    if (straightness > thresholds.straightness.arrow && straightDistance > 40) {
      // Enhanced arrow detection for different arrow types
      if (points.length > 12) {
        const lastSegments = points.slice(-16);
        const firstSegments = points.slice(0, 16);
        
        if (lastSegments.length >= 12) {
          // Check for sharp direction change at the very end (single arrow)
          const midAngle = Math.atan2(lastSegments[7] - lastSegments[1], lastSegments[6] - lastSegments[0]);
          const endAngle = Math.atan2(lastSegments[lastSegments.length-1] - lastSegments[lastSegments.length-5], lastSegments[lastSegments.length-2] - lastSegments[lastSegments.length-6]);
          const angleDiff = Math.abs(midAngle - endAngle);
          
          // Check for double arrow (hooks at both ends)
          if (firstSegments.length >= 12) {
            const startMidAngle = Math.atan2(firstSegments[7] - firstSegments[1], firstSegments[6] - firstSegments[0]);
            const startEndAngle = Math.atan2(firstSegments[firstSegments.length-1] - firstSegments[firstSegments.length-5], firstSegments[firstSegments.length-2] - firstSegments[firstSegments.length-6]);
            const startAngleDiff = Math.abs(startMidAngle - startEndAngle);
            
            if (angleDiff > thresholds.angleDiff.arrow.min && angleDiff < thresholds.angleDiff.arrow.max && 
                startAngleDiff > thresholds.angleDiff.arrow.min && startAngleDiff < thresholds.angleDiff.arrow.max) {
              return 'double-arrow';
            }
          }
          
          // Check for thick arrow (wider pattern)
          const thickness = calculatePathThickness(points);
          if (angleDiff > thresholds.angleDiff.arrow.min && angleDiff < thresholds.angleDiff.arrow.max) {
            return thickness > thresholds.thickness.thickArrow ? 'thick-arrow' : 'arrow';
          }
        }
      }
      return 'line';
    }
    
    // Check for curved arrow (curved line with hook at end)
    if (straightness < 0.80 && straightness > 0.60 && points.length > 16) {
      const lastSegments = points.slice(-12);
      if (lastSegments.length >= 8) {
        const midAngle = Math.atan2(lastSegments[5] - lastSegments[1], lastSegments[4] - lastSegments[0]);
        const endAngle = Math.atan2(lastSegments[lastSegments.length-1] - lastSegments[lastSegments.length-5], lastSegments[lastSegments.length-2] - lastSegments[lastSegments.length-6]);
        const angleDiff = Math.abs(midAngle - endAngle);
        
        if (angleDiff > thresholds.angleDiff.curvedArrow.min && angleDiff < thresholds.angleDiff.curvedArrow.max) {
          return 'curved-arrow';
        }
      }
    }
    
    // Check for circle first if it's clearly circular
    if (isRoughlyCircular(points, thresholds)) {
      return 'circle';
    }
    
    // Check for rectangle after circle (to prevent circles becoming rectangles)
    // But only if it's clearly NOT circular
    if (isClosedShape(points, thresholds) && hasRoughly4Corners(points, thresholds) && !isRoughlyCircular(points, thresholds)) {
      return 'rectangle';
    }
    
    // Check for custom shapes
    if (isRoughlyTriangle(points, thresholds)) return 'triangle';
    if (isRoughlyDiamond(points, thresholds)) return 'diamond';
    if (isRoughlyStar(points, thresholds)) return 'star';
    if (isRoughlyHeart(points, thresholds)) return 'heart';
    
    return 'freehand';
  }, [getThresholds]);

  // Helper function to calculate path thickness for thick arrow detection
  const calculatePathThickness = useCallback((points: number[]): number => {
    if (points.length < 8) return 0;
    
    let maxDistance = 0;
    const segments = Math.min(10, Math.floor(points.length / 4)); // Sample segments
    
    for (let i = 0; i < segments - 1; i++) {
      const idx1 = Math.floor((i / segments) * (points.length / 2)) * 2;
      const idx2 = Math.floor(((i + 1) / segments) * (points.length / 2)) * 2;
      
      if (idx2 < points.length - 1) {
        const dist = Math.sqrt(
          Math.pow(points[idx2] - points[idx1], 2) + 
          Math.pow(points[idx2 + 1] - points[idx1 + 1], 2)
        );
        maxDistance = Math.max(maxDistance, dist);
      }
    }
    
    return maxDistance;
  }, []);

  // Advanced line connection system
  const findNearbyLineEndpoints = useCallback((newLine: DrawingPath, existingDrawings: DrawingPath[]) => {
    const connectionThreshold = 25; // pixels
    const connections: { drawing: DrawingPath; endpoint: 'start' | 'end'; point: { x: number; y: number } }[] = [];
    
    const newStartX = newLine.points[0];
    const newStartY = newLine.points[1];
    const newEndX = newLine.points[newLine.points.length - 2];
    const newEndY = newLine.points[newLine.points.length - 1];
    
    existingDrawings.forEach((drawing) => {
      if (drawing.shape === 'line' || drawing.shape === 'arrow') {
        const existingStartX = drawing.points[0];
        const existingStartY = drawing.points[1];
        const existingEndX = drawing.points[drawing.points.length - 2];
        const existingEndY = drawing.points[drawing.points.length - 1];
        
        // Check all endpoint combinations
        const distanceToExistingStart = Math.sqrt(Math.pow(newStartX - existingStartX, 2) + Math.pow(newStartY - existingStartY, 2));
        const distanceToExistingEnd = Math.sqrt(Math.pow(newStartX - existingEndX, 2) + Math.pow(newStartY - existingEndY, 2));
        const distanceFromEndToExistingStart = Math.sqrt(Math.pow(newEndX - existingStartX, 2) + Math.pow(newEndY - existingStartY, 2));
        const distanceFromEndToExistingEnd = Math.sqrt(Math.pow(newEndX - existingEndX, 2) + Math.pow(newEndY - existingEndY, 2));
        
        if (distanceToExistingStart < connectionThreshold) {
          connections.push({ drawing, endpoint: 'start', point: { x: existingStartX, y: existingStartY } });
        }
        if (distanceToExistingEnd < connectionThreshold) {
          connections.push({ drawing, endpoint: 'end', point: { x: existingEndX, y: existingEndY } });
        }
        if (distanceFromEndToExistingStart < connectionThreshold) {
          connections.push({ drawing, endpoint: 'start', point: { x: existingStartX, y: existingStartY } });
        }
        if (distanceFromEndToExistingEnd < connectionThreshold) {
          connections.push({ drawing, endpoint: 'end', point: { x: existingEndX, y: existingEndY } });
        }
      }
    });
    
    return connections;
  }, []);



  const isClosedShape = (points: number[], thresholds: any): boolean => {
    if (points.length < 8) return false;
    const startX = points[0];
    const startY = points[1];
    const endX = points[points.length - 2];
    const endY = points[points.length - 1];
    const distance = Math.sqrt(Math.pow(endX - startX, 2) + Math.pow(endY - startY, 2));
    
    // For circles, be much more forgiving about closure
    // Calculate the approximate size of the shape to scale the tolerance
    const xCoords = points.filter((_, i) => i % 2 === 0);
    const yCoords = points.filter((_, i) => i % 2 === 1);
    const width = Math.max(...xCoords) - Math.min(...xCoords);
    const height = Math.max(...yCoords) - Math.min(...yCoords);
    const shapeSize = Math.max(width, height);
    
    // Use dynamic tolerance based on shape size - bigger shapes get more tolerance
    const tolerance = Math.max(thresholds.closureTolerance, shapeSize * 0.15); // At least threshold px, or 15% of shape size
    
    return distance < tolerance;
  };

  const hasRoughly4Corners = (points: number[], thresholds: any): boolean => {
    if (points.length < 12) return false;
    
    // Must be closed for rectangle detection
    if (!isClosedShape(points, thresholds)) return false;
    
    // Check if shape has roughly rectangular bounding box
    const xCoords = points.filter((_, i) => i % 2 === 0);
    const yCoords = points.filter((_, i) => i % 2 === 1);
    const minX = Math.min(...xCoords);
    const maxX = Math.max(...xCoords);
    const minY = Math.min(...yCoords);
    const maxY = Math.max(...yCoords);
    
    const width = maxX - minX;
    const height = maxY - minY;
    
    // Must have reasonable size for a rectangle
    if (width < thresholds.minSize.rectangle || height < thresholds.minSize.rectangle) return false;
    
    // MOBILE-FRIENDLY APPROACH: Detect straight lines better for finger/thumb drawing
    let straightSegments = 0;
    let sharpTurns = 0;
    let horizontalLines = 0;
    let verticalLines = 0;
    
    // Analyze in smaller chunks for mobile touch patterns
    for (let i = 4; i < points.length - 4; i += 2) {
      const windowSize = 6; // Smaller window for mobile analysis
      const startIdx = Math.max(0, i - windowSize);
      const endIdx = Math.min(points.length - 2, i + windowSize);
      
      if (endIdx - startIdx >= 4) {
        const segmentPoints = points.slice(startIdx, endIdx + 2);
        
        // Check if this segment is roughly horizontal or vertical
        const deltaX = Math.abs(segmentPoints[segmentPoints.length - 2] - segmentPoints[0]);
        const deltaY = Math.abs(segmentPoints[segmentPoints.length - 1] - segmentPoints[1]);
        
        // Mobile-friendly thresholds - more lenient for finger drawing
        if (deltaY < 20 && deltaX > 30) { // Horizontal line
          horizontalLines++;
          straightSegments++;
        } else if (deltaX < 20 && deltaY > 30) { // Vertical line  
          verticalLines++;
          straightSegments++;
        } else {
          // Check for diagonal straight line with mobile tolerance
          const lineLength = Math.sqrt(deltaX * deltaX + deltaY * deltaY);
          if (lineLength > 30) {
            let maxDeviation = 0;
            for (let j = 2; j < segmentPoints.length - 2; j += 2) {
              const expectedX = segmentPoints[0] + (deltaX * j) / (segmentPoints.length - 2);
              const expectedY = segmentPoints[1] + (deltaY * j) / (segmentPoints.length - 2);
              const actualX = segmentPoints[j];
              const actualY = segmentPoints[j + 1];
              const deviation = Math.sqrt(Math.pow(actualX - expectedX, 2) + Math.pow(actualY - expectedY, 2));
              maxDeviation = Math.max(maxDeviation, deviation);
            }
            
            if (maxDeviation < 12) { // More tolerant for mobile
              straightSegments++;
            }
          }
        }
      }
      
      // Check for corners with mobile-friendly detection
      if (i >= 6 && i < points.length - 6) {
        const angle1 = Math.atan2(points[i + 1] - points[i - 3], points[i] - points[i - 4]);
        const angle2 = Math.atan2(points[i + 5] - points[i + 1], points[i + 4] - points[i]);
        let angleDiff = Math.abs(angle1 - angle2);
        
        if (angleDiff > Math.PI) angleDiff = 2 * Math.PI - angleDiff;
        
        // More lenient corner detection for mobile (60° to 120°)
        if (angleDiff > 0.8 && angleDiff < 2.2) {
          sharpTurns++;
        }
      }
    }
    
    const straightRatio = straightSegments / Math.max(1, (points.length / 8));
    const hasGoodCorners = sharpTurns >= 3 && sharpTurns <= 6;
    const hasGoodLines = horizontalLines >= 1 && verticalLines >= 1; // At least one of each
    
    // ENHANCED rectangle criteria - detect both axis-aligned and rotated rectangles
    const hasAxisAlignedRect = hasGoodLines && horizontalLines >= 2 && verticalLines >= 2 && sharpTurns >= 3;
    
    // IMPROVED: Detect rotated rectangles using geometric properties
    const hasRotatedRect = (() => {
      if (sharpTurns < 3 || sharpTurns > 6) return false;
      
      // Use bounding box analysis for rotated rectangles
      const xCoords = points.filter((_, i) => i % 2 === 0);
      const yCoords = points.filter((_, i) => i % 2 === 1);
      const minX = Math.min(...xCoords);
      const maxX = Math.max(...xCoords);
      const minY = Math.min(...yCoords);
      const maxY = Math.max(...yCoords);
      
      const width = maxX - minX;
      const height = maxY - minY;
      const aspectRatio = Math.max(width, height) / Math.min(width, height);
      
      // For squares/rectangles, aspect ratio should be reasonable (not too elongated)
      if (aspectRatio > 3) return false;
      
      // Check if we have 4 distinct corner-like regions
      let cornerRegions = 0;
      const tolerance = Math.min(width, height) * 0.2; // 20% of smaller dimension
      
      // Check corners of bounding box for point clusters
      const corners = [
        { x: minX, y: minY }, // top-left
        { x: maxX, y: minY }, // top-right  
        { x: maxX, y: maxY }, // bottom-right
        { x: minX, y: maxY }  // bottom-left
      ];
      
      corners.forEach(corner => {
        let nearbyPoints = 0;
        for (let i = 0; i < points.length; i += 2) {
          const dist = Math.sqrt(Math.pow(points[i] - corner.x, 2) + Math.pow(points[i + 1] - corner.y, 2));
          if (dist < tolerance) {
            nearbyPoints++;
          }
        }
        if (nearbyPoints > 0) cornerRegions++;
      });
      
      // Should have points near at least 3 of the 4 corner regions for rotated rectangles
      return cornerRegions >= 3 && sharpTurns >= 3;
    })();
    
    return hasAxisAlignedRect || hasRotatedRect;
  };

  const isRoughlyCircular = (points: number[], thresholds: any): boolean => {
    if (points.length < 12) return false;
    
    // Must be closed shape to be a circle
    if (!isClosedShape(points, thresholds)) return false;
    
    // DETECT SMOOTH CURVES vs SHARP CORNERS
    let sharpTurns = 0;
    let smoothCurves = 0;
    
    for (let i = 8; i < points.length - 8; i += 4) { // Sample every 4th point for efficiency
      const prevX = points[i - 8];
      const prevY = points[i - 7];
      const currX = points[i];
      const currY = points[i + 1];
      const nextX = points[i + 8];
      const nextY = points[i + 9];
      
      // Calculate change in direction
      const angle1 = Math.atan2(currY - prevY, currX - prevX);
      const angle2 = Math.atan2(nextY - currY, nextX - currX);
      let angleDiff = Math.abs(angle1 - angle2);
      if (angleDiff > Math.PI) angleDiff = 2 * Math.PI - angleDiff;
      
      // Sharp corner detection (90° corners like rectangles)
      if (angleDiff > 1.2 && angleDiff < 2.0) { // ~70° to ~115°
        sharpTurns++;
      }
      // Smooth curve detection (gradual direction changes)
      else if (angleDiff > 0.1 && angleDiff < 0.8) { // ~6° to ~45°
        smoothCurves++;
      }
    }
    
    // Circles should have mostly smooth curves, very few sharp turns
    const smoothRatio = smoothCurves / Math.max(1, smoothCurves + sharpTurns);
    if (smoothRatio < 0.6 || sharpTurns > 2) return false; // Must be mostly smooth
    
    // Calculate bounding box for oval/ellipse support
    const xCoords = points.filter((_, i) => i % 2 === 0);
    const yCoords = points.filter((_, i) => i % 2 === 1);
    const minX = Math.min(...xCoords);
    const maxX = Math.max(...xCoords);
    const minY = Math.min(...yCoords);
    const maxY = Math.max(...yCoords);
    
    const width = maxX - minX;
    const height = maxY - minY;
    const centerX = (minX + maxX) / 2;
    const centerY = (minY + maxY) / 2;
    
    // SUPPORT OVALS/ELLIPSES - more lenient aspect ratio
    const aspectRatio = Math.max(width, height) / Math.min(width, height);
    if (aspectRatio > thresholds.aspectRatio.circle) return false; // Allow ovals, but not too elongated
    
    // Calculate expected radii for ellipse (different for width/height)
    const radiusX = width / 2;
    const radiusY = height / 2;
    if (Math.min(radiusX, radiusY) < thresholds.minSize.circle) return false; // Too small
    
    // Check if points follow elliptical pattern
    let pointsNearEllipse = 0;
    const tolerance = Math.max(radiusX, radiusY) * 0.35; // Generous tolerance
    
    for (let i = 0; i < points.length; i += 2) {
      const x = points[i] - centerX;
      const y = points[i + 1] - centerY;
      
      // Distance from ellipse edge (ellipse equation: x²/a² + y²/b² = 1)
      const ellipseValue = (x * x) / (radiusX * radiusX) + (y * y) / (radiusY * radiusY);
      const distanceFromEllipse = Math.abs(ellipseValue - 1) * Math.max(radiusX, radiusY);
      
      if (distanceFromEllipse < tolerance) {
        pointsNearEllipse++;
      }
    }
    
    const ellipseRatio = pointsNearEllipse / (points.length / 2);
    
    // Circle/oval if mostly smooth curves AND points follow elliptical pattern
    return smoothRatio >= 0.6 && ellipseRatio > 0.5 && sharpTurns <= 2;
  };

  // Custom shape detection functions
  const isRoughlyTriangle = useCallback((points: number[], thresholds: any): boolean => {
    if (points.length < 12) return false;
    if (!isClosedShape(points, thresholds)) return false;
    
    // Look for 3 sharp corners (angles around 60°, 90°, or 120°)
    let sharpCorners = 0;
    const tolerance = 0.8; // ~45° tolerance
    
    for (let i = 8; i < points.length - 8; i += 4) {
      const prevX = points[i - 8], prevY = points[i - 7];
      const currX = points[i], currY = points[i + 1];
      const nextX = points[i + 8], nextY = points[i + 9];
      
      const angle1 = Math.atan2(currY - prevY, currX - prevX);
      const angle2 = Math.atan2(nextY - currY, nextX - currX);
      let angleDiff = Math.abs(angle1 - angle2);
      if (angleDiff > Math.PI) angleDiff = 2 * Math.PI - angleDiff;
      
      if (angleDiff > tolerance && angleDiff < Math.PI - tolerance) {
        sharpCorners++;
      }
    }
    
    return sharpCorners >= 3 && sharpCorners <= 4; // Should have exactly 3 corners
  }, []);

  const isRoughlyDiamond = useCallback((points: number[], thresholds: any): boolean => {
    if (points.length < 12) return false;
    if (!isClosedShape(points, thresholds)) return false;
    
    // Diamond is essentially a rotated square - 4 corners at ~45° angles
    const xCoords = points.filter((_, i) => i % 2 === 0);
    const yCoords = points.filter((_, i) => i % 2 === 1);
    const centerX = (Math.min(...xCoords) + Math.max(...xCoords)) / 2;
    const centerY = (Math.min(...yCoords) + Math.max(...yCoords)) / 2;
    
    // Check if it's roughly diamond-oriented (corners at top, bottom, left, right)
    let hasTopPoint = false, hasBottomPoint = false, hasLeftPoint = false, hasRightPoint = false;
    const threshold = 20;
    
    for (let i = 0; i < points.length; i += 2) {
      const x = points[i], y = points[i + 1];
      if (Math.abs(x - centerX) < threshold && y < centerY - threshold) hasTopPoint = true;
      if (Math.abs(x - centerX) < threshold && y > centerY + threshold) hasBottomPoint = true;
      if (x < centerX - threshold && Math.abs(y - centerY) < threshold) hasLeftPoint = true;
      if (x > centerX + threshold && Math.abs(y - centerY) < threshold) hasRightPoint = true;
    }
    
    return hasTopPoint && hasBottomPoint && hasLeftPoint && hasRightPoint;
  }, []);

  const isRoughlyStar = useCallback((points: number[], thresholds: any): boolean => {
    if (points.length < 20) return false; // Stars need more points
    if (!isClosedShape(points, thresholds)) return false;
    
    // Stars have alternating peaks and valleys - look for this pattern
    const xCoords = points.filter((_, i) => i % 2 === 0);
    const yCoords = points.filter((_, i) => i % 2 === 1);
    const centerX = (Math.min(...xCoords) + Math.max(...xCoords)) / 2;
    const centerY = (Math.min(...yCoords) + Math.max(...yCoords)) / 2;
    
    // Calculate distances from center for each point
    const distances = [];
    for (let i = 0; i < points.length; i += 2) {
      const dist = Math.sqrt(Math.pow(points[i] - centerX, 2) + Math.pow(points[i + 1] - centerY, 2));
      distances.push(dist);
    }
    
    // Look for alternating high and low distances (peaks and valleys)
    let peaks = 0, valleys = 0;
    const avgDist = distances.reduce((a, b) => a + b, 0) / distances.length;
    
    for (let i = 1; i < distances.length - 1; i++) {
      if (distances[i] > distances[i-1] && distances[i] > distances[i+1] && distances[i] > avgDist * 1.2) {
        peaks++;
      }
      if (distances[i] < distances[i-1] && distances[i] < distances[i+1] && distances[i] < avgDist * 0.8) {
        valleys++;
      }
    }
    
    return peaks >= 3 && valleys >= 3; // At least 3 peaks and valleys for a star
  }, []);

  const isRoughlyHeart = useCallback((points: number[], thresholds: any): boolean => {
    if (points.length < 16) return false;
    if (!isClosedShape(points, thresholds)) return false;
    
    const xCoords = points.filter((_, i) => i % 2 === 0);
    const yCoords = points.filter((_, i) => i % 2 === 1);
    const minY = Math.min(...yCoords);
    const maxY = Math.max(...yCoords);
    const centerX = (Math.min(...xCoords) + Math.max(...xCoords)) / 2;
    
    // Hearts have a distinctive bottom point and two top lobes
    let hasBottomPoint = false;
    let hasTopLobes = false;
    
    // Check for bottom point (lowest Y value near center X)
    for (let i = 0; i < points.length; i += 2) {
      const x = points[i], y = points[i + 1];
      if (Math.abs(y - maxY) < 10 && Math.abs(x - centerX) < 30) {
        hasBottomPoint = true;
        break;
      }
    }
    
    // Check for two bumps/lobes in the top half
    const topHalfPoints = [];
    const bottomHalfY = minY + (maxY - minY) * 0.6;
    for (let i = 0; i < points.length; i += 2) {
      if (points[i + 1] < bottomHalfY) {
        topHalfPoints.push({ x: points[i], y: points[i + 1] });
      }
    }
    
    // Look for concave shape in top (heart's characteristic dip)
    if (topHalfPoints.length > 4) {
      const sortedByY = topHalfPoints.sort((a, b) => a.y - b.y);
      const topPoints = sortedByY.slice(0, Math.floor(sortedByY.length / 3));
      
      let leftLobe = false, rightLobe = false;
      topPoints.forEach(point => {
        if (point.x < centerX - 20) leftLobe = true;
        if (point.x > centerX + 20) rightLobe = true;
      });
      
      hasTopLobes = leftLobe && rightLobe;
    }
    
    return hasBottomPoint && hasTopLobes;
  }, []);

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
    
    // Get viewport dimensions for container sizing
    const viewportWidth = window.innerWidth;
    const viewportHeight = window.visualViewport ? window.visualViewport.height : window.innerHeight;
    const pixelRatio = window.devicePixelRatio || 1;
    
    // Calculate display size to fit image within viewport while preserving aspect ratio
    const imgAspect = img.width / img.height;
    const viewportAspect = viewportWidth / viewportHeight;
    
    let displayWidth, displayHeight;
    if (imgAspect > viewportAspect) {
      // Image is wider - fit to viewport width
      displayWidth = viewportWidth;
      displayHeight = displayWidth / imgAspect;
    } else {
      // Image is taller - fit to viewport height
      displayHeight = viewportHeight;
      displayWidth = displayHeight * imgAspect;
    }
    
    // Set canvas size to match display size (preserving aspect ratio)
    canvas.width = displayWidth * pixelRatio;
    canvas.height = displayHeight * pixelRatio;
    canvas.style.width = displayWidth + 'px';
    canvas.style.height = displayHeight + 'px';
    
    // Scale the context to match device pixel ratio
    ctx.scale(pixelRatio, pixelRatio);
    
    // Clear canvas with black background first
    ctx.fillStyle = 'black';
    ctx.fillRect(0, 0, displayWidth, displayHeight);
    
    // Draw the image to fill the entire canvas (no cropping, preserves aspect ratio)
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(img, 0, 0, displayWidth, displayHeight);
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
    


    // If in move mode, try to select a shape instead of drawing
    if (moveMode) {
      // Inline shape finding logic to avoid circular dependency
      let selectedIndex: number | null = null;
      const hitTolerance = 15;
      
      // Check from last drawn shape to first (top to bottom)
      for (let i = drawings.length - 1; i >= 0; i--) {
        const shape = drawings[i];
        
        // Check different shape types
        switch (shape.shape) {
          case 'line':
          case 'arrow':
            if (shape.startPoint && shape.endPoint) {
              // Distance from point to line segment using inline calculation
              const A = x - shape.startPoint.x;
              const B = y - shape.startPoint.y;
              const C = shape.endPoint.x - shape.startPoint.x;
              const D = shape.endPoint.y - shape.startPoint.y;
              
              const dot = A * C + B * D;
              const lenSq = C * C + D * D;
              let param = -1;
              
              if (lenSq !== 0) {
                param = dot / lenSq;
              }
              
              let xx, yy;
              if (param < 0) {
                xx = shape.startPoint.x;
                yy = shape.startPoint.y;
              } else if (param > 1) {
                xx = shape.endPoint.x;
                yy = shape.endPoint.y;
              } else {
                xx = shape.startPoint.x + param * C;
                yy = shape.startPoint.y + param * D;
              }
              
              const dx = x - xx;
              const dy = y - yy;
              const dist = Math.sqrt(dx * dx + dy * dy);
              
              if (dist <= hitTolerance) {
                selectedIndex = i;
                break;
              }
            }
            break;
            
          case 'rectangle':
            if (shape.bounds) {
              const { x: rectX, y: rectY, width, height } = shape.bounds;
              if (x >= rectX - hitTolerance && x <= rectX + width + hitTolerance &&
                  y >= rectY - hitTolerance && y <= rectY + height + hitTolerance) {
                selectedIndex = i;
                break;
              }
            }
            break;
            
          case 'circle':
            if (shape.bounds) {
              const centerX = shape.bounds.x + shape.bounds.width / 2;
              const centerY = shape.bounds.y + shape.bounds.height / 2;
              const radius = Math.max(shape.bounds.width, shape.bounds.height) / 2;
              const distance = Math.sqrt(Math.pow(x - centerX, 2) + Math.pow(y - centerY, 2));
              if (Math.abs(distance - radius) <= hitTolerance) {
                selectedIndex = i;
                break;
              }
            }
            break;
            
          default: // freehand
            // Check if point is near any part of the freehand path
            for (let j = 0; j < shape.points.length - 2; j += 2) {
              const dist = Math.sqrt(Math.pow(x - shape.points[j], 2) + Math.pow(y - shape.points[j + 1], 2));
              if (dist <= hitTolerance) {
                selectedIndex = i;
                break;
              }
            }
            break;
        }
        
        if (selectedIndex !== null) break;
      }
      
      setSelectedShapeIndex(selectedIndex);
      if (selectedIndex !== null) {
        setIsDragging(true);
        setDragStartPos({ x, y });
      }
      return;
    }
    
    setIsDrawing(true);
    
    const newPath: DrawingPath = {
      points: [x, y],
      color: currentColor,
      strokeWidth: 4 // Thicker for mobile
    };
    
    setDrawings(prev => [...prev, newPath]);
  }, [currentColor, moveMode, drawings]);

  const draw = useCallback((e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>) => {
    e.preventDefault();
    
    const canvas = canvasRef.current;
    if (!canvas) return;
    
    const rect = canvas.getBoundingClientRect();
    const clientX = 'touches' in e ? e.touches[0].clientX : e.clientX;
    const clientY = 'touches' in e ? e.touches[0].clientY : e.clientY;
    
    const x = clientX - rect.left;
    const y = clientY - rect.top;
    
    // Handle shape dragging in move mode
    if (moveMode && isDragging && selectedShapeIndex !== null) {
      const dx = x - (dragStartPos?.x || 0);
      const dy = y - (dragStartPos?.y || 0);
      
      setDrawings(prev => {
        const newDrawings = [...prev];
        const shape = newDrawings[selectedShapeIndex];
        if (shape) {
          // Update all points by the drag offset
          for (let i = 0; i < shape.points.length; i += 2) {
            shape.points[i] += dx;
            shape.points[i + 1] += dy;
          }
          
          // Update metadata if present
          if (shape.startPoint) {
            shape.startPoint.x += dx;
            shape.startPoint.y += dy;
          }
          if (shape.endPoint) {
            shape.endPoint.x += dx;
            shape.endPoint.y += dy;
          }
          if (shape.bounds) {
            shape.bounds.x += dx;
            shape.bounds.y += dy;
          }
        }
        return newDrawings;
      });
      
      setDragStartPos({ x, y });
      // Immediately redraw canvas to show movement without delay
      const canvas = canvasRef.current;
      if (canvas) {
        const ctx = canvas.getContext('2d');
        if (ctx) {
          // Clear and redraw everything immediately
          setupCanvas();
          // Immediate redraw without any setTimeout
          drawings.forEach((path, index) => {
            if (path.points.length < 2) return;
            const isSelected = moveMode && selectedShapeIndex === index;
            drawSmartShape(ctx, path, isSelected);
          });
        }
      }
      return;
    }
    
    // Regular drawing mode - don't draw if in move mode
    if (!isDrawing || moveMode) return;
    
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    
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
  }, [isDrawing, moveMode, isDragging, selectedShapeIndex, dragStartPos]);

  const drawSmartShape = useCallback((ctx: CanvasRenderingContext2D, path: DrawingPath, isSelected = false) => {
    ctx.strokeStyle = isSelected ? '#00ff00' : path.color; // Green if selected
    ctx.lineWidth = isSelected ? path.strokeWidth + 2 : path.strokeWidth; // Thicker if selected
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.globalCompositeOperation = 'source-over';

    const startX = path.points[0];
    const startY = path.points[1];
    const endX = path.points[path.points.length - 2];
    const endY = path.points[path.points.length - 1];
    
    // Handle rotation if specified
    const rotation = path.rotation || 0;
    const needsRotation = rotation !== 0 && path.shape !== 'circle' && path.shape !== 'freehand';
    
    if (needsRotation) {
      // Calculate center point for rotation
      const minX = Math.min(...path.points.filter((_, i) => i % 2 === 0));
      const maxX = Math.max(...path.points.filter((_, i) => i % 2 === 0));
      const minY = Math.min(...path.points.filter((_, i) => i % 2 === 1));
      const maxY = Math.max(...path.points.filter((_, i) => i % 2 === 1));
      const centerX = (minX + maxX) / 2;
      const centerY = (minY + maxY) / 2;
      
      ctx.save();
      ctx.translate(centerX, centerY);
      ctx.rotate((rotation * Math.PI) / 180);
      ctx.translate(-centerX, -centerY);
    }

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

      case 'double-arrow':
        // Draw main line
        ctx.beginPath();
        ctx.moveTo(startX, startY);
        ctx.lineTo(endX, endY);
        ctx.stroke();
        
        const doubleAngle = Math.atan2(endY - startY, endX - startX);
        const doubleArrowLength = 20;
        const doubleArrowAngle = Math.PI / 6;
        
        // Draw end arrowhead
        ctx.beginPath();
        ctx.moveTo(endX, endY);
        ctx.lineTo(
          endX - doubleArrowLength * Math.cos(doubleAngle - doubleArrowAngle),
          endY - doubleArrowLength * Math.sin(doubleAngle - doubleArrowAngle)
        );
        ctx.moveTo(endX, endY);
        ctx.lineTo(
          endX - doubleArrowLength * Math.cos(doubleAngle + doubleArrowAngle),
          endY - doubleArrowLength * Math.sin(doubleAngle + doubleArrowAngle)
        );
        
        // Draw start arrowhead (reversed direction)
        ctx.moveTo(startX, startY);
        ctx.lineTo(
          startX + doubleArrowLength * Math.cos(doubleAngle - doubleArrowAngle),
          startY + doubleArrowLength * Math.sin(doubleAngle - doubleArrowAngle)
        );
        ctx.moveTo(startX, startY);
        ctx.lineTo(
          startX + doubleArrowLength * Math.cos(doubleAngle + doubleArrowAngle),
          startY + doubleArrowLength * Math.sin(doubleAngle + doubleArrowAngle)
        );
        ctx.stroke();
        break;

      case 'thick-arrow':
        const thickAngle = Math.atan2(endY - startY, endX - startX);
        const thickArrowLength = 25;
        const thickArrowWidth = 15;
        const shaftWidth = 8;
        
        // Calculate arrow points for thick arrow
        const shaftEndX = endX - thickArrowLength * 0.6 * Math.cos(thickAngle);
        const shaftEndY = endY - thickArrowLength * 0.6 * Math.sin(thickAngle);
        
        // Draw thick shaft
        const originalLineWidth = ctx.lineWidth;
        ctx.lineWidth = shaftWidth;
        ctx.beginPath();
        ctx.moveTo(startX, startY);
        ctx.lineTo(shaftEndX, shaftEndY);
        ctx.stroke();
        ctx.lineWidth = originalLineWidth;
        
        // Draw thick arrowhead as filled triangle
        const originalFillStyle = ctx.fillStyle;
        ctx.fillStyle = ctx.strokeStyle;
        ctx.beginPath();
        ctx.moveTo(endX, endY);
        ctx.lineTo(
          shaftEndX - thickArrowWidth * Math.sin(thickAngle),
          shaftEndY + thickArrowWidth * Math.cos(thickAngle)
        );
        ctx.lineTo(
          shaftEndX + thickArrowWidth * Math.sin(thickAngle),
          shaftEndY - thickArrowWidth * Math.cos(thickAngle)
        );
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = originalFillStyle;
        break;

      case 'curved-arrow':
        if (path.points.length >= 4) {
          // Draw curved path using original points
          ctx.beginPath();
          ctx.moveTo(path.points[0], path.points[1]);
          
          // Use quadratic curves for smooth path
          for (let i = 2; i < path.points.length - 2; i += 2) {
            const xc = (path.points[i] + path.points[i + 2]) / 2;
            const yc = (path.points[i + 1] + path.points[i + 3]) / 2;
            ctx.quadraticCurveTo(path.points[i], path.points[i + 1], xc, yc);
          }
          ctx.stroke();
          
          // Add arrowhead at the end
          if (path.points.length >= 8) {
            const curvedEndX = path.points[path.points.length - 2];
            const curvedEndY = path.points[path.points.length - 1];
            const curvedPrevX = path.points[path.points.length - 4];
            const curvedPrevY = path.points[path.points.length - 3];
            
            const curvedAngle = Math.atan2(curvedEndY - curvedPrevY, curvedEndX - curvedPrevX);
            const curvedArrowLength = 15;
            const curvedArrowAngle = Math.PI / 6;
            
            ctx.beginPath();
            ctx.moveTo(curvedEndX, curvedEndY);
            ctx.lineTo(
              curvedEndX - curvedArrowLength * Math.cos(curvedAngle - curvedArrowAngle),
              curvedEndY - curvedArrowLength * Math.sin(curvedAngle - curvedArrowAngle)
            );
            ctx.moveTo(curvedEndX, curvedEndY);
            ctx.lineTo(
              curvedEndX - curvedArrowLength * Math.cos(curvedAngle + curvedArrowAngle),
              curvedEndY - curvedArrowLength * Math.sin(curvedAngle + curvedArrowAngle)
            );
            ctx.stroke();
          }
        }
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

      case 'triangle':
        if (path.points.length >= 6) {
          ctx.beginPath();
          ctx.moveTo(path.points[0], path.points[1]);
          for (let i = 2; i < path.points.length; i += 2) {
            ctx.lineTo(path.points[i], path.points[i + 1]);
          }
          ctx.closePath();
          ctx.stroke();
        }
        break;

      case 'diamond':
        const xCoords = path.points.filter((_, i) => i % 2 === 0);
        const yCoords = path.points.filter((_, i) => i % 2 === 1);
        const diamondCenterX = (Math.min(...xCoords) + Math.max(...xCoords)) / 2;
        const diamondCenterY = (Math.min(...yCoords) + Math.max(...yCoords)) / 2;
        const diamondWidth = Math.max(...xCoords) - Math.min(...xCoords);
        const diamondHeight = Math.max(...yCoords) - Math.min(...yCoords);
        
        ctx.beginPath();
        ctx.moveTo(diamondCenterX, diamondCenterY - diamondHeight / 2); // Top
        ctx.lineTo(diamondCenterX + diamondWidth / 2, diamondCenterY); // Right
        ctx.lineTo(diamondCenterX, diamondCenterY + diamondHeight / 2); // Bottom
        ctx.lineTo(diamondCenterX - diamondWidth / 2, diamondCenterY); // Left
        ctx.closePath();
        ctx.stroke();
        break;

      case 'star':
        if (path.points.length >= 10) {
          const starXCoords = path.points.filter((_, i) => i % 2 === 0);
          const starYCoords = path.points.filter((_, i) => i % 2 === 1);
          const starCenterX = (Math.min(...starXCoords) + Math.max(...starXCoords)) / 2;
          const starCenterY = (Math.min(...starYCoords) + Math.max(...starYCoords)) / 2;
          const outerRadius = Math.max(...starXCoords) - starCenterX;
          const innerRadius = outerRadius * 0.4;
          
          ctx.beginPath();
          for (let i = 0; i < 10; i++) {
            const angle = (i * Math.PI) / 5;
            const radius = i % 2 === 0 ? outerRadius : innerRadius;
            const x = starCenterX + radius * Math.cos(angle - Math.PI / 2);
            const y = starCenterY + radius * Math.sin(angle - Math.PI / 2);
            if (i === 0) ctx.moveTo(x, y);
            else ctx.lineTo(x, y);
          }
          ctx.closePath();
          ctx.stroke();
        }
        break;

      case 'heart':
        if (path.points.length >= 8) {
          const heartXCoords = path.points.filter((_, i) => i % 2 === 0);
          const heartYCoords = path.points.filter((_, i) => i % 2 === 1);
          const heartCenterX = (Math.min(...heartXCoords) + Math.max(...heartXCoords)) / 2;
          const heartCenterY = (Math.min(...heartYCoords) + Math.max(...heartYCoords)) / 2;
          const heartSize = Math.max(...heartXCoords) - Math.min(...heartXCoords);
          
          ctx.beginPath();
          ctx.moveTo(heartCenterX, heartCenterY - heartSize * 0.3);
          ctx.bezierCurveTo(
            heartCenterX - heartSize * 0.3, heartCenterY - heartSize * 0.6,
            heartCenterX - heartSize * 0.6, heartCenterY - heartSize * 0.1,
            heartCenterX, heartCenterY + heartSize * 0.3
          );
          ctx.bezierCurveTo(
            heartCenterX + heartSize * 0.6, heartCenterY - heartSize * 0.1,
            heartCenterX + heartSize * 0.3, heartCenterY - heartSize * 0.6,
            heartCenterX, heartCenterY - heartSize * 0.3
          );
          ctx.stroke();
        }
        break;

      case 'pentagon':
      case 'hexagon':
        if (path.points.length >= 6) {
          ctx.beginPath();
          ctx.moveTo(path.points[0], path.points[1]);
          for (let i = 2; i < path.points.length; i += 2) {
            ctx.lineTo(path.points[i], path.points[i + 1]);
          }
          ctx.closePath();
          ctx.stroke();
        }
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
    
    // Restore canvas context if rotation was applied
    if (needsRotation) {
      ctx.restore();
    }
  }, [selectedShapeIndex, moveMode]);

  // Helper function to calculate distance from point to line segment
  const distanceToLineSegment = useCallback((px: number, py: number, x1: number, y1: number, x2: number, y2: number): number => {
    const A = px - x1;
    const B = py - y1;
    const C = x2 - x1;
    const D = y2 - y1;
    
    const dot = A * C + B * D;
    const lenSq = C * C + D * D;
    let param = -1;
    
    if (lenSq !== 0) {
      param = dot / lenSq;
    }
    
    let xx, yy;
    if (param < 0) {
      xx = x1;
      yy = y1;
    } else if (param > 1) {
      xx = x2;
      yy = y2;
    } else {
      xx = x1 + param * C;
      yy = y1 + param * D;
    }
    
    const dx = px - xx;
    const dy = py - yy;
    return Math.sqrt(dx * dx + dy * dy);
  }, []);

  // Function to find if a point hits any drawn shape
  const findShapeAtPoint = useCallback((x: number, y: number): number | null => {
    // Check from last drawn shape to first (top to bottom)
    for (let i = drawings.length - 1; i >= 0; i--) {
      const shape = drawings[i];
      const hitTolerance = 15; // Tolerance for touch interaction
      
      // Check different shape types
      switch (shape.shape) {
        case 'line':
        case 'arrow':
        case 'double-arrow':
        case 'thick-arrow':
        case 'curved-arrow':
          if (shape.startPoint && shape.endPoint) {
            // Distance from point to line segment for all arrow types
            const dist = distanceToLineSegment(x, y, shape.startPoint.x, shape.startPoint.y, shape.endPoint.x, shape.endPoint.y);
            if (dist <= hitTolerance) return i;
          } else if (shape.points.length >= 4) {
            // For curved arrows, check proximity to the curved path
            for (let j = 0; j < shape.points.length - 2; j += 2) {
              const dist = Math.sqrt(Math.pow(x - shape.points[j], 2) + Math.pow(y - shape.points[j + 1], 2));
              if (dist <= hitTolerance) return i;
            }
          }
          break;
          
        case 'rectangle':
          if (shape.bounds) {
            // Check if point is inside rectangle or near its border
            const { x: rectX, y: rectY, width, height } = shape.bounds;
            if (x >= rectX - hitTolerance && x <= rectX + width + hitTolerance &&
                y >= rectY - hitTolerance && y <= rectY + height + hitTolerance) {
              return i;
            }
          }
          break;
          
        case 'circle':
          if (shape.bounds) {
            const centerX = shape.bounds.x + shape.bounds.width / 2;
            const centerY = shape.bounds.y + shape.bounds.height / 2;
            const radius = Math.max(shape.bounds.width, shape.bounds.height) / 2;
            const distance = Math.sqrt(Math.pow(x - centerX, 2) + Math.pow(y - centerY, 2));
            if (Math.abs(distance - radius) <= hitTolerance) return i;
          }
          break;
          
        default: // freehand
          // Check if point is near any part of the freehand path
          for (let j = 0; j < shape.points.length - 2; j += 2) {
            const dist = Math.sqrt(Math.pow(x - shape.points[j], 2) + Math.pow(y - shape.points[j + 1], 2));
            if (dist <= hitTolerance) return i;
          }
          break;
      }
    }
    return null;
  }, [drawings, distanceToLineSegment]);

  const setupCanvasWithDrawings = useCallback(() => {
    setupCanvas();
    // Immediately redraw all existing paths without delay to prevent flickering
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    
    // Small delay only to ensure canvas is ready, but much shorter
    setTimeout(() => {
      // Redraw all stored drawing paths using smart shapes
      drawings.forEach((path, index) => {
        if (path.points.length < 2) return;
        const isSelected = moveMode && selectedShapeIndex === index;
        
        // Apply preview rotation if this is the last shape and we're in correction mode
        const isLastShape = index === drawings.length - 1;
        const pathToRender = (isLastShape && pendingTraining && previewRotation !== 0) 
          ? { ...path, rotation: previewRotation }
          : path;
        
        drawSmartShape(ctx, pathToRender, isSelected);
      });
    }, 10); // Much shorter delay
  }, [setupCanvas, drawings, drawSmartShape, selectedShapeIndex, moveMode, pendingTraining, previewRotation]);

  // Redraw canvas when preview rotation changes for live preview
  React.useEffect(() => {
    if (pendingTraining && previewRotation !== 0) {
      setupCanvasWithDrawings();
    }
  }, [previewRotation, pendingTraining, setupCanvasWithDrawings]);

  const stopDrawing = useCallback(() => {
    // Handle stopping move/drag mode
    if (moveMode && isDragging) {
      setIsDragging(false);
      setDragStartPos(null);
      // Clear selection after moving to prevent green highlighting
      setTimeout(() => {
        setSelectedShapeIndex(null);
        // Immediately redraw to remove green highlighting
        const canvas = canvasRef.current;
        if (canvas) {
          const ctx = canvas.getContext('2d');
          if (ctx) {
            setupCanvas();
            drawings.forEach((path) => {
              if (path.points.length < 2) return;
              drawSmartShape(ctx, path, false); // No selection highlighting
            });
          }
        }
      }, 100); // Small delay to ensure move is complete
      return;
    }
    
    if (!isDrawing) return;
    
    setIsDrawing(false);
    
    // Analyze and optimize the last drawn path
    setDrawings(prev => {
      const newDrawings = [...prev];
      const lastDrawing = newDrawings[newDrawings.length - 1];
      
      if (lastDrawing && lastDrawing.points.length > 4) {
        // Analyze the shape only if Smart mode is enabled
        const recognizedShape = smartMode ? analyzeShape(lastDrawing.points) : 'freehand';
        lastDrawing.shape = recognizedShape;
        
        // Store helpful metadata for smart shapes
        if (recognizedShape !== 'freehand') {
          const startX = lastDrawing.points[0];
          const startY = lastDrawing.points[1];
          const endX = lastDrawing.points[lastDrawing.points.length - 2];
          const endY = lastDrawing.points[lastDrawing.points.length - 1];
          
          lastDrawing.startPoint = { x: startX, y: startY };
          lastDrawing.endPoint = { x: endX, y: endY };
          
          if (recognizedShape === 'rectangle' || recognizedShape === 'circle') {
            const minX = Math.min(...lastDrawing.points.filter((_, i) => i % 2 === 0));
            const maxX = Math.max(...lastDrawing.points.filter((_, i) => i % 2 === 0));
            const minY = Math.min(...lastDrawing.points.filter((_, i) => i % 2 === 1));
            const maxY = Math.max(...lastDrawing.points.filter((_, i) => i % 2 === 1));
            lastDrawing.bounds = { x: minX, y: minY, width: maxX - minX, height: maxY - minY };
          }
          
          // Mark arrow types as grouped items that move together as one unit
          if (recognizedShape.includes('arrow')) {
            lastDrawing.grouped = true;
            // Set arrow type for enhanced grouping behavior
            if (recognizedShape === 'double-arrow') lastDrawing.arrowType = 'double';
            else if (recognizedShape === 'thick-arrow') lastDrawing.arrowType = 'thick';
            else if (recognizedShape === 'curved-arrow') lastDrawing.arrowType = 'curved';
            else lastDrawing.arrowType = 'single';
          }
        }
        
        // Check for line connections if Smart mode is enabled
        if (smartMode && recognizedShape === 'line') {
          // Find existing line endpoints to potentially connect to
          const snapThreshold = 25;
          const startX = lastDrawing.points[0];
          const startY = lastDrawing.points[1];
          const endX = lastDrawing.points[lastDrawing.points.length - 2];
          const endY = lastDrawing.points[lastDrawing.points.length - 1];
          
          // Check against all other drawings
          newDrawings.forEach((existingDrawing, index) => {
            if (index === newDrawings.length - 1) return; // Skip self
            if (existingDrawing.shape === 'line' || existingDrawing.shape === 'arrow') {
              const existingStartX = existingDrawing.points[0];
              const existingStartY = existingDrawing.points[1];
              const existingEndX = existingDrawing.points[existingDrawing.points.length - 2];
              const existingEndY = existingDrawing.points[existingDrawing.points.length - 1];
              
              // Check if current line's start is near existing line's endpoints
              const distToExistingStart = Math.sqrt(Math.pow(startX - existingStartX, 2) + Math.pow(startY - existingStartY, 2));
              const distToExistingEnd = Math.sqrt(Math.pow(startX - existingEndX, 2) + Math.pow(startY - existingEndY, 2));
              
              if (distToExistingStart < snapThreshold) {
                lastDrawing.points[0] = existingStartX;
                lastDrawing.points[1] = existingStartY;
              } else if (distToExistingEnd < snapThreshold) {
                lastDrawing.points[0] = existingEndX;
                lastDrawing.points[1] = existingEndY;
              }
              
              // Check if current line's end is near existing line's endpoints
              const endDistToExistingStart = Math.sqrt(Math.pow(endX - existingStartX, 2) + Math.pow(endY - existingStartY, 2));
              const endDistToExistingEnd = Math.sqrt(Math.pow(endX - existingEndX, 2) + Math.pow(endY - existingEndY, 2));
              
              if (endDistToExistingStart < snapThreshold) {
                lastDrawing.points[lastDrawing.points.length - 2] = existingStartX;
                lastDrawing.points[lastDrawing.points.length - 1] = existingStartY;
              } else if (endDistToExistingEnd < snapThreshold) {
                lastDrawing.points[lastDrawing.points.length - 2] = existingEndX;
                lastDrawing.points[lastDrawing.points.length - 1] = existingEndY;
              }
            }
          });
        }
        
        // Show shape recognition feedback
        setLastRecognizedShape(recognizedShape || null);
        
        // In training mode, don't auto-hide the popup so user can use correction buttons
        if (!trainingMode) {
          setTimeout(() => setLastRecognizedShape(null), 2000);
        }
        
        // Training mode - ask user to correct shape if in training mode
        if (trainingMode) {
          setPendingTraining(lastDrawing);
          setShowTrainingDialog(true);
        }
        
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
      
      return newDrawings;
    });
  }, [isDrawing, analyzeShape, smartMode, moveMode, isDragging, trainingMode]);

  const submitTrainingData = useCallback(() => {
    if (!pendingTraining || !trainingShape) return;

    // Calculate bounding box and rotation
    const points = pendingTraining.points;
    const xCoords = points.filter((_, i) => i % 2 === 0);
    const yCoords = points.filter((_, i) => i % 2 === 1);
    const minX = Math.min(...xCoords);
    const maxX = Math.max(...xCoords);
    const minY = Math.min(...yCoords);
    const maxY = Math.max(...yCoords);
    
    let rotation = null;
    let aspectRatio = null;
    
    if (trainingShape === 'rectangle' || trainingShape === 'diamond') {
      const width = maxX - minX;
      const height = maxY - minY;
      aspectRatio = width / height;
      
      // Calculate rotation based on drawing direction
      const dx = points[points.length - 2] - points[0];
      const dy = points[points.length - 1] - points[1];
      rotation = Math.atan2(dy, dx) * (180 / Math.PI);
    }
    
    const trainingData = {
      points: pendingTraining.points,
      actualShape: trainingShape,
      rotation,
      aspectRatio,
      boundingBox: { minX, maxX, minY, maxY },
      detectedShape: pendingTraining.shape || 'freehand',
      strokeWidth: pendingTraining.strokeWidth,
    };

    // Submit training data and immediately update local detection
    submitTrainingMutation.mutate(trainingData);
    
    // IMMEDIATELY update the drawing to show the corrected shape
    setDrawings(prev => {
      const newDrawings = [...prev];
      const lastIndex = newDrawings.length - 1;
      if (lastIndex >= 0) {
        newDrawings[lastIndex] = {
          ...newDrawings[lastIndex],
          shape: trainingShape as DrawingPath['shape'] // Update to user's correction
        };
      }
      return newDrawings;
    });
    
    // Close dialog and clear state
    setShowTrainingDialog(false);
    setPendingTraining(null);
    setTrainingShape('');
    
    // Redraw canvas with corrected shape
    setTimeout(() => {
      const canvas = canvasRef.current;
      if (canvas) {
        const ctx = canvas.getContext('2d');
        if (ctx) {
          setupCanvasWithDrawings();
        }
      }
    }, 10);
  }, [pendingTraining, trainingShape, submitTrainingMutation, setupCanvasWithDrawings]);

  const undoLastDrawing = useCallback(() => {
    if (drawings.length > 0) {
      const newDrawings = drawings.slice(0, -1); // Remove last drawing
      setDrawings(newDrawings);
      setLastRecognizedShape(null);
      setSelectedShapeIndex(null);
      
      // Immediately redraw without any delay to prevent flickering
      const canvas = canvasRef.current;
      if (canvas) {
        const ctx = canvas.getContext('2d');
        if (ctx) {
          // Clear canvas and redraw background
          setupCanvas();
          // Immediately redraw all remaining drawings
          newDrawings.forEach((path, index) => {
            if (path.points.length < 2) return;
            drawSmartShape(ctx, path, false); // Never selected during undo
          });
        }
      }
    }
  }, [drawings, setupCanvas, drawSmartShape]);

  const clearAllDrawings = useCallback(() => {
    setDrawings([]);
    setLastRecognizedShape(null);
    setupCanvas();
  }, [setupCanvas]);

  const redrawAllPaths = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Redraw all stored drawing paths using smart shapes
    drawings.forEach((path, index) => {
      if (path.points.length < 2) return;
      const isSelected = moveMode && selectedShapeIndex === index;
      drawSmartShape(ctx, path, isSelected);
    });
  }, [drawings, drawSmartShape, moveMode, selectedShapeIndex]);

  const handleSave = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    // Force redraw to ensure all drawings are visible
    setupCanvasWithDrawings();
    
    // Wait a bit to ensure rendering is complete, then capture
    setTimeout(() => {
      canvas.toBlob((blob) => {
        if (blob) {
          console.log('Saving edited image - blob size:', blob.size);
          onSave(blob, drawings);
          onClose();
        }
      }, 'image/jpeg', 0.95);
    }, 300);
  }, [onSave, onClose, drawings, setupCanvasWithDrawings]);

  const handleDownload = useCallback(async () => {
    const canvas = canvasRef.current;
    const img = imageRef.current;
    if (!canvas || !img) {
      console.error('Canvas or image not available for download');
      return;
    }

    setDownloadState('downloading');
    console.log('Starting download - canvas dimensions:', canvas.width, 'x', canvas.height);
    console.log('Image natural dimensions:', img.naturalWidth, 'x', img.naturalHeight);
    console.log('Number of drawings:', drawings.length);

    try {
      // USE HTML2CANVAS TO CAPTURE EXACT SCREEN APPEARANCE
      console.log('Using html2canvas to capture exact display...');
      
      const screenshotCanvas = await html2canvas(canvas, {
        useCORS: true,
        allowTaint: true,
        scale: 3, // 3x scale for much higher quality
        width: canvas.offsetWidth,
        height: canvas.offsetHeight,
        backgroundColor: '#000000',
        logging: false
      });
      
      const finalCanvas = screenshotCanvas;
      
      console.log('Canvas screen dimensions:', canvas.offsetWidth, 'x', canvas.offsetHeight);
      console.log('Screenshot dimensions:', finalCanvas.width, 'x', finalCanvas.height);
      
      // Use modern download approach
      try {
        const blob = await new Promise<Blob | null>((resolve) => {
          finalCanvas.toBlob(resolve, 'image/jpeg', 1.0); // 100% quality
        });
        
        if (!blob) {
          console.error('Failed to create download blob');
          return;
        }

        console.log('Created download blob with size:', blob.size);

        // Best available mobile photo saving approach
        if (/Android|iPhone|iPad|iPod/i.test(navigator.userAgent)) {
          // Try Web Share API first (iOS 15+, Android Chrome) - closest to native save
          if (navigator.share && navigator.canShare && navigator.canShare({ files: [new File([''], 'test.jpg', { type: 'image/jpeg' })] })) {
            try {
              const file = new File([blob], `photo-${Date.now()}.jpg`, { type: 'image/jpeg' });
              
              // Show brief loading state before share dialog opens
              setDownloadState('downloading');
              
              // Small delay to show animation before share dialog
              await new Promise(resolve => setTimeout(resolve, 300));
              
              await navigator.share({
                files: [file],
                title: 'Save Image',
                text: 'Save this edited image to your photos'
              });
              
              // Success flash and feedback after user returns from share dialog
              setShowFlash(true);
              setTimeout(() => setShowFlash(false), 200);
              setDownloadState('success');
              toast({
                title: "📱 Share Complete!",
                description: "If you chose 'Save to Photos', the image is now in your camera roll!",
              });
              setTimeout(() => setDownloadState('idle'), 1200);
              return; // Exit early on successful share
            } catch (shareError) {
              console.log('Share API failed, falling back to download:', shareError);
              
              // Reset button state if user canceled or share failed
              setDownloadState('idle');
              
              // If user explicitly canceled (AbortError), don't show error
              if ((shareError as Error).name === 'AbortError') {
                toast({
                  title: "Share Canceled",
                  description: "You can try again or use the download fallback.",
                });
                return; // Don't proceed to download fallback
              }
              
              // Continue to fallback download for other errors
            }
          }
          
          // Fallback: Standard download for mobile devices
          const url = URL.createObjectURL(blob);
          const link = document.createElement('a');
          link.href = url;
          link.download = `photo-${Date.now()}.jpg`;
          link.style.display = 'none';
          document.body.appendChild(link);
          link.click();
          
          setTimeout(() => {
            document.body.removeChild(link);
            URL.revokeObjectURL(url);
          }, 1000);
          
          // Mobile download feedback
          setShowFlash(true);
          setTimeout(() => setShowFlash(false), 200);
          setDownloadState('success');
          toast({
            title: "📱 Downloaded!",
            description: /iPhone|iPad|iPod/i.test(navigator.userAgent) 
              ? "Saved to Files. Tip: Long-press images to save directly to Photos!" 
              : "Saved to Downloads folder.",
          });
          setTimeout(() => setDownloadState('idle'), 1200);
        } else {
          // Desktop: standard download
          const url = URL.createObjectURL(blob);
          const link = document.createElement('a');
          link.href = url;
          link.download = `edited-image-${Date.now()}.jpg`;
          link.style.display = 'none';
          document.body.appendChild(link);
          link.click();
          
          // Cleanup
          setTimeout(() => {
            document.body.removeChild(link);
            URL.revokeObjectURL(url);
          }, 1000);
          
          // Desktop success with flash and proper animation reset
          setShowFlash(true);
          setTimeout(() => setShowFlash(false), 200);
          setDownloadState('success');
          toast({
            title: "💾 Download Complete!",
            description: "Your edited image has been saved to Downloads.",
          });
          // Reset button state after animation completes
          setTimeout(() => setDownloadState('idle'), 1200);
        }
        
      } catch (error) {
        console.error('Error in download process:', error);
        setDownloadState('idle');
        toast({
          title: "Download failed",
          description: "There was an error downloading your image. Please try again.",
          variant: "destructive",
        });
      }
    } catch (error) {
      console.error('Error in handleDownload:', error);
      setDownloadState('idle');
      toast({
        title: "Download failed",
        description: "There was an error downloading your image. Please try again.",
        variant: "destructive",
      });
    }
  }, [drawings, drawSmartShape, toast]);



  const handleImageLoad = useCallback(() => {
    setupCanvasWithDrawings();
  }, [setupCanvasWithDrawings]);

  // Handle window resize for mobile orientation changes
  const handleResize = useCallback(() => {
    if (isOpen) {
      setupCanvasWithDrawings();
    }
  }, [isOpen, setupCanvasWithDrawings]);

  // Reset drawings when editor opens - use initialDrawings or empty array for new images
  React.useEffect(() => {
    if (isOpen) {
      setDrawings(initialDrawings || []);
      setSelectedShapeIndex(null);
      setMoveMode(false);
      setIsDragging(false);
    }
  }, [isOpen, imageSrc]); // React to isOpen and imageSrc changes, not initialDrawings

  // Set up resize listener including visual viewport for mobile
  React.useEffect(() => {
    if (isOpen) {
      window.addEventListener('resize', handleResize);
      window.addEventListener('orientationchange', handleResize);
      
      // Listen for visual viewport changes (mobile browser UI showing/hiding)
      if (window.visualViewport) {
        window.visualViewport.addEventListener('resize', handleResize);
      }
      
      return () => {
        window.removeEventListener('resize', handleResize);
        window.removeEventListener('orientationchange', handleResize);
        if (window.visualViewport) {
          window.visualViewport.removeEventListener('resize', handleResize);
        }
      };
    }
  }, [isOpen, handleResize]);

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="fullscreen-editor-dialog bg-black overflow-hidden" aria-describedby="editor-description">
        <VisuallyHidden>
          <DialogHeader>
            <DialogTitle>Image Editor</DialogTitle>
            <div id="editor-description">Edit screenshots with drawing tools and smart shape recognition</div>
          </DialogHeader>
        </VisuallyHidden>
        {/* Full Screen Canvas Container */}
        <div className="relative w-full h-full flex items-center justify-center" style={{ width: '100vw', height: '100vh' }}>
          {/* Snapchat-style camera flash overlay */}
          {showFlash && (
            <div className="absolute inset-0 bg-white z-50 animate-pulse pointer-events-none" 
                 style={{ animation: 'flash 0.2s ease-out' }} />
          )}
          <img
            ref={imageRef}
            src={imageSrc}
            alt="Screenshot to edit"
            className="absolute inset-0 opacity-0 pointer-events-none"
            onLoad={handleImageLoad}
          />
          <canvas
            ref={canvasRef}
            onMouseDown={(e) => {
              setShowColorPicker(false);
              if (e.shiftKey) {
                // Shift + click for panning
                setIsPanning(true);
                setLastPanPoint({ x: e.clientX, y: e.clientY });
              } else {
                startDrawing(e);
              }
            }}
            onMouseMove={(e) => {
              if (isPanning) {
                const deltaX = e.clientX - lastPanPoint.x;
                const deltaY = e.clientY - lastPanPoint.y;
                setPanX(prev => prev + deltaX);
                setPanY(prev => prev + deltaY);
                setLastPanPoint({ x: e.clientX, y: e.clientY });
              } else {
                draw(e);
              }
            }}
            onMouseUp={(e) => {
              if (isPanning) {
                setIsPanning(false);
              } else {
                stopDrawing(e);
              }
            }}
            onMouseLeave={(e) => {
              setIsPanning(false);
              stopDrawing(e);
            }}
            onWheel={(e) => {
              e.preventDefault();
              const delta = e.deltaY > 0 ? 0.9 : 1.1;
              setScale(prev => Math.min(Math.max(prev * delta, 0.5), 3));
            }}
            onTouchStart={(e) => {
              setShowColorPicker(false);
              if (e.touches.length === 2) {
                // Two finger pinch for zoom
                e.preventDefault();
                const touch1 = e.touches[0];
                const touch2 = e.touches[1];
                const distance = Math.sqrt(
                  Math.pow(touch2.clientX - touch1.clientX, 2) +
                  Math.pow(touch2.clientY - touch1.clientY, 2)
                );
                setLastPanPoint({ x: distance, y: 0 });
              } else {
                startDrawing(e);
              }
            }}
            onTouchMove={(e) => {
              if (e.touches.length === 2) {
                // Pinch zoom
                e.preventDefault();
                const touch1 = e.touches[0];
                const touch2 = e.touches[1];
                const distance = Math.sqrt(
                  Math.pow(touch2.clientX - touch1.clientX, 2) +
                  Math.pow(touch2.clientY - touch1.clientY, 2)
                );
                const scaleChange = distance / lastPanPoint.x;
                setScale(prev => Math.min(Math.max(prev * scaleChange, 0.5), 3));
                setLastPanPoint({ x: distance, y: 0 });
              } else {
                draw(e);
              }
            }}
            onTouchEnd={(e) => {
              if (e.touches.length === 0) {
                stopDrawing(e);
              }
            }}
            className="cursor-crosshair touch-none max-w-full max-h-full"
            style={{ 
              background: 'black',
              transform: `scale(${scale}) translate(${panX}px, ${panY}px)`,
              transformOrigin: 'center center'
            }}
          />

          {/* Top Tool Bar - Less intrusive positioning */}
          <div className="absolute top-4 left-1/2 -translate-x-1/2 flex flex-row gap-4 z-20">
            {/* Smart/Freeform Toggle */}
            <div className="flex flex-col items-center">
              <button
                onClick={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  setSmartMode(!smartMode);
                }}
                onTouchEnd={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  setSmartMode(!smartMode);
                }}
                className={`w-12 h-12 backdrop-blur-md rounded-full flex items-center justify-center border transition-all duration-200 touch-manipulation ${
                  smartMode 
                    ? 'bg-blue-500/60 border-blue-400/60 hover:bg-blue-500/80 active:bg-blue-600/80' 
                    : 'bg-orange-500/60 border-orange-400/60 hover:bg-orange-500/80 active:bg-orange-600/80'
                }`}
                style={{ touchAction: 'manipulation' }}
              >
                <Sparkles className="w-6 h-6 text-white" />
              </button>
              <span className="text-white text-xs mt-1 font-medium">
                {smartMode ? 'Smart' : 'Free'}
              </span>
            </div>

            {/* Move Tool Button */}
            <div className="flex flex-col items-center">
              <button
                onClick={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  setMoveMode(!moveMode);
                }}
                onTouchEnd={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  setMoveMode(!moveMode);
                }}
                className={`w-12 h-12 backdrop-blur-md rounded-full flex items-center justify-center border transition-all duration-200 touch-manipulation ${
                  moveMode 
                    ? 'bg-green-500/60 border-green-400/60 hover:bg-green-500/80 active:bg-green-600/80' 
                    : 'bg-black/40 border-white/20 hover:bg-black/60 active:bg-black/80'
                }`}
                style={{ 
                  touchAction: 'manipulation',
                  userSelect: 'none',
                  WebkitUserSelect: 'none',
                  WebkitTouchCallout: 'none',
                  WebkitTapHighlightColor: 'transparent'
                }}
              >
                <Move className="w-6 h-6 text-white" />
              </button>
              <span className="text-white text-xs mt-1 font-medium">
                {moveMode ? 'Move' : 'Draw'}
              </span>
              {moveMode && (
                <div className="absolute -top-1 -right-1 w-3 h-3 bg-green-400 rounded-full border border-green-600 animate-pulse"></div>
              )}
            </div>

            {/* Training Mode Toggle */}
            <div className="flex flex-col items-center">
              <button
                onClick={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  setTrainingMode(!trainingMode);
                }}
                onTouchEnd={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  setTrainingMode(!trainingMode);
                }}
                className={`w-12 h-12 backdrop-blur-md rounded-full flex items-center justify-center border transition-all duration-200 touch-manipulation ${
                  trainingMode 
                    ? 'bg-purple-500/60 border-purple-400/60 hover:bg-purple-500/80 active:bg-purple-600/80' 
                    : 'bg-black/40 border-white/20 hover:bg-black/60 active:bg-black/80'
                }`}
                style={{ touchAction: 'manipulation' }}
              >
                <GraduationCap className="w-6 h-6 text-white" />
              </button>
              <span className="text-white text-xs mt-1 font-medium">
                {trainingMode ? 'Train' : 'Learn'}
              </span>
              {trainingMode && (
                <div className="absolute -top-1 -right-1 w-3 h-3 bg-purple-400 rounded-full border border-purple-600 animate-pulse"></div>
              )}
            </div>

            {/* Color Button */}
            <div className="flex flex-col items-center">
              <button
                onClick={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  setShowColorPicker(!showColorPicker);
                }}
                onTouchEnd={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  setShowColorPicker(!showColorPicker);
                }}
                className="w-12 h-12 rounded-full border-2 border-white/50 transition-all duration-200 hover:scale-105 shadow-lg active:scale-95 touch-manipulation"
                style={{ 
                  backgroundColor: currentColor, 
                  touchAction: 'manipulation',
                  userSelect: 'none',
                  WebkitUserSelect: 'none',
                  WebkitTouchCallout: 'none',
                  WebkitTapHighlightColor: 'transparent'
                }}
              />
              <span className="text-white text-xs mt-1 font-medium">Color</span>
            </div>

            {/* Zoom Reset Button */}
            <div className="flex flex-col items-center">
              <button
                onClick={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  setScale(1);
                  setPanX(0);
                  setPanY(0);
                }}
                onTouchEnd={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  setScale(1);
                  setPanX(0);
                  setPanY(0);
                }}
                className="w-12 h-12 bg-black/40 backdrop-blur-md rounded-full flex items-center justify-center border border-white/20 hover:bg-black/60 active:bg-black/80 transition-all duration-200 touch-manipulation"
                style={{ 
                  touchAction: 'manipulation',
                  userSelect: 'none',
                  WebkitUserSelect: 'none',
                  WebkitTouchCallout: 'none',
                  WebkitTapHighlightColor: 'transparent'
                }}
              >
                <RotateCcw className="w-6 h-6 text-white" />
              </button>
              <span className="text-white text-xs mt-1 font-medium">Reset</span>
            </div>
          </div>

          {/* Bottom Tool Bar */}
          <div className="absolute bottom-4 left-1/2 -translate-x-1/2 flex flex-row gap-4 z-20">
            {/* Undo Button */}
            <div className="flex flex-col items-center">
              <button
                onClick={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  undoLastDrawing();
                }}
                onTouchEnd={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  undoLastDrawing();
                }}
                className="w-12 h-12 bg-black/40 backdrop-blur-md rounded-full flex items-center justify-center border border-white/20 hover:bg-black/60 active:bg-black/80 transition-all duration-200 touch-manipulation"
                style={{ 
                  touchAction: 'manipulation',
                  userSelect: 'none',
                  WebkitUserSelect: 'none',
                  WebkitTouchCallout: 'none',
                  WebkitTapHighlightColor: 'transparent'
                }}
              >
                <Undo className="w-6 h-6 text-white" />
              </button>
              <span className="text-white text-xs mt-1 font-medium">Undo</span>
            </div>

            {/* Download Button */}
            <div className="flex flex-col items-center">
              <button
                onClick={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  handleDownload();
                }}
                onTouchEnd={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  handleDownload();
                }}
                className={`w-12 h-12 backdrop-blur-md rounded-full flex items-center justify-center border transition-all duration-200 touch-manipulation ${
                  downloadState === 'downloading' 
                    ? 'bg-blue-500/60 border-blue-400/60 snapchat-download-loading' 
                    : downloadState === 'success'
                    ? 'bg-green-500/90 border-green-400/60 snapchat-download-success'
                    : 'bg-black/40 border-white/20 hover:bg-black/60 active:bg-black/80'
                }`}
                style={{ 
                  touchAction: 'manipulation',
                  userSelect: 'none',
                  WebkitUserSelect: 'none',
                  WebkitTouchCallout: 'none',
                  WebkitTapHighlightColor: 'transparent'
                }}
                disabled={downloadState === 'downloading'}
              >
                {downloadState === 'downloading' ? (
                  <div className="w-6 h-6 border-2 border-white border-t-transparent rounded-full animate-spin" />
                ) : downloadState === 'success' ? (
                  <Check className="w-6 h-6 text-white" />
                ) : (
                  <Download className="w-6 h-6 text-white" />
                )}
              </button>
              <span className="text-white text-xs mt-1 font-medium">Save</span>
            </div>

            {/* Close Button */}
            <div className="flex flex-col items-center">
              <button
                onClick={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  onClose();
                }}
                onTouchEnd={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  onClose();
                }}
                className="w-12 h-12 bg-black/40 backdrop-blur-md rounded-full flex items-center justify-center border border-white/20 hover:bg-black/60 active:bg-black/80 transition-all duration-200 touch-manipulation"
                style={{ 
                  touchAction: 'manipulation',
                  userSelect: 'none',
                  WebkitUserSelect: 'none',
                  WebkitTouchCallout: 'none',
                  WebkitTapHighlightColor: 'transparent'
                }}
              >
                <X className="w-6 h-6 text-white" />
              </button>
              <span className="text-white text-xs mt-1 font-medium">Close</span>
            </div>
          </div>

          {/* Color Picker Popup - positioned to not interfere with images */}
          {showColorPicker && (
            <div className="absolute top-20 left-1/2 -translate-x-1/2 bg-black/60 backdrop-blur-md rounded-2xl p-3 z-30 border border-white/20">
              <div className="grid grid-cols-3 gap-2">
                {colors.map((color) => (
                  <button
                    key={color}
                    onClick={() => {
                      setCurrentColor(color);
                      setShowColorPicker(false);
                    }}
                    className={`w-10 h-10 rounded-full border-2 transition-all duration-200 ${
                      currentColor === color 
                        ? 'border-white scale-110 shadow-xl' 
                        : 'border-white/50 hover:scale-105'
                    }`}
                    style={{ backgroundColor: color }}
                  />
                ))}
              </div>
            </div>
          )}

          {/* Enhanced Shape Recognition Feedback with Correction Option */}
          {lastRecognizedShape && lastRecognizedShape !== 'freehand' && (
            <div className="absolute top-16 left-1/2 transform -translate-x-1/2 z-50">
              <div className="bg-green-500/90 backdrop-blur-md text-white px-3 py-2 rounded-lg shadow-lg border border-green-400/30 animate-in slide-in-from-top duration-300">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-medium">
                    {lastRecognizedShape === 'line' && '📏 Line!'}
                    {lastRecognizedShape === 'arrow' && '➡️ Arrow!'}
                    {lastRecognizedShape === 'double-arrow' && '↔️ Double Arrow!'}
                    {lastRecognizedShape === 'thick-arrow' && '🔸 Thick Arrow!'}
                    {lastRecognizedShape === 'curved-arrow' && '↪️ Curved Arrow!'}
                    {lastRecognizedShape === 'rectangle' && '⬜ Rectangle!'}
                    {lastRecognizedShape === 'circle' && '⭕ Circle!'}
                    {lastRecognizedShape === 'triangle' && '🔺 Triangle!'}
                    {lastRecognizedShape === 'diamond' && '💎 Diamond!'}
                    {lastRecognizedShape === 'star' && '⭐ Star!'}
                    {lastRecognizedShape === 'heart' && '❤️ Heart!'}
                    {lastRecognizedShape === 'pentagon' && '⬟ Pentagon!'}
                    {lastRecognizedShape === 'hexagon' && '⬡ Hexagon!'}
                  </span>
                </div>
                {trainingMode && (
                  <div className="flex gap-2 mt-2 items-center">
                    <button
                      onClick={(e) => {
                        e.preventDefault();
                        e.stopPropagation();
                        const lastDrawing = drawings[drawings.length - 1];
                        if (lastDrawing) {
                          setPendingTraining(lastDrawing);
                          setTrainingShape('');
                          setShowQuickCorrection(true);
                          console.log('Opening correction dialog for:', lastDrawing.shape);
                        }
                      }}
                      onTouchEnd={(e) => {
                        e.preventDefault();
                        e.stopPropagation();
                        const lastDrawing = drawings[drawings.length - 1];
                        if (lastDrawing) {
                          setPendingTraining(lastDrawing);
                          setTrainingShape('');
                          setShowQuickCorrection(true);
                        }
                      }}
                      className="text-xs bg-white/20 hover:bg-white/30 px-3 py-1.5 rounded border border-white/30 transition-colors touch-manipulation whitespace-nowrap"
                      style={{ 
                        touchAction: 'manipulation',
                        userSelect: 'none',
                        WebkitUserSelect: 'none',
                        WebkitTouchCallout: 'none',
                        WebkitTapHighlightColor: 'transparent'
                      }}
                    >
                      Wrong? Fix it
                    </button>
                    <button
                      onClick={() => {
                        // Accept the current detection - hide popup and continue
                        setLastRecognizedShape(null);
                        toast({
                          title: "Shape Confirmed",
                          description: "Great! The AI got it right.",
                        });
                      }}
                      className="text-xs bg-white/20 hover:bg-white/30 px-3 py-1.5 rounded border border-white/30 transition-colors whitespace-nowrap"
                    >
                      ✓ Correct
                    </button>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Compact Training Mode Indicator - Auto-hide after 3 seconds */}
          {trainingMode && (!lastRecognizedShape || lastRecognizedShape === 'freehand') && showTrainingBanner && (
            <div className="absolute top-20 right-4 bg-purple-500/90 backdrop-blur-md text-white px-2 py-1 rounded-lg shadow-lg border border-purple-400/30 z-30 animate-in slide-in-from-right duration-300">
              <div className="flex items-center gap-2">
                <div className="text-xs font-medium">🎓 Learn Mode</div>
                <button 
                  onClick={() => setShowTrainingBanner(false)}
                  className="text-white/70 hover:text-white transition-colors"
                >
                  <X className="w-3 h-3" />
                </button>
              </div>
            </div>
          )}

          {/* Snapchat-style Top Navigation */}
          <div className="absolute top-4 left-4 right-4 flex justify-between items-center z-30">
            {/* Close button - Snapchat style */}
            <button
              onClick={onClose}
              className="w-10 h-10 bg-black/50 backdrop-blur-md rounded-full flex items-center justify-center border-2 border-white/30 hover:bg-black/70 hover:scale-105 active:scale-95 transition-all duration-200 shadow-xl"
              style={{ touchAction: 'manipulation', userSelect: 'none', WebkitUserSelect: 'none', WebkitTouchCallout: 'none' }}
            >
              <X className="w-5 h-5 text-white drop-shadow-lg" />
            </button>

            {/* Right side buttons - Icons only */}
            <div className="flex gap-3">
              {/* Download button - Snapchat style */}
              <button
                onClick={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  if (downloadState === 'idle') handleDownload();
                }}
                onTouchEnd={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  if (downloadState === 'idle') handleDownload();
                }}
                disabled={downloadState !== 'idle'}
                className={`w-10 h-10 text-white rounded-full shadow-xl flex items-center justify-center touch-manipulation border-2 transition-all duration-200 ${
                  downloadState === 'downloading' 
                    ? 'bg-blue-500/90 border-blue-400 snapchat-download-loading cursor-not-allowed' 
                    : downloadState === 'success'
                    ? 'bg-green-500/90 border-green-400 snapchat-download-success cursor-not-allowed'
                    : 'bg-blue-500/90 border-blue-400 hover:bg-blue-500 hover:scale-105 active:scale-95'
                }`}
                style={{ touchAction: 'manipulation', userSelect: 'none', WebkitUserSelect: 'none', WebkitTouchCallout: 'none' }}
              >
                {downloadState === 'downloading' ? (
                  <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                ) : downloadState === 'success' ? (
                  <Check className="w-5 h-5 drop-shadow-lg" />
                ) : (
                  <Download className="w-4 h-4 drop-shadow-lg" />
                )}
              </button>

              {/* Save button - Icon only */}
              <button
                onClick={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  handleSave();
                }}
                onTouchEnd={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  handleSave();
                }}
                className="w-10 h-10 bg-white/90 hover:bg-white text-black rounded-full transition-all duration-200 shadow-lg flex items-center justify-center touch-manipulation"
                style={{ touchAction: 'manipulation', userSelect: 'none', WebkitUserSelect: 'none', WebkitTouchCallout: 'none' }}
              >
                <Save className="w-5 h-5" />
              </button>
            </div>
          </div>
        </div>

        {/* Quick Correction Dialog - Full Width Slide-in */}
        <Dialog open={showQuickCorrection} onOpenChange={setShowQuickCorrection}>
          <DialogContent className="sm:max-w-md w-full max-h-[90vh] h-fit z-[100] p-6 data-[state=open]:slide-in-from-right-full data-[state=closed]:slide-out-to-right-full" aria-describedby="correction-dialog-description">
            <DialogHeader className="pb-2">
              <DialogTitle className="text-lg">Shape Correction</DialogTitle>
              <VisuallyHidden>
                <div id="correction-dialog-description">Correct AI shape detection by selecting the right shape type</div>
              </VisuallyHidden>
            </DialogHeader>
            {pendingTraining && (
              <div className="space-y-3">
                <div className="text-center bg-gray-50 dark:bg-gray-800 p-2 rounded-lg">
                  <p className="text-xs text-gray-600 dark:text-gray-300">
                    AI detected: <span className="font-semibold text-green-600">{pendingTraining.shape}</span>
                  </p>
                  <p className="text-xs text-gray-500 mt-1">
                    Points: {pendingTraining.points.length} | Color: {pendingTraining.color}
                  </p>
                  {trainingShape && trainingShape !== pendingTraining.shape && (
                    <div className="mt-2 p-2 bg-blue-50 dark:bg-blue-900/20 rounded border border-blue-200 dark:border-blue-800">
                      <p className="text-xs text-blue-600 dark:text-blue-300">
                        → <span className="font-semibold">{trainingShape}</span>
                      </p>
                    </div>
                  )}
                </div>
                
                {/* Rotation Controls - Show when same shape but different angle needed */}
                {(trainingShape === pendingTraining.shape || !trainingShape) && pendingTraining.shape !== 'circle' && pendingTraining.shape !== 'freehand' && (
                  <div className="bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-200 dark:border-yellow-800 rounded-lg p-3">
                    <div className="flex items-center justify-between mb-2">
                      <p className="text-xs font-medium text-yellow-700 dark:text-yellow-300">
                        🔄 Correct Angle?
                      </p>
                      <button
                        onClick={() => setShowRotationControls(!showRotationControls)}
                        className="text-xs text-yellow-600 dark:text-yellow-400 hover:text-yellow-800 dark:hover:text-yellow-200 transition-colors"
                      >
                        {showRotationControls ? 'Hide' : 'Adjust'}
                      </button>
                    </div>
                    
                    {showRotationControls && (
                      <div className="space-y-2">
                        <div className="flex items-center gap-2">
                          <button
                            onClick={() => setPreviewRotation(previewRotation - 15)}
                            className="p-1 bg-white dark:bg-gray-700 rounded border border-yellow-300 dark:border-yellow-600 hover:bg-yellow-50 dark:hover:bg-yellow-800 transition-colors"
                          >
                            <RotateCw className="w-3 h-3 transform rotate-180" />
                          </button>
                          <div className="flex-1 text-center">
                            <span className="text-xs text-yellow-700 dark:text-yellow-300">
                              {previewRotation}°
                            </span>
                          </div>
                          <button
                            onClick={() => setPreviewRotation(previewRotation + 15)}
                            className="p-1 bg-white dark:bg-gray-700 rounded border border-yellow-300 dark:border-yellow-600 hover:bg-yellow-50 dark:hover:bg-yellow-800 transition-colors"
                          >
                            <RotateCw className="w-3 h-3" />
                          </button>
                        </div>
                        <div className="text-center">
                          <button
                            onClick={() => setPreviewRotation(0)}
                            className="text-xs text-yellow-600 dark:text-yellow-400 hover:text-yellow-800 dark:hover:text-yellow-200 transition-colors"
                          >
                            Reset
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                )}
                
                <div className="max-h-80 overflow-y-auto">
                  <div className="grid grid-cols-2 gap-2">
                    {[
                      { value: 'line', label: '📏 Line' },
                      { value: 'arrow', label: '➡️ Arrow' },
                      { value: 'double-arrow', label: '↔️ Double Arrow' },
                      { value: 'thick-arrow', label: '🔸 Thick Arrow' },
                      { value: 'curved-arrow', label: '↪️ Curved Arrow' },
                      { value: 'rectangle', label: '⬜ Rectangle' },
                      { value: 'circle', label: '⭕ Circle' },
                      { value: 'triangle', label: '🔺 Triangle' },
                      { value: 'diamond', label: '💎 Diamond' },
                      { value: 'star', label: '⭐ Star' },
                      { value: 'heart', label: '❤️ Heart' },
                      { value: 'pentagon', label: '⬟ Pentagon' },
                      { value: 'hexagon', label: '⬡ Hexagon' },
                    ].map((shape) => (
                      <button
                        key={shape.value}
                        onClick={() => setTrainingShape(shape.value)}
                        className={`p-3 text-center rounded-lg border transition-all touch-manipulation ${
                          trainingShape === shape.value 
                            ? 'border-green-500 bg-green-50 dark:bg-green-900/20' 
                            : 'border-gray-200 dark:border-gray-700 hover:border-green-300'
                        }`}
                      >
                        <div className="text-sm font-medium">{shape.label}</div>
                      </button>
                    ))}
                    
                    <button
                      onClick={() => setTrainingShape('freehand')}
                      className={`p-3 text-center rounded-lg border transition-all col-span-2 touch-manipulation ${
                        trainingShape === 'freehand' 
                          ? 'border-green-500 bg-green-50 dark:bg-green-900/20' 
                          : 'border-gray-200 dark:border-gray-700 hover:border-green-300'
                      }`}
                    >
                      <div className="text-sm font-medium">✏️ Freehand</div>
                    </button>
                  </div>
                </div>

              <div className="flex gap-2 pt-3 border-t border-gray-200 dark:border-gray-700">
                <Button 
                  onClick={() => {
                    setShowQuickCorrection(false);
                    setPendingTraining(null);
                    setTrainingShape('');
                    setPreviewRotation(0);
                    setShowRotationControls(false);
                  }}
                  variant="outline" 
                  size="sm"
                  className="flex-1"
                >
                  Cancel
                </Button>
                <Button 
                  onClick={() => {
                    if (pendingTraining) {
                      // Transform the shape visually on screen
                      const updatedDrawings = [...drawings];
                      const lastIndex = updatedDrawings.length - 1;
                      if (lastIndex >= 0) {
                        const originalDrawing = updatedDrawings[lastIndex];
                        
                        // Update shape type and rotation
                        updatedDrawings[lastIndex] = {
                          ...originalDrawing,
                          shape: trainingShape ? trainingShape as DrawingPath['shape'] : originalDrawing.shape,
                          rotation: previewRotation !== 0 ? previewRotation : originalDrawing.rotation
                        };
                        setDrawings(updatedDrawings);
                      }

                      // Submit training data
                      submitTrainingMutation.mutate({
                        originalShape: pendingTraining.shape,
                        correctedShape: trainingShape || pendingTraining.shape,
                        rotation: previewRotation,
                        points: pendingTraining.points,
                        boundingBox: pendingTraining.bounds || { minX: 0, minY: 0, maxX: 100, maxY: 100 }
                      });

                      // Close dialog and clear state
                      setShowQuickCorrection(false);
                      setPendingTraining(null);
                      setTrainingShape('');
                      setPreviewRotation(0);
                      setShowRotationControls(false);
                      setLastRecognizedShape(null);
                    }
                  }}
                  disabled={(!trainingShape && previewRotation === 0) || submitTrainingMutation.isPending}
                  className={`flex-1 transition-all duration-200 ${
                    (trainingShape && trainingShape !== pendingTraining?.shape) || previewRotation !== 0
                      ? 'bg-orange-600 hover:bg-orange-700' 
                      : 'bg-green-600 hover:bg-green-700'
                  }`}
                >
                  {submitTrainingMutation.isPending ? (
                    <>
                      <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin mr-2" />
                      Updating...
                    </>
                  ) : (trainingShape && trainingShape !== pendingTraining?.shape) || previewRotation !== 0 ? (
                    <>
                      <RefreshCw className="w-4 h-4 mr-2" />
                      {trainingShape && trainingShape !== pendingTraining?.shape 
                        ? `Transform to ${trainingShape}` 
                        : previewRotation !== 0 
                        ? `Rotate ${previewRotation}°` 
                        : 'Apply Changes'}
                    </>
                  ) : (
                    <>
                      <Check className="w-4 h-4 mr-2" />
                      Confirm Correct
                    </>
                  )}
                </Button>
              </div>
              </div>
            )}
          </DialogContent>
        </Dialog>
      </DialogContent>
    </Dialog>
  );
}