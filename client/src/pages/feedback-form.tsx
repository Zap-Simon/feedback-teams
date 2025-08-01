import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Link } from "wouter";
import { ClipboardList, MessageSquare, Settings, Send, CheckCircle, Camera, Shield, Sparkles } from "lucide-react";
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
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-50">
      {/* Compact Header */}
      <header className="field-header sticky top-0 z-50 text-white">
        <div className="flex items-center justify-between p-2">
          <div className="flex items-center space-x-2 flex-1 min-w-0">
            <h1 className="text-lg font-bold text-white truncate">AroFlo Feedback</h1>
          </div>
          <div className="flex items-center space-x-2 text-white/80">
            <Shield className="w-3 h-3" />
            <span className="text-xs">Anonymous</span>
          </div>
        </div>
      </header>

      <div className="max-w-md mx-auto p-4 h-[calc(100vh-60px)] flex flex-col">
        {!isSubmitted ? (
          <>
            {/* Compact Context */}
            <div className="text-center space-y-3 mb-6">
              <h2 className="text-2xl font-bold gradient-text">Field Feedback</h2>
              <p className="text-sm text-gray-600 leading-relaxed">
                We're giving you time during the day to tell us how AroFlo is going. This helps us improve things fast — whether it's a training gap, a bug, or a great idea.
              </p>
            </div>

            {/* Compact Form */}
            <Card className="field-card flex-1 flex flex-col">
              <CardContent className="p-4 flex-1 flex flex-col">
                <Form {...form}>
                  <form onSubmit={form.handleSubmit(onSubmit)} className="flex-1 flex flex-col space-y-4">
                    {/* Category Selection */}
                    <FormField
                      control={form.control}
                      name="category"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel className="text-sm font-medium text-gray-700">Category</FormLabel>
                          <Select onValueChange={field.onChange} defaultValue={field.value}>
                            <FormControl>
                              <SelectTrigger className="h-11 border-2 hover:border-primary/50 focus:border-primary transition-colors">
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
                        <FormItem className="flex-1 flex flex-col">
                          <FormLabel className="text-sm font-medium text-gray-700">Your feedback</FormLabel>
                          <FormControl className="flex-1">
                            <Textarea
                              placeholder="Tell us what's working, what's not, or what could be better..."
                              className="flex-1 min-h-[100px] border-2 hover:border-primary/50 focus:border-primary transition-colors resize-none"
                              {...field}
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    {/* Photo Upload - Compact */}
                    <div className="space-y-2">
                      <label className="text-sm font-medium text-gray-700">Photo (optional)</label>
                      <ObjectUploader
                        maxNumberOfFiles={1}
                        maxFileSize={5242880}
                        onGetUploadParameters={handleGetUploadParameters}
                        onComplete={handleUploadComplete}
                        buttonClassName="w-full border-2 border-dashed border-primary/30 hover:border-primary/50 bg-primary/5 hover:bg-primary/10 transition-all duration-200 rounded-lg"
                      >
                        <div className="flex items-center justify-center space-x-2 py-3">
                          <Camera className="w-5 h-5 text-primary" />
                          <span className="text-sm font-medium text-gray-700">
                            {screenshotUrl ? "Photo Added ✓" : "Add Photo"}
                          </span>
                        </div>
                      </ObjectUploader>
                      {screenshotUrl && (
                        <div className="relative">
                          <img 
                            src={screenshotUrl} 
                            alt="Uploaded photo" 
                            className="w-full h-24 object-cover rounded-lg border border-primary/20"
                          />
                          <div className="absolute top-1 right-1 bg-green-500 text-white text-xs px-1.5 py-0.5 rounded">
                            ✓
                          </div>
                        </div>
                      )}
                    </div>

                    {/* Submit Button */}
                    <Button
                      type="submit"
                      className="modern-button w-full h-12 text-base font-semibold text-white shadow-lg mt-auto"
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
          /* Compact Success Message */
          <div className="text-center space-y-6 flex-1 flex flex-col justify-center">
            <div className="space-y-4">
              <div className="inline-flex items-center justify-center w-16 h-16 bg-gradient-to-br from-green-400 to-green-600 rounded-full shadow-lg">
                <CheckCircle className="w-8 h-8 text-white" />
              </div>
              <div className="space-y-2">
                <h2 className="text-2xl font-bold text-gray-900">Thank You!</h2>
                <p className="text-gray-600">Your feedback has been received and will help us improve AroFlo.</p>
              </div>
            </div>
            
            <Button 
              onClick={handleSubmitAnother}
              className="modern-button w-full h-12 text-base font-semibold mt-8"
            >
              <MessageSquare className="w-4 h-4 mr-2" />
              Submit Another
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}
