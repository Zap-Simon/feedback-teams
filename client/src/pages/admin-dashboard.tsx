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
        item.screenshotUrl || "No screenshot"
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
        <div className="flex items-center justify-between p-4">
          <div className="flex items-center space-x-2">
            <ClipboardList className="w-6 h-6 text-primary" />
            <h1 className="text-lg font-semibold text-gray-900">AroFlo Field Feedback</h1>
          </div>
          <div className="flex space-x-2">
            <Button variant="outline" size="sm" className="text-sm px-3 py-1.5" asChild>
              <Link href="/">
                <MessageSquare className="w-4 h-4 mr-1" />
                Submit
              </Link>
            </Button>
            <Button size="sm" className="text-sm px-3 py-1.5">
              <Settings className="w-4 h-4 mr-1" />
              Admin
            </Button>
          </div>
        </div>
      </header>

      <div className="max-w-6xl mx-auto p-4 space-y-6">
        {/* Dashboard Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between space-y-4 sm:space-y-0">
          <div>
            <h2 className="text-2xl font-semibold text-gray-900">Feedback Dashboard</h2>
            <p className="text-gray-600 mt-1">Manage and review field feedback submissions</p>
          </div>
          
          {/* Filter Controls */}
          <div className="flex flex-col sm:flex-row space-y-2 sm:space-y-0 sm:space-x-2">
            <Select value={categoryFilter} onValueChange={setCategoryFilter}>
              <SelectTrigger className="w-full sm:w-auto">
                <SelectValue placeholder="All Categories" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Categories</SelectItem>
                <SelectItem value="ideas">Ideas & Suggestions</SelectItem>
                <SelectItem value="confusion">Questions & Confusion</SelectItem>
                <SelectItem value="issues">Issues & Problems</SelectItem>
              </SelectContent>
            </Select>
            <Button variant="outline" onClick={handleExport} disabled={!feedback?.length}>
              <Download className="w-4 h-4 mr-2" />
              Export
            </Button>
          </div>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center space-x-2">
                <div className="p-2 bg-blue-100 rounded-lg">
                  <MessageSquare className="w-5 h-5 text-blue-600" />
                </div>
                <div>
                  <p className="text-sm text-gray-600">Total Feedback</p>
                  {statsLoading ? (
                    <Skeleton className="h-8 w-12" />
                  ) : (
                    <p className="text-2xl font-semibold text-gray-900">{stats?.total || 0}</p>
                  )}
                </div>
              </div>
            </CardContent>
          </Card>
          
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center space-x-2">
                <div className="p-2 bg-green-100 rounded-lg">
                  <Lightbulb className="w-5 h-5 text-green-600" />
                </div>
                <div>
                  <p className="text-sm text-gray-600">Ideas</p>
                  {statsLoading ? (
                    <Skeleton className="h-8 w-12" />
                  ) : (
                    <p className="text-2xl font-semibold text-gray-900">{stats?.ideas || 0}</p>
                  )}
                </div>
              </div>
            </CardContent>
          </Card>
          
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center space-x-2">
                <div className="p-2 bg-red-100 rounded-lg">
                  <AlertTriangle className="w-5 h-5 text-red-600" />
                </div>
                <div>
                  <p className="text-sm text-gray-600">Issues</p>
                  {statsLoading ? (
                    <Skeleton className="h-8 w-12" />
                  ) : (
                    <p className="text-2xl font-semibold text-gray-900">{stats?.issues || 0}</p>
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
                <div key={item.id} className="p-4 hover:bg-gray-50 transition-colors">
                  <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between space-y-2 sm:space-y-0">
                    <div className="flex-1 space-y-2">
                      <div className="flex items-center space-x-2">
                        <Badge variant={getBadgeVariant(item.category)}>
                          {getCategoryLabel(item.category)}
                        </Badge>
                        <span className="text-xs text-gray-500">
                          {format(new Date(item.submittedAt), "MMM d, yyyy 'at' h:mm a")}
                        </span>
                      </div>
                      <p className="text-gray-900">{item.message}</p>
                      {item.screenshotUrl && (
                        <div className="mt-2">
                          <img 
                            src={item.screenshotUrl} 
                            alt="Screenshot" 
                            className="max-w-full h-32 object-cover rounded border"
                          />
                        </div>
                      )}
                    </div>
                    <div className="flex space-x-2">
                      <Button variant="outline" size="sm">
                        <MessageCircle className="w-3 h-3 mr-1" />
                        Reply
                      </Button>
                      <Button variant="outline" size="sm">
                        <Archive className="w-3 h-3 mr-1" />
                        Archive
                      </Button>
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
