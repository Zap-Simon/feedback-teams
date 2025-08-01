import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Link } from "wouter";
import { ClipboardList, MessageSquare, Settings, Send, CheckCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { insertFeedbackSchema, type InsertFeedback } from "@shared/schema";

export default function FeedbackForm() {
  const [isSubmitted, setIsSubmitted] = useState(false);
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const form = useForm<InsertFeedback>({
    resolver: zodResolver(insertFeedbackSchema),
    defaultValues: {
      category: "",
      message: "",
      location: "",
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

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Mobile Navigation Header */}
      <header className="bg-white border-b border-gray-200 sticky top-0 z-50">
        <div className="flex items-center justify-between p-4">
          <div className="flex items-center space-x-2">
            <ClipboardList className="w-6 h-6 text-blue-600" />
            <h1 className="text-lg font-semibold text-gray-900">Glazier Feedback</h1>
          </div>
          <div className="flex space-x-2">
            <Button size="sm" className="text-sm px-3 py-1.5">
              <MessageSquare className="w-4 h-4 mr-1" />
              Submit
            </Button>
            <Button variant="outline" size="sm" className="text-sm px-3 py-1.5" asChild>
              <Link href="/admin">
                <Settings className="w-4 h-4 mr-1" />
                Admin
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
              <h2 className="text-2xl font-semibold text-gray-900">Share Your Feedback</h2>
              <p className="text-gray-600">Help us improve by sharing your ideas, questions, or concerns. No login required.</p>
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

                {/* Location (Optional) */}
                <FormField
                  control={form.control}
                  name="location"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Job site or location (optional)</FormLabel>
                      <FormControl>
                        <Input
                          placeholder="e.g., Downtown office building, Residential complex..."
                          {...field}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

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
