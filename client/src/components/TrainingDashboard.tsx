import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Progress } from "@/components/ui/progress";
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, LineChart, Line } from 'recharts';
import { TrendingUp, Target, Brain, Zap } from 'lucide-react';
import { useToast } from "@/hooks/use-toast";

export function TrainingDashboard() {
  const { toast } = useToast();
  const queryClient = useQueryClient();

  // Fetch training analytics
  const { data: patterns } = useQuery({
    queryKey: ['/api/training/analysis/patterns'],
  });

  const { data: accuracy } = useQuery({
    queryKey: ['/api/training/analysis/accuracy'],
  });

  const { data: trainingData } = useQuery({
    queryKey: ['/api/training/shapes'],
  });

  // Retrain model mutation
  const retrainMutation = useMutation({
    mutationFn: async (params: { shapeType?: string; threshold?: number }) => {
      const response = await fetch('/api/training/retrain', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(params),
      });
      if (!response.ok) throw new Error('Failed to retrain model');
      return response.json();
    },
    onSuccess: (data) => {
      toast({
        title: "Model Retrained Successfully!",
        description: `Updated ${Object.keys(data.improvements).length} shape detection algorithms`,
      });
      queryClient.invalidateQueries({ queryKey: ['/api/training/analysis/accuracy'] });
    },
    onError: () => {
      toast({
        title: "Retraining Failed",
        description: "Could not update the model. Please try again.",
        variant: "destructive",
      });
    }
  });

  const handleRetrain = (shapeType?: string) => {
    retrainMutation.mutate({ shapeType, threshold: 0.1 });
  };

  if (!patterns || !accuracy || !trainingData) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  const accuracyData = Object.entries(accuracy.byShape).map(([shape, stats]) => ({
    shape: shape.charAt(0).toUpperCase() + shape.slice(1),
    accuracy: Math.round(stats.accuracy * 100),
    total: stats.total
  }));

  const misdetectionData = patterns.commonMisdetections.slice(0, 5).map(item => ({
    error: `${item.detected} → ${item.actual}`,
    count: item.count
  }));

  return (
    <div className="p-6 space-y-6 max-w-6xl mx-auto">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">Shape Detection Training</h1>
          <p className="text-muted-foreground mt-2">
            Machine learning insights and model improvements
          </p>
        </div>
        <Button 
          onClick={() => handleRetrain()}
          disabled={retrainMutation.isPending}
          className="gap-2"
        >
          {retrainMutation.isPending ? (
            <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
          ) : (
            <Brain className="w-4 h-4" />
          )}
          Retrain All Models
        </Button>
      </div>

      {/* Overview Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-2">
              <Target className="w-5 h-5 text-green-600" />
              <div>
                <p className="text-sm text-muted-foreground">Overall Accuracy</p>
                <p className="text-2xl font-bold text-green-600">
                  {Math.round(accuracy.overall * 100)}%
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
        
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-2">
              <TrendingUp className="w-5 h-5 text-blue-600" />
              <div>
                <p className="text-sm text-muted-foreground">Training Samples</p>
                <p className="text-2xl font-bold">{trainingData.length}</p>
              </div>
            </div>
          </CardContent>
        </Card>
        
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-2">
              <Zap className="w-5 h-5 text-purple-600" />
              <div>
                <p className="text-sm text-muted-foreground">New Shapes</p>
                <p className="text-2xl font-bold">{patterns.newShapesSuggested.length}</p>
              </div>
            </div>
          </CardContent>
        </Card>
        
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-2">
              <Brain className="w-5 h-5 text-orange-600" />
              <div>
                <p className="text-sm text-muted-foreground">Common Errors</p>
                <p className="text-2xl font-bold">{patterns.commonMisdetections.length}</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      <Tabs defaultValue="accuracy" className="space-y-4">
        <TabsList>
          <TabsTrigger value="accuracy">Detection Accuracy</TabsTrigger>
          <TabsTrigger value="patterns">Shape Patterns</TabsTrigger>
          <TabsTrigger value="errors">Common Errors</TabsTrigger>
          <TabsTrigger value="new-shapes">New Shapes</TabsTrigger>
        </TabsList>

        <TabsContent value="accuracy" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Accuracy by Shape Type</CardTitle>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={300}>
                <BarChart data={accuracyData}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="shape" />
                  <YAxis />
                  <Tooltip 
                    formatter={(value: number, name: string) => [
                      `${value}%`,
                      name === 'accuracy' ? 'Accuracy' : name
                    ]}
                  />
                  <Bar dataKey="accuracy" fill="#3b82f6" />
                </BarChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {Object.entries(accuracy.byShape).map(([shape, stats]) => (
              <Card key={shape}>
                <CardContent className="p-4">
                  <div className="flex items-center justify-between mb-2">
                    <h3 className="font-semibold capitalize">{shape}</h3>
                    <Badge variant={stats.accuracy > 0.8 ? "default" : stats.accuracy > 0.6 ? "secondary" : "destructive"}>
                      {Math.round(stats.accuracy * 100)}%
                    </Badge>
                  </div>
                  <Progress value={stats.accuracy * 100} className="mb-2" />
                  <p className="text-sm text-muted-foreground">
                    {stats.correct} correct out of {stats.total} samples
                  </p>
                  <Button 
                    size="sm" 
                    variant="outline" 
                    className="mt-2 w-full"
                    onClick={() => handleRetrain(shape)}
                    disabled={retrainMutation.isPending}
                  >
                    Retrain {shape}
                  </Button>
                </CardContent>
              </Card>
            ))}
          </div>
        </TabsContent>

        <TabsContent value="patterns" className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Card>
              <CardHeader>
                <CardTitle>Rotation Patterns</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {Object.entries(patterns.rotationPatterns).map(([shape, rotations]) => (
                    <div key={shape} className="flex items-center justify-between">
                      <span className="capitalize font-medium">{shape}</span>
                      <div className="text-right">
                        <div className="text-sm text-muted-foreground">
                          {rotations.length} samples
                        </div>
                        <div className="text-sm">
                          Avg: {Math.round(rotations.reduce((a, b) => a + b, 0) / rotations.length)}°
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Aspect Ratio Ranges</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {Object.entries(patterns.aspectRatioRanges).map(([shape, range]) => (
                    <div key={shape} className="space-y-1">
                      <div className="flex items-center justify-between">
                        <span className="capitalize font-medium">{shape}</span>
                        <span className="text-sm">Avg: {range.avg.toFixed(2)}</span>
                      </div>
                      <div className="flex items-center gap-2 text-xs text-muted-foreground">
                        <span>Min: {range.min.toFixed(2)}</span>
                        <span>Max: {range.max.toFixed(2)}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="errors" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Most Common Detection Errors</CardTitle>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={300}>
                <BarChart data={misdetectionData}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="error" />
                  <YAxis />
                  <Tooltip />
                  <Bar dataKey="count" fill="#ef4444" />
                </BarChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="new-shapes" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Suggested New Shape Types</CardTitle>
              <p className="text-sm text-muted-foreground">
                Based on user-defined shapes in training data
              </p>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {patterns.newShapesSuggested.map((shape) => (
                  <Card key={shape.name} className="border-dashed">
                    <CardContent className="p-4">
                      <div className="flex items-center justify-between mb-2">
                        <h3 className="font-semibold capitalize">{shape.name}</h3>
                        <Badge variant="outline">
                          {Math.round(shape.confidence * 100)}% confidence
                        </Badge>
                      </div>
                      <p className="text-sm text-muted-foreground mb-3">
                        {shape.examples} training examples
                      </p>
                      <Progress value={shape.confidence * 100} className="mb-2" />
                      <Button 
                        size="sm" 
                        variant="outline" 
                        className="w-full"
                        disabled={shape.confidence < 0.3}
                      >
                        Add to Detection
                      </Button>
                    </CardContent>
                  </Card>
                ))}
                {patterns.newShapesSuggested.length === 0 && (
                  <div className="col-span-full text-center py-8 text-muted-foreground">
                    No new shapes detected yet. Keep training with custom shapes!
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}