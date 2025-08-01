import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Link } from "wouter";
import { MessageSquare, Settings, Send, CheckCircle, Shield } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { insertFeedbackSchema, type InsertFeedback } from "@shared/schema";
import { SimpleImageUpload } from "@/components/SimpleImageUpload";

export default function FeedbackForm() {
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [selectedImage, setSelectedImage] = useState<File | null>(null);
  const [imagePreviewUrl, setImagePreviewUrl] = useState<string>("");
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
      let imageUrl = "";
      
      // If there's an image, upload it first
      if (selectedImage) {
        try {
          // Get upload URL
          const uploadResponse = await fetch("/api/objects/upload", {
            method: "POST",
          });
          const { uploadURL } = await uploadResponse.json();
          
          // Upload image directly
          const imageUploadResponse = await fetch(uploadURL, {
            method: "PUT",
            body: selectedImage,
            headers: {
              "Content-Type": selectedImage.type,
            },
          });
          
          if (imageUploadResponse.ok) {
            // Normalize the URL
            const normalizeResponse = await fetch("/api/feedback/normalize-screenshot", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ screenshotUrl: uploadURL }),
            });
            const { normalizedUrl } = await normalizeResponse.json();
            imageUrl = normalizedUrl || uploadURL;
          }
        } catch (error) {
          console.error("Image upload error:", error);
          // Continue without image if upload fails
        }
      }
      
      // Submit feedback with or without image
      const feedbackData = {
        ...data,
        screenshotUrl: imageUrl || undefined,
      };
      
      const response = await apiRequest("POST", "/api/feedback", feedbackData);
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
    setSelectedImage(null);
    if (imagePreviewUrl) {
      URL.revokeObjectURL(imagePreviewUrl);
      setImagePreviewUrl("");
    }
    form.reset();
  };

  const handleImageSelect = (file: File) => {
    setSelectedImage(file);
    // Create preview URL
    const previewUrl = URL.createObjectURL(file);
    setImagePreviewUrl(previewUrl);
  };

  const handleImageRemove = () => {
    setSelectedImage(null);
    if (imagePreviewUrl) {
      URL.revokeObjectURL(imagePreviewUrl);
      setImagePreviewUrl("");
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
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-blue-900 to-indigo-900">
      {/* Impressive Blue Header */}
      <header className="relative bg-gradient-to-r from-primary via-blue-600 to-primary backdrop-blur-md border-b border-white/20 shadow-xl">
        <div className="absolute inset-0 bg-gradient-to-r from-primary/90 via-blue-600/90 to-primary/90"></div>
        <div className="relative max-w-md mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <div className="w-10 h-10 bg-white/20 rounded-xl backdrop-blur-sm flex items-center justify-center">
                <MessageSquare className="w-6 h-6 text-white" />
              </div>
              <div>
                <h1 className="text-xl font-bold text-white">AroFlo</h1>
                <p className="text-sm text-white/80">Field Feedback</p>
              </div>
            </div>
            <Button variant="ghost" size="sm" className="text-white hover:bg-white/20" asChild>
              <Link href="/admin">
                <Settings className="w-4 h-4 mr-1" />
                <span className="text-sm">Admin</span>
              </Link>
            </Button>
          </div>
        </div>
      </header>

      {/* Main Content Area */}
      <div className="min-h-[calc(100vh-88px)] bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-50">
        <div className="max-w-md mx-auto p-4 h-[calc(100vh-88px)] flex flex-col">
        {!isSubmitted ? (
          <>
            {/* Context */}
            <div className="text-center space-y-2 mb-4">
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

                    {/* Simple Photo Upload */}
                    <div className="space-y-2">
                      <label className="text-sm font-medium text-gray-700">Photo (optional)</label>
                      <SimpleImageUpload
                        onImageSelect={handleImageSelect}
                        onImageRemove={handleImageRemove}
                        imageUrl={imagePreviewUrl}
                        className="w-full"
                      />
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
    </div>
  );
}
