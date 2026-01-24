'use client';

import { useSearchParams, useRouter } from 'next/navigation';
import { useEffect, useState, Suspense } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { XCircle, Home } from 'lucide-react';

function CancelContent() {
  const searchParams = useSearchParams();
  const [projectUrl, setProjectUrl] = useState<string | null>(null);

  useEffect(() => {
    // Get projectUrl from query parameter (passed from checkout session)
    const urlParam = searchParams.get('projectUrl');
    if (urlParam) {
      setProjectUrl(urlParam);
    }
  }, [searchParams]);

  const handleReturn = () => {
    if (projectUrl) {
      // Navigate to the configured Project URL
      window.location.href = projectUrl;
    } else {
      // Fallback to Calcrest home page if no project URL is configured
      window.location.href = 'https://getaizest.com/';
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 px-4">
      <Card className="w-full max-w-md">
        <CardHeader className="text-center">
          <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-red-100">
            <XCircle className="h-8 w-8 text-red-600" />
          </div>
          <CardTitle className="text-2xl text-red-600">支付已取消</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4 text-center">
          <p className="text-gray-600">
            您取消了这次支付。如果您改变了主意，可以随时重新下单。
          </p>

          <div className="space-y-2 pt-4">
            <Button
              onClick={handleReturn}
              className="w-full"
              size="lg"
            >
              <Home className="mr-2 h-4 w-4" />
              返回主页
            </Button>
          </div>

          <p className="text-xs text-gray-500">
            如果您遇到了任何问题或有疑问，请联系我们的客服团队。
          </p>
        </CardContent>
      </Card>
    </div>
  );
}

export default function CancelPage() {
  return (
    <Suspense fallback={
      <div className="min-h-screen flex items-center justify-center bg-gray-50 px-4">
        <div className="text-center">加载中...</div>
      </div>
    }>
      <CancelContent />
    </Suspense>
  );
}
