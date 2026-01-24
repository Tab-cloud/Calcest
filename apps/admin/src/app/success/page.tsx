'use client';

import { useSearchParams, useRouter } from 'next/navigation';
import { useEffect, useState, Suspense } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { CheckCircle2, Home } from 'lucide-react';

function SuccessContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [projectUrl, setProjectUrl] = useState<string | null>(null);

  useEffect(() => {
    setSessionId(searchParams.get('session_id'));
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
          <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-green-100">
            <CheckCircle2 className="h-8 w-8 text-green-600" />
          </div>
          <CardTitle className="text-2xl text-green-600">支付成功！</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4 text-center">
          <p className="text-gray-600">
            感谢您的购买。我们已收到您的付款，正在处理您的订单。
          </p>

          {sessionId && (
            <div className="rounded-lg bg-gray-100 p-3">
              <p className="text-sm font-medium text-gray-700">会话 ID</p>
              <p className="text-xs text-gray-500 font-mono mt-1">{sessionId}</p>
            </div>
          )}

          <div className="space-y-2 pt-4">
            <Button
              onClick={handleReturn}
              className="w-full"
              size="lg"
            >
              <Home className="mr-2 h-4 w-4" />
              返回主页
            </Button>

            <p className="text-xs text-gray-500">
              您将很快收到一封确认邮件，其中包含订单详情。
            </p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

export default function SuccessPage() {
  return (
    <Suspense fallback={
      <div className="min-h-screen flex items-center justify-center bg-gray-50 px-4">
        <div className="text-center">加载中...</div>
      </div>
    }>
      <SuccessContent />
    </Suspense>
  );
}
