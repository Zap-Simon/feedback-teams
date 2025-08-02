import { useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Heart, MessageCircle, Clock, User, Tag, Eye, ArrowLeft } from 'lucide-react';
import { Link } from 'wouter';
import { format } from 'date-fns';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Card, CardContent, CardFooter, CardHeader } from '@/components/ui/card';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { apiRequest } from '@/lib/queryClient';
import type { Feedback, FeedbackComment } from '@shared/schema';

interface FeedbackWithComments extends Feedback {
  userLiked?: boolean;
}

export default function Community() {
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [selectedFeedback, setSelectedFeedback] = useState<FeedbackWithComments | null>(null);
  const [newComment, setNewComment] = useState('');
  const [commenterName, setCommenterName] = useState('');
  const queryClient = useQueryClient();

  // Fetch feedback
  const { data: feedback = [], isLoading } = useQuery({
    queryKey: ['/api/feedback', selectedCategory],
  }) as { data: FeedbackWithComments[]; isLoading: boolean };

  // Fetch comments for selected feedback
  const { data: comments = [] } = useQuery({
    queryKey: ['/api/feedback', selectedFeedback?.id, 'comments'],
    enabled: !!selectedFeedback,
  }) as { data: FeedbackComment[] };

  // Like mutation
  const likeMutation = useMutation<{ count: number; liked: boolean }, Error, string>({
    mutationFn: async (feedbackId: string) => {
      const result = await apiRequest(`/api/feedback/${feedbackId}/like`, 'POST');
      return result as unknown as { count: number; liked: boolean };
    },
    onSuccess: (data: { count: number; liked: boolean }, feedbackId: string) => {
      queryClient.setQueryData(['/api/feedback', selectedCategory], (old: FeedbackWithComments[] | undefined) => 
        old?.map((item: FeedbackWithComments) => 
          item.id === feedbackId 
            ? { ...item, likesCount: data.count, userLiked: data.liked }
            : item
        ) || []
      );
    },
  });

  // Comment mutation
  const commentMutation = useMutation({
    mutationFn: async ({ feedbackId, comment, commenterName }: { feedbackId: string; comment: string; commenterName?: string }) => 
      await apiRequest(`/api/feedback/${feedbackId}/comments`, 'POST', { comment, commenterName }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/feedback', selectedFeedback?.id, 'comments'] });
      queryClient.invalidateQueries({ queryKey: ['/api/feedback'] });
      setNewComment('');
    },
  });

  const getCategoryColor = (category: string) => {
    switch (category) {
      case 'ideas': return 'bg-blue-100 text-blue-800 border-blue-200';
      case 'confusion': return 'bg-yellow-100 text-yellow-800 border-yellow-200';
      case 'issues': return 'bg-red-100 text-red-800 border-red-200';
      default: return 'bg-gray-100 text-gray-800 border-gray-200';
    }
  };

  const handleLike = (feedbackId: string) => {
    likeMutation.mutate(feedbackId);
  };

  const handleAddComment = () => {
    if (!selectedFeedback || !newComment.trim()) return;
    
    commentMutation.mutate({
      feedbackId: selectedFeedback.id,
      comment: newComment.trim(),
      commenterName: commenterName.trim() || undefined,
    });
  };

  const filteredFeedback = (feedback || []).filter((item: FeedbackWithComments) => !item.isArchived);

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gray-50 p-4">
        <div className="max-w-4xl mx-auto">
          <div className="animate-pulse space-y-4">
            <div className="h-8 bg-gray-200 rounded w-1/4"></div>
            <div className="space-y-3">
              {[...Array(5)].map((_, i) => (
                <div key={i} className="h-32 bg-gray-200 rounded"></div>
              ))}
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white shadow-sm border-b">
        <div className="max-w-4xl mx-auto px-4 py-6">
          <div className="flex items-center gap-3 mb-4">
            <Link href="/">
              <Button variant="ghost" size="sm" className="text-gray-600 hover:text-gray-900">
                <ArrowLeft className="w-4 h-4 mr-2" />
                Back to Submit
              </Button>
            </Link>
          </div>
          <h1 className="text-2xl font-bold text-gray-900 mb-4">Field Feedback Community</h1>
          <p className="text-gray-600 mb-6">
            Browse feedback from glaziers in the field. Like ideas you support and join the conversation.
          </p>
          
          {/* Category Filter */}
          <div className="flex flex-wrap gap-2">
            {['all', 'ideas', 'confusion', 'issues'].map((category) => (
              <Button
                key={category}
                variant={selectedCategory === category ? 'default' : 'outline'}
                size="sm"
                onClick={() => setSelectedCategory(category)}
                className="capitalize"
              >
                {category === 'all' ? 'All Feedback' : category}
              </Button>
            ))}
          </div>
        </div>
      </div>

      {/* Feedback List */}
      <div className="max-w-4xl mx-auto p-4 space-y-4">
        {filteredFeedback.length === 0 ? (
          <Card>
            <CardContent className="py-12 text-center">
              <Eye className="h-12 w-12 text-gray-400 mx-auto mb-4" />
              <h3 className="text-lg font-medium text-gray-900 mb-2">No feedback yet</h3>
              <p className="text-gray-500">
                {selectedCategory === 'all' 
                  ? 'Be the first to share feedback from the field!'
                  : `No ${selectedCategory} feedback submitted yet.`
                }
              </p>
            </CardContent>
          </Card>
        ) : (
          filteredFeedback.map((item: FeedbackWithComments) => (
            <Card key={item.id} className="hover:shadow-md transition-shadow cursor-pointer">
              <CardHeader className="pb-3">
                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-2">
                    <Badge variant="outline" className={getCategoryColor(item.category)}>
                      <Tag className="w-3 h-3 mr-1" />
                      {item.category}
                    </Badge>
                    {item.mood && (
                      <span className="text-lg">{item.mood}</span>
                    )}
                  </div>
                  <div className="flex items-center text-sm text-gray-500">
                    <Clock className="w-4 h-4 mr-1" />
                    {format(new Date(item.submittedAt), 'd/MM/yyyy, h:mm a')}
                  </div>
                </div>
                {item.submitterName && (
                  <div className="flex items-center text-sm text-gray-600 mt-1">
                    <User className="w-4 h-4 mr-1" />
                    {item.submitterName}
                  </div>
                )}
              </CardHeader>

              <CardContent className="py-0">
                <p className="text-gray-700 leading-relaxed">{item.message}</p>
                {item.screenshotUrls && item.screenshotUrls.length > 0 && (
                  <div className="mt-3 flex flex-wrap gap-2">
                    {item.screenshotUrls.map((url: string, index: number) => (
                      <img
                        key={index}
                        src={url}
                        alt={`Screenshot ${index + 1}`}
                        className="w-16 h-16 rounded-lg object-cover border"
                      />
                    ))}
                  </div>
                )}
              </CardContent>

              <CardFooter className="pt-3 flex items-center justify-between">
                <div className="flex items-center gap-4">
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => handleLike(item.id)}
                    disabled={likeMutation.isPending}
                    className={`${item.userLiked ? 'text-red-600' : 'text-gray-500'} hover:text-red-600`}
                  >
                    <Heart className={`w-4 h-4 mr-1 ${item.userLiked ? 'fill-current' : ''}`} />
                    {item.likesCount}
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => setSelectedFeedback(item)}
                    className="text-gray-500 hover:text-blue-600"
                  >
                    <MessageCircle className="w-4 h-4 mr-1" />
                    {item.commentsCount}
                  </Button>
                </div>
              </CardFooter>
            </Card>
          ))
        )}
      </div>

      {/* Comments Modal */}
      <Dialog open={!!selectedFeedback} onOpenChange={() => setSelectedFeedback(null)}>
        <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Badge variant="outline" className={getCategoryColor(selectedFeedback?.category || '')}>
                <Tag className="w-3 h-3 mr-1" />
                {selectedFeedback?.category}
              </Badge>
              Comments
            </DialogTitle>
          </DialogHeader>

          {selectedFeedback && (
            <div className="space-y-4">
              {/* Original Feedback */}
              <div className="p-4 bg-gray-50 rounded-lg">
                <p className="text-gray-700">{selectedFeedback.message}</p>
                {selectedFeedback.submitterName && (
                  <div className="flex items-center text-sm text-gray-600 mt-2">
                    <User className="w-4 h-4 mr-1" />
                    {selectedFeedback.submitterName}
                  </div>
                )}
                <div className="flex items-center text-sm text-gray-500 mt-1">
                  <Clock className="w-4 h-4 mr-1" />
                  {format(new Date(selectedFeedback.submittedAt), 'd/MM/yyyy, h:mm a')}
                </div>
              </div>

              {/* Comments */}
              <div className="space-y-3">
                {(comments || []).map((comment: FeedbackComment) => (
                  <div key={comment.id} className="p-3 border rounded-lg">
                    <p className="text-gray-700">{comment.comment}</p>
                    <div className="flex items-center justify-between mt-2">
                      {comment.commenterName ? (
                        <div className="flex items-center text-sm text-gray-600">
                          <User className="w-4 h-4 mr-1" />
                          {comment.commenterName}
                        </div>
                      ) : (
                        <span className="text-sm text-gray-500">Anonymous</span>
                      )}
                      <span className="text-sm text-gray-500">
                        {format(new Date(comment.createdAt), 'd/MM/yyyy, h:mm a')}
                      </span>
                    </div>
                  </div>
                ))}
              </div>

              {/* Add Comment */}
              <div className="space-y-3 pt-4 border-t">
                <input
                  type="text"
                  placeholder="Your name (optional)"
                  value={commenterName}
                  onChange={(e) => setCommenterName(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm"
                />
                <Textarea
                  placeholder="Add a comment..."
                  value={newComment}
                  onChange={(e) => setNewComment(e.target.value)}
                  className="min-h-[80px]"
                />
                <Button
                  onClick={handleAddComment}
                  disabled={!newComment.trim() || commentMutation.isPending}
                  className="w-full"
                >
                  {commentMutation.isPending ? 'Adding...' : 'Add Comment'}
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}