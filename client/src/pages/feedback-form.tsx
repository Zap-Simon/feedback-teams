import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Link } from "wouter";
import { ClipboardList, MessageSquare, Settings, Send, CheckCircle, Camera } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { insertFeedbackSchema, type InsertFeedback } from "@shared/schema";
import { ObjectUploader } from "@/components/ObjectUploader";
import type { UploadResult } from "@uppy/core";

export default function FeedbackForm() {
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [screenshotUrl, setScreenshotUrl] = useState<string>("");
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const form = useForm<InsertFeedback>({
    resolver: zodResolver(insertFeedbackSchema),
    defaultValues: {
      category: "",
      message: "",
      screenshotUrl: "",
    },
  });

  const submitFeedback = useMutation({
    mutationFn: async (data: InsertFeedback) => {
      const response = await apiRequest("POST", "/api/feedback", data);
      return response.json();
    },
    onSuccess: () => {
      setIsSubmitted(true);
      queryClient.invalidateQueries({ queryKey: ["/api/feedback"] });
      queryClient.invalidateQueries({ queryKey: ["/api/feedback/stats"] });
      toast({
        title: "Feedback submitted!",
        description: "Thank you for helping us improve.",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to submit feedback. Please try again.",
        variant: "destructive",
      });
    },
  });

  const onSubmit = (data: InsertFeedback) => {
    submitFeedback.mutate(data);
  };

  const handleSubmitAnother = () => {
    setIsSubmitted(false);
    setScreenshotUrl("");
    form.reset();
  };

  const handleGetUploadParameters = async () => {
    try {
      const response = await fetch("/api/objects/upload", { method: "POST" });
      const data = await response.json();
      return {
        method: "PUT" as const,
        url: data.uploadURL,
      };
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to get upload URL",
        variant: "destructive",
      });
      throw error;
    }
  };

  const handleUploadComplete = async (result: UploadResult<Record<string, unknown>, Record<string, unknown>>) => {
    if (result.successful && result.successful.length > 0) {
      const uploadedFile = result.successful[0];
      const rawUrl = uploadedFile.uploadURL || "";
      
      try {
        // Normalize the URL to use our object endpoint
        const response = await fetch("/api/feedback/normalize-screenshot", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ screenshotUrl: rawUrl }),
        });
        const { normalizedUrl } = await response.json();
        
        const finalUrl = normalizedUrl || rawUrl;
        setScreenshotUrl(finalUrl);
        form.setValue("screenshotUrl", finalUrl);
        
        toast({
          title: "Screenshot uploaded!",
          description: "Your screenshot has been attached to the feedback.",
        });
      } catch (error) {
        // Fallback to raw URL if normalization fails
        setScreenshotUrl(rawUrl);
        form.setValue("screenshotUrl", rawUrl);
        toast({
          title: "Screenshot uploaded!",
          description: "Your screenshot has been attached to the feedback.",
        });
      }
    }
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

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Mobile Navigation Header */}
      <header className="bg-white border-b border-gray-200 sticky top-0 z-50">
        <div className="flex items-center justify-between p-3 sm:p-4">
          <div className="flex items-center space-x-2 flex-1 min-w-0">
            <ClipboardList className="w-5 h-5 sm:w-6 sm:h-6 text-primary flex-shrink-0" />
            <h1 className="text-base sm:text-lg font-semibold text-gray-900 truncate">AroFlo Field Feedback</h1>
          </div>
          <div className="flex space-x-1 sm:space-x-2 flex-shrink-0">
            <Button size="sm" className="text-xs sm:text-sm px-2 py-1.5 sm:px-3 hidden sm:flex">
              <MessageSquare className="w-3 h-3 sm:w-4 sm:h-4 mr-1" />
              Submit
            </Button>
            <Button variant="outline" size="sm" className="text-xs sm:text-sm px-2 py-1.5 sm:px-3" asChild>
              <Link href="/admin">
                <Settings className="w-3 h-3 sm:w-4 sm:h-4 mr-0 sm:mr-1" />
                <span className="hidden sm:inline">Admin</span>
              </Link>
            </Button>
          </div>
        </div>
      </header>

      <div className="max-w-md mx-auto p-4 space-y-6">
        {!isSubmitted ? (
          <>
            {/* Welcome Message */}
            <div className="text-center space-y-2 mt-6">
              <h2 className="text-2xl font-semibold text-gray-900">Share Your Field Feedback</h2>
              <p className="text-gray-600">Help us improve AroFlo by sharing your ideas, questions, or issues from the field. Anonymous and secure.</p>
            </div>

            {/* Feedback Form */}
            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                {/* Category Selection */}
                <FormField
                  control={form.control}
                  name="category"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>What type of feedback is this?</FormLabel>
                      <Select onValueChange={field.onChange} defaultValue={field.value}>
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue placeholder="Choose a category..." />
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
                      <FormLabel>Your feedback</FormLabel>
                      <FormControl>
                        <Textarea
                          placeholder="Tell us what's on your mind. Be as detailed as you'd like..."
                          className="min-h-[120px]"
                          {...field}
                        />
                      </FormControl>
                      <p className="text-xs text-gray-500">Your feedback is completely anonymous</p>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                {/* Screenshot Upload (Optional) */}
                <div className="space-y-2">
                  <label className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70">
                    Add Screenshot (optional)
                  </label>
                  <ObjectUploader
                    onGetUploadParameters={handleGetUploadParameters}
                    onComplete={handleUploadComplete}
                    buttonClassName="w-full border border-dashed border-gray-300 hover:border-gray-400 bg-gray-50 hover:bg-gray-100"
                  >
                    <div className="flex items-center justify-center space-x-2 py-6">
                      <Camera className="w-5 h-5 text-gray-500" />
                      <span className="text-gray-600">
                        {screenshotUrl ? "Screenshot Added ✓" : "Tap to Add Screenshot"}
                      </span>
                    </div>
                  </ObjectUploader>
                  {screenshotUrl && (
                    <div className="mt-2">
                      <img 
                        src={screenshotUrl} 
                        alt="Uploaded screenshot" 
                        className="w-full max-w-xs h-32 object-cover rounded border"
                      />
                    </div>
                  )}
                  <p className="text-xs text-gray-500">Upload a screenshot to help explain your feedback</p>
                </div>

                {/* Submit Button */}
                <Button
                  type="submit"
                  className="w-full h-12 text-base"
                  disabled={submitFeedback.isPending}
                >
                  {submitFeedback.isPending ? (
                    "Submitting..."
                  ) : (
                    <>
                      <Send className="w-4 h-4 mr-2" />
                      Submit Feedback
                    </>
                  )}
                </Button>
              </form>
            </Form>
          </>
        ) : (
          /* Success Message */
          <Card className="bg-green-50 border-green-200">
            <CardContent className="pt-6 text-center">
              <CheckCircle className="w-6 h-6 text-green-600 mx-auto mb-2" />
              <h3 className="font-medium text-green-800">Feedback Submitted!</h3>
              <p className="text-sm text-green-600 mt-1">Thank you for helping us improve. Your feedback has been received.</p>
              <Button variant="outline" className="mt-3" onClick={handleSubmitAnother}>
                Submit Another
              </Button>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}
