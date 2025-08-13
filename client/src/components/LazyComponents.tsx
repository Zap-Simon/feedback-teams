import { lazy, Suspense } from 'react';
import { Skeleton } from '@/components/ui/skeleton';

// Lazy load heavy components for better initial load performance
export const LazyTrainingDashboard = lazy(() => import('@/pages/training-dashboard').then(module => ({ default: module.TrainingDashboard })));
export const LazyAdminDashboard = lazy(() => import('@/pages/admin-dashboard'));
export const LazyFeedbackForm = lazy(() => import('@/pages/feedback-form'));
export const LazyIOSSelectTest = lazy(() => import('@/pages/ios-select-test'));


// Generic loading wrapper
export const LazyWrapper = ({ children }: { children: React.ReactNode }) => (
  <Suspense fallback={
    <div className="p-6 space-y-4">
      <Skeleton className="h-8 w-64" />
      <Skeleton className="h-4 w-full" />
      <Skeleton className="h-4 w-3/4" />
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 mt-6">
        <Skeleton className="h-32 w-full" />
        <Skeleton className="h-32 w-full" />
        <Skeleton className="h-32 w-full" />
      </div>
    </div>
  }>
    {children}
  </Suspense>
);