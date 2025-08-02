import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';
import { Brain, TrendingUp, Target, Database, RefreshCw, BarChart3 } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';

export function TrainingDashboard() {
  const { toast } = useToast();

  // Fetch training data and analytics
  const { data: trainingData, isLoading: trainingLoading } = useQuery({
    queryKey: ['/api/training/shapes'],
    refetchInterval: 30000, // Refresh every 30 seconds
  });

  const { data: patterns, isLoading: patternsLoading } = useQuery({
    queryKey: ['/api/training/analysis/patterns'],
    refetchInterval: 60000, // Refresh every minute
  });

  const { data: accuracy, isLoading: accuracyLoading } = useQuery({
    queryKey: ['/api/training/analysis/accuracy'],
    refetchInterval: 60000,
  });

  // Trigger retraining
  const handleRetrain = async () => {
    try {
      const response = await fetch('/api/training/retrain', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ threshold: 0.1 })
      });
      
      if (response.ok) {
        const result = await response.json();
        toast({
          title: "Model Retraining Complete",
          description: `Updated ${Object.keys(result.improvements).length} shape detection thresholds`,
        });
      }
    } catch (error) {
      toast({
        title: "Retraining Failed",
        description: "Please try again later",
        variant: "destructive",
      });
    }
  };

  const isLoading = trainingLoading || patternsLoading || accuracyLoading;

  return (
    <div className="container mx-auto p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold flex items-center gap-2">
            <Brain className="w-8 h-8 text-blue-600" />
            Shape Recognition Training System
          </h1>
          <p className="text-gray-600 mt-2">
            Monitor machine learning performance and data collection
          </p>
        </div>
        <Button onClick={handleRetrain} className="flex items-center gap-2">
          <RefreshCw className="w-4 h-4" />
          Retrain Model
        </Button>
      </div>

      <Tabs defaultValue="overview" className="space-y-4">
        <TabsList className="grid w-full grid-cols-4">
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="patterns">Pattern Analysis</TabsTrigger>
          <TabsTrigger value="accuracy">Accuracy Metrics</TabsTrigger>
          <TabsTrigger value="data">Training Data</TabsTrigger>
        </TabsList>

        {/* Overview Tab */}
        <TabsContent value="overview" className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Total Corrections</CardTitle>
                <Database className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">
                  {trainingData?.length || 0}
                </div>
                <p className="text-xs text-muted-foreground">
                  User shape corrections collected
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Overall Accuracy</CardTitle>
                <Target className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">
                  {accuracy ? Math.round(accuracy.overall * 100) : 0}%
                </div>
                <p className="text-xs text-muted-foreground">
                  Shape detection accuracy
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">New Shapes</CardTitle>
                <TrendingUp className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">
                  {patterns?.newShapesSuggested?.length || 0}
                </div>
                <p className="text-xs text-muted-foreground">
                  Emerging pattern suggestions
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Learning Status</CardTitle>
                <Brain className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-green-600">
                  {isLoading ? 'Loading...' : 'Active'}
                </div>
                <p className="text-xs text-muted-foreground">
                  Continuous improvement enabled
                </p>
              </CardContent>
            </Card>
          </div>

          {/* Quick Stats */}
          <Card>
            <CardHeader>
              <CardTitle>Shape Performance Summary</CardTitle>
              <CardDescription>
                Detection accuracy by shape type
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {accuracy?.byShape && Object.entries(accuracy.byShape).map(([shape, stats]) => (
                <div key={shape} className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="capitalize font-medium">{shape}</span>
                    <span className="text-sm text-gray-500">
                      {Math.round(stats.accuracy * 100)}% ({stats.correct}/{stats.total})
                    </span>
                  </div>
                  <Progress value={stats.accuracy * 100} className="h-2" />
                </div>
              ))}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Pattern Analysis Tab */}
        <TabsContent value="patterns" className="space-y-4">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <Card>
              <CardHeader>
                <CardTitle>Rotation Patterns</CardTitle>
                <CardDescription>Common rotation angles by shape</CardDescription>
              </CardHeader>
              <CardContent>
                {patterns?.rotationPatterns && Object.entries(patterns.rotationPatterns).map(([shape, rotations]) => (
                  <div key={shape} className="mb-4">
                    <h4 className="font-medium capitalize mb-2">{shape}</h4>
                    <div className="flex flex-wrap gap-1">
                      {rotations.slice(0, 8).map((rotation, idx) => (
                        <Badge key={idx} variant="secondary" className="text-xs">
                          {Math.round(rotation)}°
                        </Badge>
                      ))}
                      {rotations.length > 8 && (
                        <Badge variant="outline" className="text-xs">
                          +{rotations.length - 8} more
                        </Badge>
                      )}
                    </div>
                  </div>
                ))}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Aspect Ratio Ranges</CardTitle>
                <CardDescription>Learned shape proportions</CardDescription>
              </CardHeader>
              <CardContent>
                {patterns?.aspectRatioRanges && Object.entries(patterns.aspectRatioRanges).map(([shape, range]) => (
                  <div key={shape} className="mb-4">
                    <h4 className="font-medium capitalize mb-2">{shape}</h4>
                    <div className="text-sm text-gray-600">
                      <div>Min: {range.min.toFixed(2)}</div>
                      <div>Avg: {range.avg.toFixed(2)}</div>
                      <div>Max: {range.max.toFixed(2)}</div>
                    </div>
                  </div>
                ))}
              </CardContent>
            </Card>
          </div>

          <Card>
            <CardHeader>
              <CardTitle>Common Misdetections</CardTitle>
              <CardDescription>
                Most frequent detection errors to improve
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-2">
                {patterns?.commonMisdetections?.map((error, idx) => (
                  <div key={idx} className="flex items-center justify-between p-2 bg-red-50 rounded">
                    <span className="text-sm">
                      <span className="font-medium">{error.detected}</span> → <span className="font-medium">{error.actual}</span>
                    </span>
                    <Badge variant="destructive">{error.count} times</Badge>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Emerging Shapes</CardTitle>
              <CardDescription>
                New shape suggestions based on user patterns
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-2">
                {patterns?.newShapesSuggested?.map((suggestion, idx) => (
                  <div key={idx} className="flex items-center justify-between p-2 bg-blue-50 rounded">
                    <span className="font-medium capitalize">{suggestion.name}</span>
                    <div className="flex items-center gap-2">
                      <span className="text-sm text-gray-600">{suggestion.examples} examples</span>
                      <Badge variant="secondary">
                        {Math.round(suggestion.confidence * 100)}% confidence
                      </Badge>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Accuracy Metrics Tab */}
        <TabsContent value="accuracy" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <BarChart3 className="w-5 h-5" />
                Detection Accuracy Trends
              </CardTitle>
              <CardDescription>
                Performance improvement over time
              </CardDescription>
            </CardHeader>
            <CardContent>
              {accuracy?.trends && (
                <div className="space-y-4">
                  {accuracy.trends.slice(-7).map((trend, idx) => (
                    <div key={idx} className="flex items-center justify-between">
                      <span className="text-sm">{trend.date}</span>
                      <div className="flex items-center gap-2">
                        <Progress value={trend.accuracy * 100} className="w-24 h-2" />
                        <span className="text-sm font-medium w-12">
                          {Math.round(trend.accuracy * 100)}%
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Shape-Specific Performance</CardTitle>
              <CardDescription>
                Detailed accuracy breakdown by shape type
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {accuracy?.byShape && Object.entries(accuracy.byShape)
                  .sort(([,a], [,b]) => b.accuracy - a.accuracy)
                  .map(([shape, stats]) => (
                  <div key={shape} className="space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="capitalize font-medium">{shape}</span>
                      <div className="text-right">
                        <div className="text-sm font-medium">
                          {Math.round(stats.accuracy * 100)}%
                        </div>
                        <div className="text-xs text-gray-500">
                          {stats.correct} / {stats.total} correct
                        </div>
                      </div>
                    </div>
                    <Progress value={stats.accuracy * 100} className="h-2" />
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Training Data Tab */}
        <TabsContent value="data" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Recent Training Data</CardTitle>
              <CardDescription>
                Latest shape corrections from users
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {trainingData?.slice(0, 20).map((item) => (
                  <div key={item.id} className="flex items-center justify-between p-3 bg-gray-50 rounded">
                    <div>
                      <div className="font-medium">
                        {item.detectedShape ? (
                          <span>
                            <span className="text-red-600">{item.detectedShape}</span>
                            {' → '}
                            <span className="text-green-600">{item.actualShape}</span>
                          </span>
                        ) : (
                          <span className="text-green-600">{item.actualShape}</span>
                        )}
                      </div>
                      <div className="text-sm text-gray-500">
                        {item.points?.length} points
                        {item.rotation && ` • ${item.rotation}° rotation`}
                        {item.aspectRatio && ` • ${item.aspectRatio.toFixed(2)} ratio`}
                      </div>
                    </div>
                    <div className="text-xs text-gray-400">
                      {new Date(item.createdAt).toLocaleDateString()}
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}