import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Link } from "wouter";
import { format } from "date-fns";
import {
  ClipboardList,
  MessageSquare,
  Settings,
  MessageCircle,
  Archive,
  Download,
  MoreHorizontal,
  Lightbulb,
  AlertTriangle,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import type { Feedback } from "@shared/schema";

export default function AdminDashboard() {
  const [categoryFilter, setCategoryFilter] = useState<string>("all");

  const { data: stats, isLoading: statsLoading } = useQuery({
    queryKey: ["/api/feedback/stats"],
  });

  const { data: feedback, isLoading: feedbackLoading } = useQuery<Feedback[]>({
    queryKey: ["/api/feedback", categoryFilter],
    queryFn: async () => {
      const response = await fetch(
        categoryFilter && categoryFilter !== "all"
          ? `/api/feedback?category=${categoryFilter}`
          : "/api/feedback"
      );
      if (!response.ok) throw new Error("Failed to fetch feedback");
      return response.json();
    },
  });

  const getBadgeVariant = (category: string) => {
    switch (category) {
      case "ideas":
        return "success";
      case "confusion":
        return "warning";
      case "issues":
        return "error";
      default:
        return "default";
    }
  };

  const getCategoryLabel = (category: string) => {
    switch (category) {
      case "ideas":
        return "Ideas";
      case "confusion":
        return "Confusion";
      case "issues":
        return "Issues";
      default:
        return category;
    }
  };

  const handleExport = () => {
    if (!feedback) return;
    
    const csvContent = [
      ["Timestamp", "Category", "Message", "Screenshot"],
      ...feedback.map(item => [
        format(new Date(item.submittedAt), "yyyy-MM-dd HH:mm:ss"),
        item.category,
        `"${item.message.replace(/"/g, '""')}"`,
        (item.screenshotUrls && item.screenshotUrls.length > 0) ? item.screenshotUrls.join('; ') : "No screenshots"
      ])
    ].map(row => row.join(",")).join("\n");

    const blob = new Blob([csvContent], { type: "text/csv" });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `feedback-export-${format(new Date(), "yyyy-MM-dd")}.csv`;
    a.click();
    window.URL.revokeObjectURL(url);
  };

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Mobile Navigation Header */}
      <header className="bg-white border-b border-gray-200 sticky top-0 z-50">
        <div className="flex items-center justify-between p-3 sm:p-4">
          <div className="flex items-center space-x-2 flex-1 min-w-0">
            <ClipboardList className="w-5 h-5 sm:w-6 sm:h-6 text-primary flex-shrink-0" />
            <h1 className="text-base sm:text-lg font-semibold text-gray-900 truncate">AroFlo Admin Dashboard</h1>
          </div>
          <div className="flex space-x-1 sm:space-x-2 flex-shrink-0">
            <Button variant="outline" size="sm" className="text-xs sm:text-sm px-2 py-1.5 sm:px-3 focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2" asChild>
              <Link href="/">
                <MessageSquare className="w-3 h-3 sm:w-4 sm:h-4 mr-0 sm:mr-1" />
                <span className="hidden sm:inline">Submit</span>
              </Link>
            </Button>
            <Button size="sm" className="text-xs sm:text-sm px-2 py-1.5 sm:px-3 hidden sm:flex">
              <Settings className="w-3 h-3 sm:w-4 sm:h-4 mr-1" />
              Admin
            </Button>
          </div>
        </div>
      </header>

      <div className="max-w-6xl mx-auto p-4 space-y-6">
        {/* Dashboard Header */}
        <div className="flex flex-col space-y-4">
          <div className="text-center sm:text-left">
            <h2 className="text-xl sm:text-2xl font-semibold text-gray-900">Field Feedback Dashboard</h2>
            <p className="text-gray-600 mt-1 text-sm sm:text-base">Monitor and analyze feedback from AroFlo field teams</p>
          </div>
          
          {/* Filter Controls */}
          <div className="flex flex-col sm:flex-row space-y-2 sm:space-y-0 sm:space-x-3 sm:items-center sm:justify-between">
            <div className="flex flex-col sm:flex-row space-y-2 sm:space-y-0 sm:space-x-2">
              <Select value={categoryFilter} onValueChange={setCategoryFilter}>
                <SelectTrigger className="w-full sm:w-48">
                  <SelectValue placeholder="All Categories" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Categories</SelectItem>
                  <SelectItem value="ideas">Ideas & Suggestions</SelectItem>
                  <SelectItem value="confusion">Questions & Confusion</SelectItem>
                  <SelectItem value="issues">Issues & Problems</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="flex space-x-2">
              <Button variant="outline" onClick={handleExport} disabled={!feedback?.length} className="text-xs sm:text-sm">
                <Download className="w-3 h-3 sm:w-4 sm:h-4 mr-1 sm:mr-2" />
                Export CSV
              </Button>
            </div>
          </div>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 sm:gap-4">
          <Card>
            <CardContent className="p-3 sm:p-4">
              <div className="flex items-center space-x-3">
                <div className="p-2 bg-blue-100 rounded-lg flex-shrink-0">
                  <MessageSquare className="w-4 h-4 sm:w-5 sm:h-5 text-blue-600" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-xs sm:text-sm text-gray-600 truncate">Total Feedback</p>
                  {statsLoading ? (
                    <Skeleton className="h-6 sm:h-8 w-8 sm:w-12" />
                  ) : (
                    <p className="text-lg sm:text-2xl font-semibold text-gray-900">{stats?.total || 0}</p>
                  )}
                </div>
              </div>
            </CardContent>
          </Card>
          
          <Card>
            <CardContent className="p-3 sm:p-4">
              <div className="flex items-center space-x-3">
                <div className="p-2 bg-green-100 rounded-lg flex-shrink-0">
                  <Lightbulb className="w-4 h-4 sm:w-5 sm:h-5 text-green-600" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-xs sm:text-sm text-gray-600 truncate">Ideas</p>
                  {statsLoading ? (
                    <Skeleton className="h-6 sm:h-8 w-8 sm:w-12" />
                  ) : (
                    <p className="text-lg sm:text-2xl font-semibold text-gray-900">{stats?.ideas || 0}</p>
                  )}
                </div>
              </div>
            </CardContent>
          </Card>
          
          <Card>
            <CardContent className="p-3 sm:p-4">
              <div className="flex items-center space-x-3">
                <div className="p-2 bg-yellow-100 rounded-lg flex-shrink-0">
                  <MessageCircle className="w-4 h-4 sm:w-5 sm:h-5 text-yellow-600" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-xs sm:text-sm text-gray-600 truncate">Questions</p>
                  {statsLoading ? (
                    <Skeleton className="h-6 sm:h-8 w-8 sm:w-12" />
                  ) : (
                    <p className="text-lg sm:text-2xl font-semibold text-gray-900">{stats?.confusion || 0}</p>
                  )}
                </div>
              </div>
            </CardContent>
          </Card>
          
          <Card>
            <CardContent className="p-3 sm:p-4">
              <div className="flex items-center space-x-3">
                <div className="p-2 bg-red-100 rounded-lg flex-shrink-0">
                  <AlertTriangle className="w-4 h-4 sm:w-5 sm:h-5 text-red-600" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-xs sm:text-sm text-gray-600 truncate">Issues</p>
                  {statsLoading ? (
                    <Skeleton className="h-6 sm:h-8 w-8 sm:w-12" />
                  ) : (
                    <p className="text-lg sm:text-2xl font-semibold text-gray-900">{stats?.issues || 0}</p>
                  )}
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Feedback List */}
        <Card>
          <div className="p-4 border-b border-gray-200">
            <h3 className="font-medium text-gray-900">Recent Feedback</h3>
          </div>
          
          <div className="divide-y divide-gray-200">
            {feedbackLoading ? (
              // Loading skeletons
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
            ) : feedback?.length === 0 ? (
              <div className="p-8 text-center text-gray-500">
                <MessageSquare className="w-12 h-12 mx-auto mb-4 text-gray-300" />
                <h3 className="text-lg font-medium text-gray-900 mb-2">No feedback yet</h3>
                <p>Feedback submissions will appear here once glaziers start sharing their thoughts.</p>
              </div>
            ) : (
              feedback?.map((item) => (
                <div key={item.id} className="p-3 sm:p-4 hover:bg-gray-50 transition-colors border-l-4 border-l-transparent hover:border-l-primary">
                  <div className="space-y-3">
                    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between space-y-2 sm:space-y-0">
                      <div className="flex items-center space-x-2 flex-wrap">
                        <Badge variant={getBadgeVariant(item.category)} className="text-xs">
                          {getCategoryLabel(item.category)}
                        </Badge>
                        <span className="text-xs text-gray-500">
                          {format(new Date(item.submittedAt), "MMM d, h:mm a")}
                        </span>
                      </div>
                    </div>
                    
                    <div className="space-y-3">
                      <div className="flex items-start justify-between">
                        <p className="text-gray-900 text-sm sm:text-base leading-relaxed flex-1">{item.message}</p>
                        {item.mood && (
                          <div className="flex items-center gap-2 ml-4 bg-yellow-50 px-3 py-1 rounded-full">
                            <span className="text-lg">{item.mood}</span>
                            <span className="text-xs text-yellow-700 font-medium">mood</span>
                          </div>
                        )}
                      </div>
                      
                      {item.screenshotUrls && item.screenshotUrls.length > 0 && (
                        <div className="bg-gray-50 rounded-lg p-3">
                          <p className="text-xs text-gray-600 mb-2">
                            Attached Screenshot{item.screenshotUrls.length > 1 ? 's' : ''}:
                          </p>
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                            {item.screenshotUrls.map((url, index) => (
                              <div key={index} className="group relative">
                                <img 
                                  src={url} 
                                  alt={`Feedback screenshot ${index + 1}`} 
                                  className="w-full h-40 object-cover rounded border cursor-pointer hover:shadow-md transition-shadow group-hover:opacity-90"
                                  onClick={() => window.open(url, '_blank')}
                                />
                                <div className="absolute inset-0 bg-black bg-opacity-0 group-hover:bg-opacity-10 transition-all rounded flex items-center justify-center">
                                  <span className="text-white bg-black bg-opacity-50 px-2 py-1 rounded text-xs opacity-0 group-hover:opacity-100 transition-opacity">
                                    Click to view full size
                                  </span>
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>

          {feedback && feedback.length > 0 && (
            <div className="p-4 border-t border-gray-200 text-center">
              <Button variant="outline">
                <MoreHorizontal className="w-4 h-4 mr-2" />
                Load More
              </Button>
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}
