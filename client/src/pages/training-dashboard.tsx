import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';
import { Settings, TrendingUp, Target, Database, RefreshCw, BarChart3, Activity } from 'lucide-react';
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
          title: "Detection Rules Updated",
          description: `Improved ${Object.keys(result.improvements).length} shape detection thresholds`,
        });
      }
    } catch (error) {
      toast({
        title: "Update Failed",
        description: "Please try again later",
        variant: "destructive",
      });
    }
  };

  const isLoading = trainingLoading || patternsLoading || accuracyLoading;

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 dark:from-gray-900 dark:to-gray-800">
      {/* Mobile-first header */}
      <div className="sticky top-0 z-10 bg-white/80 dark:bg-gray-900/80 backdrop-blur-sm border-b">
        <div className="container mx-auto px-4 py-4">
          <div className="flex flex-col sm:flex-row sm:items-center gap-4">
            <div className="flex-1">
              <h1 className="text-xl sm:text-2xl lg:text-3xl font-bold flex items-center gap-2 text-gray-900 dark:text-white">
                <Settings className="w-6 h-6 sm:w-7 sm:h-7 lg:w-8 lg:h-8 text-blue-600 dark:text-blue-400" />
                <span className="hidden sm:inline">Shape Detection Settings</span>
                <span className="sm:hidden">Detection Settings</span>
              </h1>
              <p className="text-sm sm:text-base text-gray-600 dark:text-gray-300 mt-1">
                Monitor detection accuracy and adjust rules
              </p>
            </div>
            <Button 
              onClick={handleRetrain} 
              className="flex items-center gap-2 w-full sm:w-auto bg-blue-600 hover:bg-blue-700 text-white"
              size="sm"
            >
              <RefreshCw className="w-4 h-4" />
              <span className="sm:hidden">Update Rules</span>
              <span className="hidden sm:inline">Update Detection Rules</span>
            </Button>
          </div>
        </div>
      </div>

      <div className="container mx-auto px-4 py-6 space-y-6 max-w-7xl">
        <Tabs defaultValue="overview" className="w-full space-y-4">
          <TabsList className="grid w-full grid-cols-2 sm:grid-cols-4 h-auto bg-white dark:bg-gray-800 p-1 rounded-lg shadow-sm">
            <TabsTrigger 
              value="overview" 
              className="text-xs sm:text-sm py-2 px-3 data-[state=active]:bg-blue-100 dark:data-[state=active]:bg-blue-900/50"
            >
              <span className="hidden sm:inline">Overview</span>
              <span className="sm:hidden">Stats</span>
            </TabsTrigger>
            <TabsTrigger 
              value="patterns" 
              className="text-xs sm:text-sm py-2 px-3 data-[state=active]:bg-blue-100 dark:data-[state=active]:bg-blue-900/50"
            >
              <span className="hidden sm:inline">Pattern Analysis</span>
              <span className="sm:hidden">Patterns</span>
            </TabsTrigger>
            <TabsTrigger 
              value="accuracy" 
              className="text-xs sm:text-sm py-2 px-3 data-[state=active]:bg-blue-100 dark:data-[state=active]:bg-blue-900/50"
            >
              <span className="hidden sm:inline">Detection Accuracy</span>
              <span className="sm:hidden">Accuracy</span>
            </TabsTrigger>
            <TabsTrigger 
              value="data" 
              className="text-xs sm:text-sm py-2 px-3 data-[state=active]:bg-blue-100 dark:data-[state=active]:bg-blue-900/50"
            >
              <span className="hidden sm:inline">User Corrections</span>
              <span className="sm:hidden">Corrections</span>
            </TabsTrigger>
          </TabsList>

          {/* Overview Tab */}
          <TabsContent value="overview" className="space-y-4 w-full">
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 w-full">
              <Card className="bg-white dark:bg-gray-800 shadow-sm">
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-xs sm:text-sm font-medium text-gray-700 dark:text-gray-300">
                    <span className="hidden sm:inline">Total Corrections</span>
                    <span className="sm:hidden">Corrections</span>
                  </CardTitle>
                  <Database className="h-3 w-3 sm:h-4 sm:w-4 text-blue-600 dark:text-blue-400" />
                </CardHeader>
                <CardContent className="pt-2">
                  <div className="text-xl sm:text-2xl font-bold text-gray-900 dark:text-white">
                    {trainingData?.length || 0}
                  </div>
                  <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                    <span className="hidden sm:inline">User shape corrections collected</span>
                    <span className="sm:hidden">User corrections</span>
                  </p>
                </CardContent>
              </Card>

              <Card className="bg-white dark:bg-gray-800 shadow-sm">
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-xs sm:text-sm font-medium text-gray-700 dark:text-gray-300">
                    <span className="hidden sm:inline">Overall Accuracy</span>
                    <span className="sm:hidden">Accuracy</span>
                  </CardTitle>
                  <Target className="h-3 w-3 sm:h-4 sm:w-4 text-green-600 dark:text-green-400" />
                </CardHeader>
                <CardContent className="pt-2">
                  <div className="text-xl sm:text-2xl font-bold text-gray-900 dark:text-white">
                    {accuracy ? Math.round(accuracy.overall * 100) : 0}%
                  </div>
                  <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                    <span className="hidden sm:inline">Shape detection accuracy</span>
                    <span className="sm:hidden">Detection rate</span>
                  </p>
                </CardContent>
              </Card>

              <Card className="bg-white dark:bg-gray-800 shadow-sm">
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-xs sm:text-sm font-medium text-gray-700 dark:text-gray-300">
                    <span className="hidden sm:inline">New Shapes</span>
                    <span className="sm:hidden">New</span>
                  </CardTitle>
                  <TrendingUp className="h-3 w-3 sm:h-4 sm:w-4 text-purple-600 dark:text-purple-400" />
                </CardHeader>
                <CardContent className="pt-2">
                  <div className="text-xl sm:text-2xl font-bold text-gray-900 dark:text-white">
                    {patterns?.newShapesSuggested?.length || 0}
                  </div>
                  <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                    <span className="hidden sm:inline">Emerging pattern suggestions</span>
                    <span className="sm:hidden">Emerging patterns</span>
                  </p>
                </CardContent>
              </Card>

              <Card className="bg-white dark:bg-gray-800 shadow-sm">
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-xs sm:text-sm font-medium text-gray-700 dark:text-gray-300">
                    <span className="hidden sm:inline">Rule Status</span>
                    <span className="sm:hidden">Status</span>
                  </CardTitle>
                  <Activity className="h-3 w-3 sm:h-4 sm:w-4 text-orange-600 dark:text-orange-400" />
                </CardHeader>
                <CardContent className="pt-2">
                  <div className="text-lg sm:text-2xl font-bold text-green-600 dark:text-green-400">
                    {isLoading ? 'Loading...' : 'Active'}
                  </div>
                  <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                    <span className="hidden sm:inline">Statistical analysis active</span>
                    <span className="sm:hidden">Analysis active</span>
                  </p>
                </CardContent>
              </Card>
            </div>

            {/* Quick Stats */}
            <Card className="bg-white dark:bg-gray-800 shadow-sm">
              <CardHeader>
                <CardTitle className="text-lg sm:text-xl text-gray-900 dark:text-white">
                  <span className="hidden sm:inline">Shape Performance Summary</span>
                  <span className="sm:hidden">Performance by Shape</span>
                </CardTitle>
                <CardDescription className="text-gray-600 dark:text-gray-400">
                  Detection accuracy by shape type
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-3 sm:space-y-4">
                {accuracy?.byShape && Object.entries(accuracy.byShape).map(([shape, stats]) => (
                  <div key={shape} className="space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="capitalize font-medium text-gray-900 dark:text-white text-sm sm:text-base">{shape}</span>
                      <span className="text-xs sm:text-sm text-gray-500 dark:text-gray-400">
                        {Math.round(stats.accuracy * 100)}% 
                        <span className="hidden sm:inline"> ({stats.correct}/{stats.total})</span>
                      </span>
                    </div>
                    <Progress value={stats.accuracy * 100} className="h-2" />
                  </div>
                ))}
            </CardContent>
          </Card>
        </TabsContent>

          {/* Pattern Analysis Tab */}
          <TabsContent value="patterns" className="space-y-4 w-full">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              <Card className="bg-white dark:bg-gray-800 shadow-sm">
                <CardHeader>
                  <CardTitle className="text-lg text-gray-900 dark:text-white">Rotation Patterns</CardTitle>
                  <CardDescription className="text-gray-600 dark:text-gray-400">Common rotation angles by shape</CardDescription>
                </CardHeader>
                <CardContent>
                  {patterns?.rotationPatterns && Object.entries(patterns.rotationPatterns).map(([shape, rotations]) => (
                    <div key={shape} className="mb-4">
                      <h4 className="font-medium capitalize mb-2 text-gray-900 dark:text-white">{shape}</h4>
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

              <Card className="bg-white dark:bg-gray-800 shadow-sm">
                <CardHeader>
                  <CardTitle className="text-lg text-gray-900 dark:text-white">Aspect Ratio Ranges</CardTitle>
                  <CardDescription className="text-gray-600 dark:text-gray-400">Learned shape proportions</CardDescription>
                </CardHeader>
                <CardContent>
                  {patterns?.aspectRatioRanges && Object.entries(patterns.aspectRatioRanges).map(([shape, range]) => (
                    <div key={shape} className="mb-4">
                      <h4 className="font-medium capitalize mb-2 text-gray-900 dark:text-white">{shape}</h4>
                      <div className="text-sm text-gray-600 dark:text-gray-400">
                        <div>Min: {range.min.toFixed(2)}</div>
                        <div>Avg: {range.avg.toFixed(2)}</div>
                        <div>Max: {range.max.toFixed(2)}</div>
                      </div>
                    </div>
                  ))}
                </CardContent>
              </Card>
            </div>

            <Card className="bg-white dark:bg-gray-800 shadow-sm">
              <CardHeader>
                <CardTitle className="text-lg text-gray-900 dark:text-white">Common Misdetections</CardTitle>
                <CardDescription className="text-gray-600 dark:text-gray-400">
                  Most frequent detection errors to improve
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-2">
                  {patterns?.commonMisdetections?.map((error, idx) => (
                    <div key={idx} className="flex flex-col sm:flex-row sm:items-center sm:justify-between p-3 bg-red-50 dark:bg-red-900/20 rounded gap-2">
                      <span className="text-sm text-gray-900 dark:text-white">
                        <span className="font-medium">{error.detected}</span> → <span className="font-medium">{error.actual}</span>
                      </span>
                      <Badge variant="destructive" className="self-start sm:self-auto">{error.count} times</Badge>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>

            <Card className="bg-white dark:bg-gray-800 shadow-sm">
              <CardHeader>
                <CardTitle className="text-lg text-gray-900 dark:text-white">Emerging Shapes</CardTitle>
                <CardDescription className="text-gray-600 dark:text-gray-400">
                  New shape suggestions based on user patterns
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-2">
                  {patterns?.newShapesSuggested?.map((suggestion, idx) => (
                    <div key={idx} className="flex flex-col sm:flex-row sm:items-center sm:justify-between p-3 bg-blue-50 dark:bg-blue-900/20 rounded gap-2">
                      <span className="font-medium capitalize text-gray-900 dark:text-white">{suggestion.name}</span>
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-sm text-gray-600 dark:text-gray-400">{suggestion.examples} examples</span>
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
        <TabsContent value="accuracy" className="space-y-4 w-full">
          <Card className="bg-white dark:bg-gray-800 shadow-sm">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-lg text-gray-900 dark:text-white">
                <BarChart3 className="w-4 h-4 sm:w-5 sm:h-5" />
                <span className="hidden sm:inline">Recognition Accuracy Trends</span>
                <span className="sm:hidden">Accuracy Trends</span>
              </CardTitle>
              <CardDescription className="text-gray-600 dark:text-gray-400">
                Rule accuracy improvement over time
              </CardDescription>
            </CardHeader>
            <CardContent>
              {accuracy?.trends && (
                <div className="space-y-4">
                  {accuracy.trends.slice(-7).map((trend, idx) => (
                    <div key={idx} className="flex items-center justify-between">
                      <span className="text-sm text-gray-700 dark:text-gray-300">{trend.date}</span>
                      <div className="flex items-center gap-2">
                        <Progress value={trend.accuracy * 100} className="w-16 sm:w-24 h-2" />
                        <span className="text-sm font-medium w-10 sm:w-12 text-gray-900 dark:text-white">
                          {Math.round(trend.accuracy * 100)}%
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          <Card className="bg-white dark:bg-gray-800 shadow-sm">
            <CardHeader>
              <CardTitle className="text-lg text-gray-900 dark:text-white">
                <span className="hidden sm:inline">Shape-Specific Performance</span>
                <span className="sm:hidden">Performance by Shape</span>
              </CardTitle>
              <CardDescription className="text-gray-600 dark:text-gray-400">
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
                      <span className="capitalize font-medium text-gray-900 dark:text-white">{shape}</span>
                      <div className="text-right">
                        <div className="text-sm font-medium text-gray-900 dark:text-white">
                          {Math.round(stats.accuracy * 100)}%
                        </div>
                        <div className="text-xs text-gray-500 dark:text-gray-400">
                          <span className="hidden sm:inline">{stats.correct} / {stats.total} correct</span>
                          <span className="sm:hidden">{stats.correct}/{stats.total}</span>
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

        {/* User Corrections Tab */}
        <TabsContent value="data" className="space-y-4 w-full">
          <Card className="bg-white dark:bg-gray-800 shadow-sm">
            <CardHeader>
              <CardTitle className="text-lg text-gray-900 dark:text-white">
                <span className="hidden sm:inline">Recent User Corrections</span>
                <span className="sm:hidden">User Corrections</span>
              </CardTitle>
              <CardDescription className="text-gray-600 dark:text-gray-400">
                Recent corrections used to improve detection rules
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {trainingData?.slice(0, 20).map((item) => (
                  <div key={item.id} className="flex flex-col sm:flex-row sm:items-center sm:justify-between p-3 bg-gray-50 dark:bg-gray-700 rounded gap-2">
                    <div className="flex-1">
                      <div className="font-medium">
                        {item.detectedShape ? (
                          <span>
                            <span className="text-red-600 dark:text-red-400">{item.detectedShape}</span>
                            {' → '}
                            <span className="text-green-600 dark:text-green-400">{item.actualShape}</span>
                          </span>
                        ) : (
                          <span className="text-green-600 dark:text-green-400">{item.actualShape}</span>
                        )}
                      </div>
                      <div className="text-sm text-gray-500 dark:text-gray-400 mt-1">
                        {item.points?.length} points
                        {item.rotation && ` • ${item.rotation}° rotation`}
                        {item.aspectRatio && ` • ${item.aspectRatio.toFixed(2)} ratio`}
                      </div>
                    </div>
                    <div className="text-xs text-gray-400 dark:text-gray-500 self-start sm:self-auto">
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
    </div>
  );
}