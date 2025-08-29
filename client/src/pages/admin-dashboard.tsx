import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Link } from "wouter";
import { format } from "date-fns";
import {
  ClipboardList,
  MessageSquare,
  Download,
  Edit,
  Trash2,
  Archive,
  Merge,
  Save,
  X,
  Plus,
  ArrowLeft,
  Check,
  Eye,
  EyeOff,
  Settings,
  Heart,
  Send,
  ChevronDown,
  ChevronUp,
  UserPlus,
  Calendar,
  Clock,
  User,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import type { Feedback, UpdateFeedback, FeedbackComment } from "@shared/schema";
import { useAzureAuth } from "@/hooks/useAzureAuth";
import { useEffect } from "react";
import { TeamsGuard } from "@/components/TeamsGuard";
import LoginComponent from "@/auth/LoginComponent";

// Mood description helper - using exact labels from MoodSelector component
function getMoodDescription(emoji: string): string {
  const moodMap: { [key: string]: string } = {
    "😊": "Happy",
    "😤": "Frustrated", 
    "🤔": "Confused",
    "💡": "Inspired",
    "🔥": "Excited"
  };
  
  return moodMap[emoji] || emoji;
}

interface EditingFeedback {
  id: string;
  title: string;
  adminComment: string;
  isArchived: boolean;
}

interface AssignmentForm {
  assignedTo: string;
  dueDate: string;
}

// Comments component for displaying feedback comments
function CommentsSection({ feedbackId }: { feedbackId: string }) {
  const { data: comments = [], isLoading } = useQuery<FeedbackComment[]>({
    queryKey: ['/api/feedback', feedbackId, 'comments'],
    queryFn: async () => {
      const response = await fetch(`/api/feedback/${feedbackId}/comments`);
      if (!response.ok) throw new Error('Failed to fetch comments');
      return response.json();
    },
  });

  if (isLoading) {
    return (
      <div className="space-y-2">
        <Skeleton className="h-4 w-full" />
        <Skeleton className="h-4 w-3/4" />
      </div>
    );
  }

  if (comments.length === 0) {
    return (
      <div className="text-sm text-gray-500 italic">
        No comments yet. Be the first to comment!
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {comments.map((comment) => (
        <div key={comment.id} className="bg-white border rounded-lg p-3">
          <div className="flex justify-between items-start mb-2">
            <span className="font-medium text-sm text-gray-900">
              {comment.commenterName || 'Anonymous'}
            </span>
            <span className="text-xs text-gray-500">
              {format(new Date(comment.createdAt), "MMM d, h:mm a")}
            </span>
          </div>
          <p className="text-sm text-gray-700">{comment.comment}</p>
        </div>
      ))}
    </div>
  );
}

export default function AdminDashboard() {
  // Check if we're in Teams mode - ONLY use query parameter, not path
  // Path-based detection was causing browser users on /teams to be treated as Teams mode
  const isTeamsMode = typeof window !== 'undefined' && 
    window.location.search.includes('teams=true');
  
  const { isAuthenticated, isLoading, signIn } = useAzureAuth();
  const [categoryFilter, setCategoryFilter] = useState<string>("all");
  const [currentView, setCurrentView] = useState<string>("recent"); // "recent", "ideas", "confusion", "issues", "needs_assignment", "assigned", "archived"
  const [showArchived, setShowArchived] = useState(false);
  const [editingFeedback, setEditingFeedback] = useState<EditingFeedback | null>(null);
  const [selectedForMerge, setSelectedForMerge] = useState<string[]>([]);
  const [mergeMode, setMergeMode] = useState(false);
  const [expandedComments, setExpandedComments] = useState<Set<string>>(new Set());
  const [newComments, setNewComments] = useState<Record<string, string>>({});
  const [commenterNames, setCommenterNames] = useState<Record<string, string>>({});
  const [lightboxImage, setLightboxImage] = useState<string | null>(null);
  const [assignmentForms, setAssignmentForms] = useState<Record<string, AssignmentForm>>({});
  const [showAssignmentForm, setShowAssignmentForm] = useState<Record<string, boolean>>({});
  const [assignedFilter, setAssignedFilter] = useState<'all' | 'overdue' | 'completed'>('all');
  
  // Team members for assignment
  const teamMembers = ['Simon Hubbard', 'Teresa Poole', 'James Waites', 'Hoani Hunt'];
  const { toast } = useToast();
  const queryClient = useQueryClient();
  
  // Helper function to handle view changes and reset filters
  const handleViewChange = (view: string) => {
    setCurrentView(view);
    setAssignedFilter('all'); // Reset assignment filter when changing views
    setMergeMode(false);
    setSelectedForMerge([]);
  };

  // ALL useQuery hooks must be called before any conditional returns
  // Enable queries if authenticated OR in Teams mode
  const canAccessData = isAuthenticated || isTeamsMode;
  
  const { data: stats, isLoading: statsLoading } = useQuery({
    queryKey: isTeamsMode ? ["/api/feedback/stats?teams=true"] : ["/api/feedback/stats"],
    enabled: canAccessData,
  });
  
  // Assignment stats (show counts in Teams mode, but hide assignment controls)
  const { data: assignmentStats, isLoading: assignmentStatsLoading } = useQuery({
    queryKey: ["/api/assignments/stats"],
    enabled: canAccessData,
  });

  const { data: feedback, isLoading: feedbackLoading } = useQuery<Feedback[]>({
    queryKey: (() => {
      const baseKey = "/api/feedback";
      const params = [];
      if (categoryFilter && categoryFilter !== "all") {
        params.push(`category=${categoryFilter}`);
      }
      if (isTeamsMode) {
        params.push("teams=true");
      }
      return params.length > 0 ? [`${baseKey}?${params.join("&")}`] : [baseKey];
    })(),
    enabled: canAccessData,
  });

  // Filter feedback based on current view and archived status
  // Calculate assignment counts for each category
  const getCategoryAssignmentCounts = () => {
    const counts = {
      ideas: { total: 0, assigned: 0 },
      confusion: { total: 0, assigned: 0 },
      issues: { total: 0, assigned: 0 },
      archived: { total: 0, assigned: 0 },
      all: { total: 0, assigned: 0 }
    };
    
    if (!feedback) return counts;
    
    feedback.forEach(item => {
      const isAssigned = item.assignmentStatus && item.assignmentStatus !== 'unassigned';
      
      if (item.isArchived) {
        counts.archived.total++;
        if (isAssigned) counts.archived.assigned++;
      } else {
        counts.all.total++;
        if (isAssigned) counts.all.assigned++;
        
        if (item.category === 'ideas') {
          counts.ideas.total++;
          if (isAssigned) counts.ideas.assigned++;
        } else if (item.category === 'confusion') {
          counts.confusion.total++;
          if (isAssigned) counts.confusion.assigned++;
        } else if (item.category === 'issues') {
          counts.issues.total++;
          if (isAssigned) counts.issues.assigned++;
        }
      }
    });
    
    return counts;
  };
  
  const categoryAssignmentCounts = getCategoryAssignmentCounts();

  const getFilteredFeedback = () => {
    if (!feedback) return [];
    
    let filtered = feedback;
    
    // Apply view-specific filters
    switch (currentView) {
      case "ideas":
        filtered = feedback.filter(item => item.category === "ideas" && !item.isArchived);
        break;
      case "confusion":
        filtered = feedback.filter(item => item.category === "confusion" && !item.isArchived);
        break;
      case "issues":
        filtered = feedback.filter(item => item.category === "issues" && !item.isArchived);
        break;
      case "archived":
        filtered = feedback.filter(item => item.isArchived);
        break;
      case "assigned":
        filtered = feedback.filter(item => 
          item.assignmentStatus && 
          item.assignmentStatus !== "unassigned" && 
          !item.isArchived
        );
        
        // Apply sub-filter based on assignedFilter state
        if (assignedFilter === 'overdue') {
          filtered = filtered.filter(item => 
            item.dueDate && 
            new Date(item.dueDate) < new Date() && 
            item.assignmentStatus !== 'completed'
          );
        } else if (assignedFilter === 'completed') {
          filtered = filtered.filter(item => 
            item.assignmentStatus === 'completed'
          );
        }
        
        // Sort by due date - earliest first, no due date goes to end
        filtered = filtered.sort((a, b) => {
          const aDate = a.dueDate ? new Date(a.dueDate).getTime() : Infinity;
          const bDate = b.dueDate ? new Date(b.dueDate).getTime() : Infinity;
          return aDate - bDate;
        });
        break;
      case "needs_assignment":
        filtered = feedback.filter(item => 
          (!item.assignmentStatus || item.assignmentStatus === "unassigned") && 
          !item.isArchived
        );
        break;
      case "recent":
        filtered = feedback.filter(item => !item.isArchived)
          .sort((a, b) => new Date(b.submittedAt).getTime() - new Date(a.submittedAt).getTime())
          .slice(0, 10); // Recent 10 items
        break;
      default: // needs_assignment view
        filtered = feedback.filter(item => 
          (!item.assignmentStatus || item.assignmentStatus === "unassigned") && 
          !item.isArchived
        );
        break;
    }
    
    return filtered;
  };
  
  const filteredFeedback = getFilteredFeedback();

  const updateFeedbackMutation = useMutation({
    mutationFn: async ({ id, updates }: { id: string; updates: UpdateFeedback }) => {
      const response = await apiRequest("PATCH", `/api/feedback/${id}`, updates);
      if (!response.ok) throw new Error("Failed to update feedback");
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/feedback"] });
      queryClient.invalidateQueries({ queryKey: ["/api/feedback/stats"] });
      toast({ title: "Feedback updated successfully" });
    },
    onError: () => {
      toast({ title: "Failed to update feedback", variant: "destructive" });
    },
  });

  const deleteFeedbackMutation = useMutation({
    mutationFn: async (id: string) => {
      const response = await apiRequest("DELETE", `/api/feedback/${id}`);
      if (!response.ok) throw new Error("Failed to delete feedback");
      return response.status === 204 ? null : response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/feedback"] });
      queryClient.invalidateQueries({ queryKey: ["/api/feedback/stats"] });
      toast({ title: "Feedback deleted successfully" });
    },
    onError: () => {
      toast({ title: "Failed to delete feedback", variant: "destructive" });
    },
  });

  const mergeFeedbackMutation = useMutation({
    mutationFn: async ({ targetId, sourceId }: { targetId: string; sourceId: string }) => {
      const response = await apiRequest("POST", `/api/feedback/${targetId}/merge/${sourceId}`);
      if (!response.ok) throw new Error("Failed to merge feedback");
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/feedback"] });
      queryClient.invalidateQueries({ queryKey: ["/api/feedback/stats"] });
      setSelectedForMerge([]);
      setMergeMode(false);
      toast({ title: "Feedback merged successfully" });
    },
    onError: () => {
      toast({ title: "Failed to merge feedback", variant: "destructive" });
    },
  });
  
  // Assignment mutation
  const assignFeedbackMutation = useMutation({
    mutationFn: async ({ id, assignedTo, dueDate }: { id: string; assignedTo: string; dueDate?: string }) => {
      const response = await apiRequest("POST", `/api/feedback/${id}/assign`, {
        assignedTo,
        dueDate: dueDate || null,
      });
      if (!response.ok) throw new Error("Failed to assign feedback");
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/feedback"] });
      queryClient.invalidateQueries({ queryKey: ["/api/feedback/stats"] });
      queryClient.invalidateQueries({ queryKey: ["/api/assignments/stats"] });
      setShowAssignmentForm({});
      setAssignmentForms({});
      toast({ title: "Feedback assigned successfully" });
    },
    onError: () => {
      toast({ title: "Failed to assign feedback", variant: "destructive" });
    },
  });

  // Like mutation for admin
  const likeMutation = useMutation<{ count: number; liked: boolean }, Error, string>({
    mutationFn: async (feedbackId: string) => {
      const response = await apiRequest('POST', `/api/feedback/${feedbackId}/like`);
      return await response.json();
    },
    onSuccess: (data: { count: number; liked: boolean }, feedbackId: string) => {
      // Update all relevant query keys
      queryClient.invalidateQueries({ queryKey: ['/api/feedback'] });
      queryClient.invalidateQueries({ queryKey: ['/api/feedback/stats'] });
      
      // Also update the cache directly for immediate UI response
      queryClient.setQueryData(['/api/feedback'], (old: Feedback[] | undefined) => 
        old?.map((item: Feedback) => 
          item.id === feedbackId 
            ? { ...item, likesCount: data.count }
            : item
        ) || []
      );
    },
  });

  // Comment mutation for admin
  const commentMutation = useMutation({
    mutationFn: async ({ feedbackId, comment, commenterName }: { feedbackId: string; comment: string; commenterName?: string }) => {
      const response = await apiRequest('POST', `/api/feedback/${feedbackId}/comments`, { comment, commenterName });
      return await response.json();
    },
    onSuccess: (data, { feedbackId }) => {
      queryClient.invalidateQueries({ queryKey: ['/api/feedback', feedbackId, 'comments'] });
      queryClient.invalidateQueries({ queryKey: ['/api/feedback'] });
      setNewComments(prev => ({ ...prev, [feedbackId]: '' }));
      setCommenterNames(prev => ({ ...prev, [feedbackId]: '' }));
    },
  });

  const getBadgeVariant = (category: string) => {
    switch (category) {
      case "ideas": return "default";
      case "confusion": return "secondary";
      case "issues": return "destructive";
      default: return "outline";
    }
  };

  const getCategoryLabel = (category: string) => {
    switch (category) {
      case "ideas": return "Ideas";
      case "confusion": return "Confusion";
      case "issues": return "Issues";
      default: return category;
    }
  };

  const handleEdit = (item: Feedback) => {
    setEditingFeedback({
      id: item.id,
      title: item.title || "",
      adminComment: item.adminComment || "",
      isArchived: item.isArchived || false,
    });
  };

  const handleSaveEdit = () => {
    if (!editingFeedback) return;
    
    updateFeedbackMutation.mutate({
      id: editingFeedback.id,
      updates: {
        title: editingFeedback.title || undefined,
        adminComment: editingFeedback.adminComment || undefined,
        isArchived: editingFeedback.isArchived,
      },
    });
    setEditingFeedback(null);
  };

  const handleCancelEdit = () => {
    setEditingFeedback(null);
  };

  const handleDelete = (id: string) => {
    deleteFeedbackMutation.mutate(id);
  };

  const handleMergeToggle = (id: string) => {
    setSelectedForMerge(prev => 
      prev.includes(id) 
        ? prev.filter(item => item !== id)
        : [...prev, id]
    );
  };

  // Community feature helpers
  const handleLike = (feedbackId: string) => {
    likeMutation.mutate(feedbackId);
  };

  const handleAddComment = (feedbackId: string) => {
    const comment = newComments[feedbackId]?.trim();
    if (!comment) return;
    
    commentMutation.mutate({
      feedbackId,
      comment,
      commenterName: commenterNames[feedbackId]?.trim() || undefined,
    });
  };

  const toggleComments = (feedbackId: string) => {
    setExpandedComments(prev => {
      const newSet = new Set(prev);
      if (newSet.has(feedbackId)) {
        newSet.delete(feedbackId);
      } else {
        newSet.add(feedbackId);
      }
      return newSet;
    });
  };

  const handleMerge = () => {
    if (selectedForMerge.length !== 2) {
      toast({ title: "Please select exactly 2 items to merge", variant: "destructive" });
      return;
    }

    const [targetId, sourceId] = selectedForMerge;
    mergeFeedbackMutation.mutate({ targetId, sourceId });
  };
  
  // Assignment handlers
  const toggleAssignmentForm = (feedbackId: string) => {
    setShowAssignmentForm(prev => ({
      ...prev,
      [feedbackId]: !prev[feedbackId]
    }));
    
    // Initialize form with current assignment data if exists
    if (!assignmentForms[feedbackId]) {
      const item = filteredFeedback.find(f => f.id === feedbackId);
      setAssignmentForms(prev => ({
        ...prev,
        [feedbackId]: {
          assignedTo: item?.assignedTo || '',
          dueDate: item?.dueDate ? format(new Date(item.dueDate), 'yyyy-MM-dd') : ''
        }
      }));
    }
  };
  
  const updateAssignmentForm = (feedbackId: string, field: keyof AssignmentForm, value: string) => {
    setAssignmentForms(prev => ({
      ...prev,
      [feedbackId]: {
        ...prev[feedbackId],
        [field]: value
      }
    }));
  };
  
  const handleAssign = (feedbackId: string) => {
    const form = assignmentForms[feedbackId];
    if (!form?.assignedTo.trim()) {
      toast({ title: "Please enter a person to assign to", variant: "destructive" });
      return;
    }
    
    assignFeedbackMutation.mutate({
      id: feedbackId,
      assignedTo: form.assignedTo.trim(),
      dueDate: form.dueDate || undefined
    });
  };

  const handleExport = () => {
    if (!feedback) return;
    
    const csvContent = [
      ["Timestamp", "Category", "Title", "Message", "Admin Comment", "Archived", "Screenshot"],
      ...feedback.map(item => [
        format(new Date(item.submittedAt), "d/MM/yyyy HH:mm:ss"),
        item.category,
        item.title || "",
        `"${item.message.replace(/"/g, '""')}"`,
        item.adminComment || "",
        item.isArchived ? "Yes" : "No",
        (item.screenshotUrls && item.screenshotUrls.length > 0) ? item.screenshotUrls.join('; ') : "No screenshots"
      ])
    ].map(row => row.join(",")).join("\n");

    const blob = new Blob([csvContent], { type: "text/csv" });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `feedback-export-${format(new Date(), "d-MM-yyyy")}.csv`;
    a.click();
    window.URL.revokeObjectURL(url);
  };

  const adminContent = (
    <div className="min-h-screen bg-gray-50">
      {/* Lighter Header */}
      <header className="bg-white border-b border-gray-200">
        <div className="flex items-center justify-between p-2">
          <div className="flex items-center space-x-2">
            <ClipboardList className="w-5 h-5 text-primary" />
            <h1 className="text-sm font-medium text-gray-900">Submissions</h1>
            {!isTeamsMode && (
              <Button 
                variant="ghost" 
                size="sm" 
                onClick={handleExport}
                className="text-xs p-1.5 ml-1"
                title="Export all feedback to CSV (includes archived items)"
              >
                <Download className="w-3 h-3" />
              </Button>
            )}
          </div>
          <div className="flex space-x-1">
            <Button variant="default" size="sm" asChild className="bg-blue-600 hover:bg-blue-700 text-white">
              <Link href={isTeamsMode ? "/?teams=true" : "/"}>
                <MessageSquare className="w-3 h-3 mr-1" />
                Submit Feedback
              </Link>
            </Button>
            {!isTeamsMode && (
              <Button variant="ghost" size="sm" asChild className="opacity-50 hover:opacity-80 ml-2">
                <Link href="/training">
                  <Settings className="w-3 h-3" />
                </Link>
              </Button>
            )}
          </div>
        </div>
      </header>

      <div className="p-3 space-y-4">
        {/* Navigation Tabs */}
        <div className="flex flex-col lg:flex-row lg:justify-between lg:items-center gap-2">
          {/* Main content tabs */}
          <div className="flex space-x-1 overflow-x-auto scrollbar-hide">
            <Button
              variant={currentView === "recent" ? "default" : "outline"}
              size="sm"
              onClick={() => handleViewChange("recent")}
              className="whitespace-nowrap"
            >
              Recent
            </Button>
            
            {[
              { id: "ideas", label: "Ideas", count: (stats as any)?.ideas },
              { id: "confusion", label: "Confusion", count: (stats as any)?.confusion },
              { id: "issues", label: "Issues", count: (stats as any)?.issues },
            ].map((tab) => {
              const assignmentCount = categoryAssignmentCounts[tab.id as keyof typeof categoryAssignmentCounts];
              return (
                <Button
                  key={tab.id}
                  variant={currentView === tab.id ? "default" : "outline"}
                  size="sm"
                  onClick={() => handleViewChange(tab.id)}
                  className="whitespace-nowrap"
                >
                  {tab.label}
                  <Badge variant="secondary" className="ml-1 text-xs">
                    {tab.count || 0}
                  </Badge>
                </Button>
              );
            })}
          </div>

          {/* Admin workflow tabs - right side on desktop, below on mobile */}
          {!isTeamsMode && (
            <div className="flex space-x-1 bg-gray-50 rounded-md p-1 w-fit mx-auto lg:mx-0">
              <div className="flex">
                <Button
                  variant={currentView === "needs_assignment" ? "default" : "ghost"}
                  size="sm"
                  onClick={() => handleViewChange("needs_assignment")}
                  className="whitespace-nowrap rounded-r-none border-r-0 text-xs"
                >
                  Unassigned
                  <Badge variant="secondary" className="ml-1 text-xs">
                    {categoryAssignmentCounts.all.total - categoryAssignmentCounts.all.assigned || 0}
                  </Badge>
                </Button>
                <Button
                  variant={currentView === "assigned" ? "default" : "ghost"}
                  size="sm"
                  onClick={() => handleViewChange("assigned")}
                  className="whitespace-nowrap rounded-l-none text-xs"
                >
                  Assigned
                  <Badge variant="secondary" className="ml-1 text-xs">
                    {(assignmentStats as any)?.total || 0}
                  </Badge>
                </Button>
              </div>
              
              <Button
                variant={currentView === "archived" ? "default" : "ghost"}
                size="sm"
                onClick={() => handleViewChange("archived")}
                className="whitespace-nowrap text-xs"
              >
                Archived
                <Badge variant="secondary" className="ml-1 text-xs">
                  {(stats as any)?.archived || 0}
                </Badge>
              </Button>
            </div>
          )}
        </div>

        {/* Stats Overview (only show on dashboard view) */}
        {currentView === "dashboard" && (
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {statsLoading ? (
              Array.from({ length: 4 }).map((_, i) => (
                <Card key={i} className="cursor-pointer hover:bg-gray-50" onClick={() => handleViewChange(["ideas", "confusion", "issues", "archived"][i])}>
                  <CardContent className="p-3">
                    <Skeleton className="h-6 w-full mb-1" />
                    <Skeleton className="h-3 w-12" />
                  </CardContent>
                </Card>
              ))
            ) : (
              <>
                <Card className="cursor-pointer hover:bg-gray-50" onClick={() => handleViewChange("ideas")}>
                  <CardContent className="p-3">
                    <div className="text-lg font-bold text-blue-600">{(stats as any)?.ideas || 0}</div>
                    <p className="text-xs text-gray-600">Ideas</p>
                  </CardContent>
                </Card>
                <Card className="cursor-pointer hover:bg-gray-50" onClick={() => handleViewChange("confusion")}>
                  <CardContent className="p-3">
                    <div className="text-lg font-bold text-yellow-600">{(stats as any)?.confusion || 0}</div>
                    <p className="text-xs text-gray-600">Confusion</p>
                  </CardContent>
                </Card>
                <Card className="cursor-pointer hover:bg-gray-50" onClick={() => handleViewChange("issues")}>
                  <CardContent className="p-3">
                    <div className="text-lg font-bold text-red-600">{(stats as any)?.issues || 0}</div>
                    <p className="text-xs text-gray-600">Issues</p>
                  </CardContent>
                </Card>
                <Card className="cursor-pointer hover:bg-gray-50" onClick={() => handleViewChange("archived")}>
                  <CardContent className="p-3">
                    <div className="text-lg font-bold text-gray-600">{(stats as any)?.archived || 0}</div>
                    <p className="text-xs text-gray-600">Archived</p>
                  </CardContent>
                </Card>
              </>
            )}
          </div>
        )}

        {/* Actions (only show for category views, not recent, and not in Teams mode) */}
        {currentView !== "dashboard" && currentView !== "recent" && currentView !== "needs_assignment" && !isTeamsMode && (
          <div className="flex justify-between items-center">
            <div className="flex items-center gap-3">
              <h2 className="text-lg font-semibold capitalize">{currentView}</h2>
              
              {/* Category assignment counts */}
              {(['ideas', 'confusion', 'issues'].includes(currentView)) && (() => {
                const assignmentCount = categoryAssignmentCounts[currentView as keyof typeof categoryAssignmentCounts];
                if (assignmentCount) {
                  return (
                    <Badge variant="outline" className="text-xs">
                      {assignmentCount.assigned}/{assignmentCount.total} assigned
                    </Badge>
                  );
                }
                return null;
              })()}
              
              {/* Assigned page status badges - clickable filters */}
              {currentView === "assigned" && (() => {
                // Calculate counts from all assigned items (before sub-filtering)
                const allAssigned = feedback ? feedback.filter(item => 
                  item.assignmentStatus && 
                  item.assignmentStatus !== "unassigned" && 
                  !item.isArchived
                ) : [];
                
                const overdue = allAssigned.filter(item => 
                  item.dueDate && 
                  new Date(item.dueDate) < new Date() && 
                  item.assignmentStatus !== 'completed'
                ).length;
                
                const completed = allAssigned.filter(item => 
                  item.assignmentStatus === 'completed'
                ).length;
                
                return (
                  <div className="flex items-center">
                    <div className="inline-flex bg-gray-50 border border-gray-200 rounded-md p-0.5">
                      <button
                        onClick={() => setAssignedFilter('all')}
                        className={`text-xs px-2 py-0.5 rounded transition-colors ${
                          assignedFilter === 'all'
                            ? 'bg-white text-gray-900 shadow-sm border border-gray-200'
                            : 'text-gray-600 hover:text-gray-900 hover:bg-gray-100'
                        }`}
                      >
                        All ({allAssigned.length})
                      </button>
                      {overdue > 0 && (
                        <button
                          onClick={() => setAssignedFilter('overdue')}
                          className={`text-xs px-2 py-0.5 rounded ml-0.5 transition-colors ${
                            assignedFilter === 'overdue'
                              ? 'bg-red-500 text-white shadow-sm'
                              : 'text-red-600 hover:bg-red-50'
                          }`}
                        >
                          Overdue ({overdue})
                        </button>
                      )}
                      {completed > 0 && (
                        <button
                          onClick={() => setAssignedFilter('completed')}
                          className={`text-xs px-2 py-0.5 rounded ml-0.5 transition-colors ${
                            assignedFilter === 'completed'
                              ? 'bg-green-500 text-white shadow-sm'
                              : 'text-green-600 hover:bg-green-50'
                          }`}
                        >
                          Done ({completed})
                        </button>
                      )}
                    </div>
                  </div>
                );
              })()}
            </div>
          </div>
        )}

        {/* Feedback List */}
        <Card>
          <div className="p-4 border-b border-gray-200">
            <div className="flex items-center justify-between">
              <h3 className="font-medium text-gray-900">
                {showArchived ? "Archived Feedback" : "Active Feedback"}
                {mergeMode && (
                  <span className="ml-2 text-sm text-blue-600">
                    (Select 2 items to merge - {selectedForMerge.length}/2 selected)
                  </span>
                )}
              </h3>
              
              {/* Content actions */}
              {/* Merge mode controls - content-specific actions */}
              {currentView !== "archived" && !isTeamsMode && (
                <div className="flex items-center gap-1">
                  <Button 
                    variant={mergeMode ? "default" : "ghost"} 
                    size="sm" 
                    onClick={() => {
                      setMergeMode(!mergeMode);
                      setSelectedForMerge([]);
                    }}
                    className="text-xs"
                  >
                    <Merge className="w-3 h-3 mr-1" />
                    {mergeMode ? "Cancel" : "Merge"}
                  </Button>
                  
                  {mergeMode && selectedForMerge.length === 2 && (
                    <Button size="sm" onClick={handleMerge} className="text-xs">
                      <Check className="w-3 h-3 mr-1" />
                      Merge
                    </Button>
                  )}
                </div>
              )}
            </div>
          </div>
          
          <div className="divide-y divide-gray-200">
            {feedbackLoading ? (
              Array.from({ length: 3 }).map((_, i) => (
                <div key={i} className="p-4 space-y-3">
                  <div className="flex items-center space-x-2">
                    <Skeleton className="h-5 w-16" />
                    <Skeleton className="h-4 w-20" />
                  </div>
                  <Skeleton className="h-4 w-full" />
                  <Skeleton className="h-3 w-1/2" />
                </div>
              ))
            ) : filteredFeedback.length === 0 ? (
              <div className="p-8 text-center text-gray-500">
                <MessageSquare className="w-12 h-12 mx-auto mb-4 text-gray-300" />
                <h3 className="text-lg font-medium text-gray-900 mb-2">
                  {showArchived ? "No archived feedback" : "No active feedback"}
                </h3>
                <p>
                  {showArchived 
                    ? "Archived feedback will appear here." 
                    : "Feedback submissions will appear here once glaziers start sharing their thoughts."
                  }
                </p>
              </div>
            ) : (
              filteredFeedback.map((item) => (
                <div key={item.id} className={`p-3 sm:p-4 transition-colors border-l-4 ${
                  mergeMode && selectedForMerge.includes(item.id) 
                    ? "border-l-blue-500 bg-blue-50" 
                    : item.isArchived 
                      ? "border-l-gray-400 hover:bg-gray-50" 
                      : item.assignmentStatus && item.assignmentStatus !== 'unassigned'
                        ? (item.dueDate && new Date(item.dueDate) < new Date() && item.assignmentStatus !== 'completed'
                          ? "border-l-red-500 bg-red-50 hover:bg-red-100"
                          : "border-l-green-500 bg-green-50 hover:bg-green-100")
                        : "border-l-transparent hover:border-l-primary hover:bg-gray-50"
                }`}>
                  <div className="space-y-3">
                    {/* Header with actions */}
                    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between space-y-2 sm:space-y-0">
                      <div className="flex items-center space-x-2 flex-wrap">
                        {mergeMode && !isTeamsMode && (
                          <Checkbox 
                            checked={selectedForMerge.includes(item.id)}
                            onCheckedChange={() => handleMergeToggle(item.id)}
                          />
                        )}
                        <Badge variant={getBadgeVariant(item.category)} className="text-xs">
                          {getCategoryLabel(item.category)}
                        </Badge>
                        <span className="text-xs text-gray-500">
                          {format(new Date(item.submittedAt), "d/MM/yyyy, h:mm a")}
                        </span>
                        {item.isArchived && (
                          <Badge variant="outline" className="text-xs">
                            <Archive className="w-3 h-3 mr-1" />
                            Archived
                          </Badge>
                        )}
                      </div>
                      
                      {!mergeMode && !isTeamsMode && (
                        <div className="flex items-center space-x-1">
                          <Button 
                            variant="ghost" 
                            size="sm"
                            onClick={() => toggleAssignmentForm(item.id)}
                            className="text-blue-600 hover:text-blue-700 hover:bg-blue-50"
                          >
                            <UserPlus className="w-4 h-4" />
                          </Button>
                          <Button 
                            variant="ghost" 
                            size="sm" 
                            onClick={() => handleEdit(item)}
                            disabled={editingFeedback?.id === item.id}
                          >
                            <Edit className="w-4 h-4" />
                          </Button>
                          <Button 
                            variant="ghost" 
                            size="sm" 
                            onClick={() => handleDelete(item.id)}
                          >
                            <Trash2 className="w-4 h-4" />
                          </Button>
                        </div>
                      )}
                    </div>
                    
                    {/* Editing mode */}
                    {editingFeedback?.id === item.id ? (
                      <div className="space-y-3 p-3 bg-blue-50 rounded">
                        <div>
                          <label className="text-sm font-medium text-gray-700">Title</label>
                          <Input
                            placeholder="Add a title..."
                            value={editingFeedback.title}
                            onChange={(e) => setEditingFeedback({
                              ...editingFeedback,
                              title: e.target.value
                            })}
                          />
                        </div>
                        <div>
                          <label className="text-sm font-medium text-gray-700">Admin Comment</label>
                          <Textarea
                            placeholder="Add admin notes..."
                            value={editingFeedback.adminComment}
                            onChange={(e) => setEditingFeedback({
                              ...editingFeedback,
                              adminComment: e.target.value
                            })}
                          />
                        </div>
                        <div className="flex items-center space-x-2">
                          <Checkbox 
                            id="archive-checkbox"
                            checked={editingFeedback.isArchived}
                            onCheckedChange={(checked) => setEditingFeedback({
                              ...editingFeedback,
                              isArchived: !!checked
                            })}
                          />
                          <label htmlFor="archive-checkbox" className="text-sm">Archive this feedback</label>
                        </div>
                        <div className="flex space-x-2">
                          <Button size="sm" onClick={handleSaveEdit}>
                            <Save className="w-4 h-4 mr-1" />
                            Save
                          </Button>
                          <Button variant="outline" size="sm" onClick={handleCancelEdit}>
                            <X className="w-4 h-4 mr-1" />
                            Cancel
                          </Button>
                        </div>
                      </div>
                    ) : null}
                    
                    {/* Assignment Controls - only show for admin, not Teams mode */}
                    {!isTeamsMode && !editingFeedback && (
                      <div className="border-t pt-3">
                        {/* Current Assignment Display */}
                        {item.assignmentStatus && item.assignmentStatus !== 'unassigned' && (
                          <div className="flex flex-wrap items-center gap-2 mb-2">
                            <Badge variant="outline" className="text-xs">
                              <User className="w-3 h-3 mr-1" />
                              {item.assignedTo || 'Unassigned'}
                            </Badge>
                            <Badge 
                              variant={item.assignmentStatus === 'completed' ? 'default' : 
                                     item.assignmentStatus === 'in_progress' ? 'secondary' : 'outline'} 
                              className="text-xs"
                            >
                              {item.assignmentStatus?.replace('_', ' ')}
                            </Badge>
                            {item.dueDate && (
                              <Badge variant="outline" className="text-xs">
                                <Calendar className="w-3 h-3 mr-1" />
                                Due: {format(new Date(item.dueDate), 'MMM d, yyyy')}
                              </Badge>
                            )}
                            {item.dueDate && new Date(item.dueDate) < new Date() && item.assignmentStatus !== 'completed' && (
                              <Badge variant="destructive" className="text-xs">
                                <Clock className="w-3 h-3 mr-1" />
                                Overdue
                              </Badge>
                            )}
                          </div>
                        )}
                        
                        
                        {/* Assignment Form */}
                        {showAssignmentForm[item.id] && (
                          <div className="mt-3 p-3 bg-green-50 border border-green-200 rounded">
                            <div className="space-y-3">
                              <div>
                                <label className="text-sm font-medium text-gray-700 mb-2 block">Assign to</label>
                                <div className="grid grid-cols-2 gap-2">
                                  {teamMembers.map((member) => (
                                    <Button
                                      key={member}
                                      variant={assignmentForms[item.id]?.assignedTo === member ? "default" : "outline"}
                                      size="sm"
                                      onClick={() => updateAssignmentForm(item.id, 'assignedTo', member)}
                                      className="text-left justify-start h-auto py-2 px-3"
                                      data-testid={`button-assign-${member.toLowerCase().replace(' ', '-')}-${item.id}`}
                                    >
                                      <User className="w-4 h-4 mr-2" />
                                      {member}
                                    </Button>
                                  ))}
                                </div>
                              </div>
                              <div>
                                <label className="text-sm font-medium text-gray-700">Due Date</label>
                                <Input
                                  type="date"
                                  value={assignmentForms[item.id]?.dueDate || ''}
                                  onChange={(e) => updateAssignmentForm(item.id, 'dueDate', e.target.value)}
                                  className="mt-1"
                                  data-testid={`input-due-date-${item.id}`}
                                />
                              </div>
                            </div>
                            <div className="flex space-x-2 mt-3">
                              <Button 
                                size="sm" 
                                onClick={() => handleAssign(item.id)}
                                disabled={assignFeedbackMutation.isPending}
                                data-testid={`button-assign-${item.id}`}
                              >
                                <UserPlus className="w-4 h-4 mr-1" />
                                {assignFeedbackMutation.isPending ? 'Assigning...' : 'Assign'}
                              </Button>
                              <Button 
                                variant="outline" 
                                size="sm" 
                                onClick={() => setShowAssignmentForm(prev => ({ ...prev, [item.id]: false }))}
                              >
                                Cancel
                              </Button>
                            </div>
                          </div>
                        )}
                      </div>
                    )}
                    
                    {!editingFeedback && (
                      <div className="space-y-3">
                        {/* Title */}
                        {item.title && (
                          <h4 className="font-medium text-gray-900">{item.title}</h4>
                        )}

                        {/* Message and mood */}
                        <div className="flex items-start justify-between">
                          <p className="text-gray-900 text-sm sm:text-base leading-relaxed flex-1">{item.message}</p>
                          {item.mood && (
                            <div className="relative group ml-4">
                              <div 
                                className="flex items-center gap-2 bg-yellow-50 px-3 py-1 rounded-full cursor-help"
                                title={getMoodDescription(item.mood)}
                              >
                                <span className="text-lg">{item.mood}</span>
                                <span className="text-xs text-yellow-700 font-medium">mood</span>
                              </div>
                              {/* Custom tooltip */}
                              <div className="absolute z-10 bottom-full left-1/2 transform -translate-x-1/2 mb-2 px-3 py-2 bg-gray-900 text-white text-sm rounded-md opacity-0 group-hover:opacity-100 transition-opacity duration-200 pointer-events-none whitespace-nowrap">
                                {getMoodDescription(item.mood)}
                                <div className="absolute top-full left-1/2 transform -translate-x-1/2 border-4 border-transparent border-t-gray-900"></div>
                              </div>
                            </div>
                          )}
                        </div>

                        {/* Admin comment */}
                        {item.adminComment && (
                          <div className="bg-green-50 border-l-4 border-green-400 p-3 rounded">
                            <p className="text-sm text-gray-700">
                              <strong>Admin Note:</strong> {item.adminComment}
                            </p>
                          </div>
                        )}
                        
                        {/* Screenshots */}
                        {item.screenshotUrls && item.screenshotUrls.length > 0 && (
                          <div className="bg-gray-50 rounded-lg p-3">
                            <p className="text-xs text-gray-600 mb-2">
                              Attached Screenshot{item.screenshotUrls.length > 1 ? 's' : ''}:
                            </p>
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                              {item.screenshotUrls.map((url, index) => (
                                <div key={index} className="group relative">
                                  {url && !url.includes('example.com') ? (
                                    // Real screenshot
                                    <>
                                      <img 
                                        src={url} 
                                        alt={`Feedback screenshot ${index + 1}`} 
                                        className="w-full h-40 object-cover rounded border cursor-pointer hover:shadow-md transition-shadow group-hover:opacity-90"
                                        onClick={() => setLightboxImage(url)}
                                        onError={(e) => {
                                          const img = e.target as HTMLImageElement;
                                          img.src = 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iMjAwIiBoZWlnaHQ9IjE2MCIgdmlld0JveD0iMCAwIDIwMCAxNjAiIGZpbGw9Im5vbmUiIHhtbG5zPSJodHRwOi8vd3d3LnczLm9yZy8yMDAwL3N2ZyI+PHJlY3Qgd2lkdGg9IjIwMCIgaGVpZ2h0PSIxNjAiIGZpbGw9IiNmM2Y0ZjYiLz48cGF0aCBkPSJNNjAgODBMMTAwIDQwTDE0MCA4MEwxNjAgNjBMMTIwIDEwMEw4MCA2MEw2MCA4MFoiIGZpbGw9IiM5Y2EzYWYiLz48dGV4dCB4PSIxMDAiIHk9IjkwIiB0ZXh0LWFuY2hvcj0ibWlkZGxlIiBmaWxsPSIjNjM3MzgwIiBmb250LXNpemU9IjEyIj5JbWFnZSBub3QgYXZhaWxhYmxlPC90ZXh0Pjwvc3ZnPg==';
                                          img.className = "w-full h-40 object-contain rounded border bg-gray-100";
                                        }}
                                      />
                                      <div 
                                        className="absolute inset-0 bg-black bg-opacity-0 group-hover:bg-opacity-10 transition-all rounded flex items-center justify-center cursor-pointer"
                                        onClick={() => setLightboxImage(url)}
                                      >
                                        <span className="text-white bg-black bg-opacity-50 px-2 py-1 rounded text-xs opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none">
                                          Click to view full size
                                        </span>
                                      </div>
                                    </>
                                  ) : (
                                    // Test/placeholder URL
                                    <div className="w-full h-40 rounded border bg-gray-100 flex items-center justify-center text-gray-500">
                                      <div className="text-center">
                                        <p className="text-sm">📸 Test screenshot placeholder</p>
                                        <p className="text-xs mt-1">{url}</p>
                                      </div>
                                    </div>
                                  )}
                                </div>
                              ))}
                            </div>
                          </div>
                        )}

                        {/* Community Features - Likes and Comments */}
                        <div className="border-t pt-3 mt-3">
                          {/* Submitter and interaction row */}
                          <div className="flex items-center justify-between text-sm">
                            <div className="flex items-center space-x-4 text-gray-600">
                              {item.submitterName && (
                                <span>By: {item.submitterName}</span>
                              )}
                              <button
                                className="flex items-center space-x-1 text-gray-500 hover:text-red-500 transition-colors"
                                onClick={() => !likeMutation.isPending && handleLike(item.id)}
                                disabled={likeMutation.isPending}
                              >
                                <Heart className={`w-4 h-4 ${item.likesCount > 0 ? 'text-red-500 fill-current' : ''}`} />
                                <span>{item.likesCount || 0}</span>
                              </button>
                            </div>
                            
                            <div className="flex items-center space-x-3">
                              {item.commentsCount > 0 && (
                                <Button 
                                  variant="ghost" 
                                  size="sm"
                                  onClick={() => toggleComments(item.id)}
                                  className="text-gray-500 hover:text-blue-500 p-1 h-auto"
                                >
                                  <MessageSquare className="w-4 h-4 mr-1" />
                                  <span>{item.commentsCount}</span>
                                </Button>
                              )}
                            </div>
                          </div>

                          {/* Simple comment input */}
                          <div className="mt-3 flex space-x-2">
                            <Input
                              placeholder="Add a comment..."
                              value={newComments[item.id] || ''}
                              onChange={(e) => setNewComments(prev => ({ 
                                ...prev, 
                                [item.id]: e.target.value 
                              }))}
                              onKeyPress={(e) => {
                                if (e.key === 'Enter') {
                                  handleAddComment(item.id);
                                }
                              }}
                              className="flex-1 text-sm"
                            />
                            <Button 
                              size="sm"
                              onClick={() => handleAddComment(item.id)}
                              disabled={commentMutation.isPending || !newComments[item.id]?.trim()}
                              className="bg-blue-600 hover:bg-blue-700 text-white"
                            >
                              <Send className="w-4 h-4" />
                            </Button>
                          </div>

                          {/* Comments Section */}
                          {expandedComments.has(item.id) && (
                            <div className="mt-3 border-t pt-3">
                              <CommentsSection feedbackId={item.id} />
                            </div>
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>

          {filteredFeedback.length > 0 && (
            <div className="p-4 border-t border-gray-200 text-center">
              <p className="text-sm text-gray-500">
                Showing {filteredFeedback.length} {showArchived ? "archived" : "active"} feedback item{filteredFeedback.length !== 1 ? 's' : ''}
              </p>
            </div>
          )}
        </Card>
      </div>
      
      {/* Lightbox Modal */}
      <Dialog open={!!lightboxImage} onOpenChange={() => setLightboxImage(null)}>
        <DialogContent className="max-w-[95vw] max-h-[95vh] p-0 border-0 bg-black/90 [&>button]:hidden">
          <DialogHeader className="sr-only">
            <DialogTitle>Screenshot</DialogTitle>
          </DialogHeader>
          {lightboxImage && (
            <div className="relative w-full h-full min-h-[50vh] flex items-center justify-center p-4">
              <img 
                src={lightboxImage} 
                alt="Screenshot" 
                className="max-w-full max-h-[90vh] object-contain rounded cursor-pointer"
                onClick={() => setLightboxImage(null)}
              />
              <Button
                variant="outline"
                size="sm"
                className="absolute top-4 right-4 bg-white/20 hover:bg-white/30 text-white border-white/30 hover:border-white/50"
                onClick={() => setLightboxImage(null)}
              >
                <X className="w-4 h-4" />
              </Button>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );

  // Show loading state during authentication check
  if (isLoading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto"></div>
          <p className="mt-4 text-sm text-gray-600">Loading...</p>
        </div>
      </div>
    );
  }

  // For Teams mode, require Teams-only access first
  if (isTeamsMode) {
    return (
      <TeamsGuard allowBrowserAccess={false}>
        {adminContent}
      </TeamsGuard>
    );
  }

  // If not authenticated for regular admin access, redirect to login
  if (!isAuthenticated) {
    return <LoginComponent />;
  }

  // For regular admin access, allow browser access
  return adminContent;
}