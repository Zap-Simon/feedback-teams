import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Link } from "wouter";
import { MessageSquare, Settings, Send, CheckCircle, Shield, ClipboardList, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { insertFeedbackSchema, type InsertFeedback } from "@shared/schema";
import { MultiImageUpload } from "@/components/MultiImageUpload";
import { MoodSelector } from "@/components/MoodSelector";
import { AuthButton } from "@/components/auth/AuthButton";
import { TeamsGuard } from "@/components/TeamsGuard";

declare global {
  interface Window {
    isTeamsMode?: boolean;
    teamsContext?: any;
  }
}

export default function FeedbackForm() {
  // Detect if we're in Teams mode via URL parameter, window flag, or Teams path
  const isTeamsMode = typeof window !== 'undefined' && 
    (window.isTeamsMode || 
     new URLSearchParams(window.location.search).get('teams') === 'true' ||
     window.location.pathname === '/teams');
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [screenshotUrls, setScreenshotUrls] = useState<string[]>([]);
  const [showMoodSelector, setShowMoodSelector] = useState(false);
  const [selectedMood, setSelectedMood] = useState<string | null>(null);
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const form = useForm<InsertFeedback>({
    resolver: zodResolver(insertFeedbackSchema),
    defaultValues: {
      category: "ideas" as const,
      message: "",
      screenshotUrls: [],
      mood: undefined,
    },
  });

  const submitFeedback = useMutation({
    mutationFn: async (data: InsertFeedback) => {
      console.log('Submitting feedback with data:', data);
      return apiRequest("POST", "/api/feedback", data);
    },
    onSuccess: () => {
      setIsSubmitted(true);
      queryClient.invalidateQueries({ queryKey: ["/api/feedback"] });
      queryClient.invalidateQueries({ queryKey: ["/api/feedback/stats"] });
      // Toast removed as requested - acknowledgment shown on screen instead
    },
    onError: (error: any) => {
      console.error('Feedback submission error:', error);
      toast({
        title: "Error",
        description: error.message || "Failed to submit feedback. Please try again.",
        variant: "destructive",
      });
    },
  });

  const onSubmit = (data: InsertFeedback) => {
    // Show mood selector instead of immediately submitting
    setShowMoodSelector(true);
  };

  const handleMoodSelection = (mood: string | null) => {
    setSelectedMood(mood);
    setShowMoodSelector(false);
    
    // Get form data
    const formData = form.getValues();
    const submissionData = {
      ...formData,
      mood: mood || undefined,
      screenshotUrls: screenshotUrls.length > 0 ? screenshotUrls : []
    };

    // Always submit to database (removed test filter for development)
    submitFeedback.mutate(submissionData);
  };

  const handleSubmitAnother = () => {
    setIsSubmitted(false);
    setScreenshotUrls([]);
    form.reset();
  };

  const getCategoryLabel = (category: string) => {
    switch (category) {
      case "ideas":
        return "💡 Ideas & Suggestions";
      case "confusion":
        return "❓ Questions & Confusion";
      case "issues":
        return "⚠️ Issues & Problems";
      default:
        return "";
    }
  };

  const feedbackContent = (
    <div className={`min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-50`}>
      {/* Compact Blue Header - Hidden in Teams mode since Teams provides its own title */}
      {!isTeamsMode && (
        <header className="relative bg-gradient-to-r from-primary via-blue-600 to-primary backdrop-blur-md shadow-lg">
          <div className="absolute inset-0 bg-gradient-to-r from-primary/90 via-blue-600/90 to-primary/90"></div>
          <div className="relative max-w-md mx-auto px-4 py-2.5">
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-2.5">
                <div className="w-8 h-8 bg-white/20 rounded-lg backdrop-blur-sm flex items-center justify-center">
                  <MessageSquare className="w-4 h-4 text-white" />
                </div>
                <div>
                  <h1 className="text-lg font-bold text-white">AroFlo Feedback</h1>
                </div>
              </div>
              <AuthButton hideAdminButton={isTeamsMode} />
            </div>
          </div>
        </header>
      )}

      {/* Main Content with Proper Spacing */}
      <div className={`max-w-md mx-auto px-4 ${isTeamsMode ? 'pt-12 pb-16' : 'py-6'}`}>
        {!isSubmitted ? (
          <>
            {/* Teams Mode - Subtle Submissions Link */}
            {isTeamsMode && (
              <div className="mb-6">
                <Link href="/?teams=true&view=submissions">
                  <div className="bg-gray-50 hover:bg-gray-100 border border-gray-200 hover:border-gray-300 rounded-lg p-3 transition-all duration-200 cursor-pointer group">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center space-x-3">
                        <div className="w-7 h-7 bg-gray-200 group-hover:bg-gray-300 rounded-md flex items-center justify-center transition-colors">
                          <ClipboardList className="w-3.5 h-3.5 text-gray-600" />
                        </div>
                        <div>
                          <h3 className="text-sm font-medium text-gray-700 group-hover:text-gray-900">View All Submissions</h3>
                          <p className="text-xs text-gray-500">Browse feedback and ideas</p>
                        </div>
                      </div>
                      <ChevronRight className="w-4 h-4 text-gray-400 group-hover:text-gray-600 transition-colors" />
                    </div>
                  </div>
                </Link>
              </div>
            )}

            {/* Context - Better spacing for Teams */}
            <div className={`text-center space-y-2 ${isTeamsMode ? 'mb-6 mt-0' : 'mb-6 mt-4'}`}>
              <p className="text-sm text-gray-600 leading-relaxed px-2">
                We're giving you time during the day to tell us how AroFlo is going. This helps us improve things fast, whether it's a training gap, a bug, or a great idea.
              </p>
            </div>

            {/* Compact Form */}
            <Card className="field-card">
              <CardContent className={`${isTeamsMode ? 'p-5' : 'p-4'}`}>
                <Form {...form}>
                  <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                    {/* Category Selection */}
                    <FormField
                      control={form.control}
                      name="category"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel className="text-sm font-medium text-gray-700">Category</FormLabel>
                          <Select onValueChange={field.onChange} defaultValue={field.value}>
                            <FormControl>
                              <SelectTrigger className="h-11 border hover:border-primary/50 focus:ring-1 focus:ring-primary focus:border-primary transition-colors">
                                <SelectValue placeholder="Choose type..." />
                              </SelectTrigger>
                            </FormControl>
                            <SelectContent>
                              <SelectItem value="ideas">💡 Ideas & Suggestions</SelectItem>
                              <SelectItem value="confusion">❓ Questions & Confusion</SelectItem>
                              <SelectItem value="issues">⚠️ Issues & Problems</SelectItem>
                            </SelectContent>
                          </Select>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    {/* Feedback Text */}
                    <FormField
                      control={form.control}
                      name="message"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel className="text-sm font-medium text-gray-700">Your feedback</FormLabel>
                          <FormControl>
                            <Textarea
                              placeholder="Tell us what's working, what's not, or what could be better..."
                              className="min-h-[120px] max-h-[200px] border hover:border-primary/50 focus:ring-1 focus:ring-primary focus:border-primary transition-colors resize-none"
                              {...field}
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />



                    {/* Multi-Image Upload with Drawing */}
                    <div className="space-y-2">
                      <label className="text-sm font-medium text-gray-700">Screenshots (optional)</label>
                      <MultiImageUpload
                        onImagesChange={(urls) => {
                          console.log('Setting screenshot URLs:', urls);
                          setScreenshotUrls(urls);
                        }}
                        maxImages={5}
                      />
                    </div>

                    {/* Submit Button */}
                    <Button
                      type="submit"
                      className="modern-button w-full h-12 text-base font-semibold text-white shadow-lg mt-6"
                      disabled={submitFeedback.isPending}
                    >
                      {submitFeedback.isPending ? (
                        <div className="flex items-center space-x-2">
                          <div className="animate-spin rounded-full h-4 w-4 border-2 border-white border-t-transparent"></div>
                          <span>Submitting...</span>
                        </div>
                      ) : (
                        <>
                          <Send className="w-4 h-4 mr-2" />
                          Submit Feedback
                        </>
                      )}
                    </Button>
                  </form>
                </Form>
              </CardContent>
            </Card>
          </>
        ) : (
          /* Success Message - Fixed single animation */
          <div className="text-center space-y-8 py-12 animate-in fade-in duration-700">
            <div className="space-y-6">
              <div className="inline-flex items-center justify-center w-20 h-20 bg-gradient-to-br from-green-400 to-green-600 rounded-full shadow-lg">
                <CheckCircle className="w-10 h-10 text-white" />
              </div>
              <div className="space-y-3">
                <h2 className="text-3xl font-bold text-gray-900">Thank You!</h2>
                <p className="text-gray-600 leading-relaxed">Your feedback has been received and will help us improve AroFlo.</p>
              </div>
            </div>
            
            <div className="pt-8 space-y-3">
              <Button 
                onClick={handleSubmitAnother}
                className="modern-button w-full h-12 text-base font-semibold"
              >
                <MessageSquare className="w-4 h-4 mr-2" />
                Submit Another
              </Button>

            </div>
          </div>
        )}
      </div>

      {/* Mood Selector Modal */}
      <MoodSelector
        isOpen={showMoodSelector}
        onClose={() => setShowMoodSelector(false)}
        onMoodSelect={handleMoodSelection}
      />
    </div>
  );

  // For Teams mode with teams=true parameter, require Teams-only access
  if (isTeamsMode) {
    return (
      <TeamsGuard allowBrowserAccess={false}>
        {feedbackContent}
      </TeamsGuard>
    );
  }

  // For regular feedback form access, allow browser access
  return feedbackContent;
}
