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
      {/* Modern Navigation Header */}
      <header className="field-header sticky top-0 z-50 text-white">
        <div className="flex items-center justify-between p-3 sm:p-4">
          <div className="flex items-center space-x-3 flex-1 min-w-0">
            <div className="p-2 bg-white/20 rounded-lg backdrop-blur-sm">
              <ClipboardList className="w-5 h-5 sm:w-6 sm:h-6 text-white flex-shrink-0" />
            </div>
            <div>
              <h1 className="text-base sm:text-lg font-bold text-white truncate">AroFlo Field Feedback</h1>
              <p className="text-xs text-blue-100 hidden sm:block">Share your field experience</p>
            </div>
          </div>
          <div className="flex space-x-2 flex-shrink-0">
            <Button variant="secondary" size="sm" className="text-xs sm:text-sm px-2 py-1.5 sm:px-3 bg-white/20 hover:bg-white/30 text-white border-white/30" asChild>
              <Link href="/admin">
                <Settings className="w-3 h-3 sm:w-4 sm:h-4 mr-0 sm:mr-1" />
                <span className="hidden sm:inline">Admin</span>
              </Link>
            </Button>
          </div>
        </div>
      </header>

      <div className="max-w-md mx-auto p-4 space-y-8">
        {!isSubmitted ? (
          <>
            {/* Hero Section */}
            <div className="text-center space-y-4 mt-8">
              <div className="inline-flex items-center justify-center w-20 h-20 bg-white rounded-3xl shadow-xl floating-card">
                <MessageSquare className="w-10 h-10 text-primary" />
              </div>
              <div className="space-y-2">
                <h2 className="text-3xl font-bold gradient-text">Share Your Experience</h2>
                <p className="text-gray-600 text-lg">Help us improve AroFlo for glaziers like you</p>
                <div className="flex items-center justify-center space-x-2 text-sm text-gray-500">
                  <Shield className="w-4 h-4" />
                  <span>Anonymous & Secure</span>
                </div>
              </div>
            </div>

            {/* Feedback Form */}
            <Card className="field-card">
              <CardContent className="p-6">
                <Form {...form}>
                  <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
                    {/* Category Selection */}
                    <FormField
                      control={form.control}
                      name="category"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel className="text-base font-semibold text-gray-800 flex items-center space-x-2">
                            <Sparkles className="w-4 h-4 text-primary" />
                            <span>What's on your mind?</span>
                          </FormLabel>
                          <Select onValueChange={field.onChange} defaultValue={field.value}>
                            <FormControl>
                              <SelectTrigger className="h-12 text-base border-2 hover:border-primary/50 focus:border-primary transition-colors">
                                <SelectValue placeholder="Choose a category..." />
                              </SelectTrigger>
                            </FormControl>
                            <SelectContent>
                              <SelectItem value="ideas" className="text-base py-3">
                                <div className="flex items-center space-x-3">
                                  <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                                  <span>💡 Ideas & Suggestions</span>
                                </div>
                              </SelectItem>
                              <SelectItem value="confusion" className="text-base py-3">
                                <div className="flex items-center space-x-3">
                                  <div className="w-2 h-2 bg-yellow-500 rounded-full"></div>
                                  <span>❓ Questions & Confusion</span>
                                </div>
                              </SelectItem>
                              <SelectItem value="issues" className="text-base py-3">
                                <div className="flex items-center space-x-3">
                                  <div className="w-2 h-2 bg-red-500 rounded-full"></div>
                                  <span>⚠️ Issues & Problems</span>
                                </div>
                              </SelectItem>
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
                          <FormLabel className="text-base font-semibold text-gray-800 flex items-center space-x-2">
                            <MessageSquare className="w-4 h-4 text-primary" />
                            <span>Tell us more</span>
                          </FormLabel>
                          <FormControl>
                            <Textarea
                              placeholder="Share your thoughts, ideas, or issues. Be as detailed as you'd like - every bit helps us improve AroFlo for field workers like you."
                              className="min-h-[120px] text-base border-2 hover:border-primary/50 focus:border-primary transition-colors resize-none"
                              {...field}
                            />
                          </FormControl>
                          <div className="flex items-center space-x-2 text-xs text-gray-500">
                            <Shield className="w-3 h-3" />
                            <span>Your feedback is completely anonymous</span>
                          </div>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    {/* Screenshot Upload (Optional) */}
                    <div className="space-y-3">
                      <label className="text-base font-semibold text-gray-800 flex items-center space-x-2">
                        <Camera className="w-4 h-4 text-primary" />
                        <span>Add a screenshot (optional)</span>
                      </label>
                      <ObjectUploader
                        maxNumberOfFiles={1}
                        maxFileSize={5242880} // 5MB limit
                        onGetUploadParameters={handleGetUploadParameters}
                        onComplete={handleUploadComplete}
                        buttonClassName="w-full border-2 border-dashed border-primary/30 hover:border-primary/50 bg-primary/5 hover:bg-primary/10 transition-all duration-200 rounded-xl"
                      >
                        <div className="flex flex-col items-center justify-center space-y-3 py-8">
                          <div className="p-3 bg-primary/10 rounded-full">
                            <Camera className="w-8 h-8 text-primary" />
                          </div>
                          <div className="text-center space-y-1">
                            <span className="text-base font-medium text-gray-700">
                              {screenshotUrl ? "Screenshot Added ✓" : "Tap to Add Photo"}
                            </span>
                            <p className="text-sm text-gray-500">
                              JPG, PNG, WEBP • Max 5MB
                            </p>
                          </div>
                        </div>
                      </ObjectUploader>
                      {screenshotUrl && (
                        <div className="relative">
                          <img 
                            src={screenshotUrl} 
                            alt="Uploaded screenshot" 
                            className="w-full max-w-sm h-40 object-cover rounded-xl border-2 border-primary/20 shadow-sm"
                          />
                          <div className="absolute top-2 right-2 bg-green-500 text-white text-xs px-2 py-1 rounded-full">
                            ✓ Uploaded
                          </div>
                        </div>
                      )}
                      <p className="text-sm text-gray-600 leading-relaxed">
                        📸 A picture is worth a thousand words! Upload a screenshot to help us understand your feedback better.
                      </p>
                    </div>

                    {/* Submit Button */}
                    <Button
                      type="submit"
                      className="modern-button w-full h-14 text-base font-semibold text-white shadow-lg"
                      disabled={submitFeedback.isPending}
                    >
                      {submitFeedback.isPending ? (
                        <div className="flex items-center space-x-2">
                          <div className="animate-spin rounded-full h-4 w-4 border-2 border-white border-t-transparent"></div>
                          <span>Submitting...</span>
                        </div>
                      ) : (
                        <>
                          <Send className="w-5 h-5 mr-2" />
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
          /* Success Message */
          <div className="text-center space-y-6">
            <div className="space-y-4">
              <div className="inline-flex items-center justify-center w-24 h-24 bg-gradient-to-br from-green-400 to-green-600 rounded-full shadow-xl">
                <CheckCircle className="w-12 h-12 text-white animate-in zoom-in duration-500" />
              </div>
              <div className="space-y-2">
                <h2 className="text-3xl font-bold text-gray-900">Thank You!</h2>
                <p className="text-lg text-gray-600">Your feedback has been received</p>
                <div className="flex items-center justify-center space-x-2 text-sm text-gray-500">
                  <Shield className="w-4 h-4" />
                  <span>Securely submitted and anonymous</span>
                </div>
              </div>
            </div>
            
            <Card className="field-card border-green-200 bg-gradient-to-br from-green-50 to-emerald-50">
              <CardContent className="p-6 text-center space-y-4">
                <div className="space-y-2">
                  <h3 className="text-lg font-semibold text-green-800">Your Voice Matters</h3>
                  <p className="text-green-700">
                    We'll use your feedback to make AroFlo even better for glaziers in the field. 
                    Every suggestion helps us build the tools you need.
                  </p>
                </div>
                <Button 
                  onClick={handleSubmitAnother}
                  className="modern-button px-8 py-3 text-base font-semibold"
                >
                  <MessageSquare className="w-5 h-5 mr-2" />
                  Share More Feedback
                </Button>
              </CardContent>
            </Card>
          </div>
        )}
      </div>
    </div>
  );
}
