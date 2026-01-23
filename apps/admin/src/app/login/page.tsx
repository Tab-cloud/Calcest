'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { authApi } from '@/lib/api';

// Website Logo
function Logo({ className }: { className?: string }) {
  return (
    <svg
      className={className}
      viewBox="0 0 1024 1024"
      fill="#FFD700"
      xmlns="http://www.w3.org/2000/svg"
    >
      <path d="M871.994368 306.935808l0 0.059392c6.473728-13.664256 10.25024-27.930624 10.25024-42.556416l0-61.37856c0-101.658624-164.895744-184.136704-368.272384-184.136704-203.377664 0-368.273408 82.47808-368.273408 184.136704 0-5.035008 0.719872-9.951232 1.497088-14.865408-76.06272 33.687552-124.254208 82.838528-124.254208 137.622528l0 61.37856c0 56.942592 51.7888 107.83232 133.00736 141.579264l0 0c-6.473728 13.666304-10.25024 27.931648-10.25024 42.55744l0 61.37856c0 21.578752 7.79264 42.1376 21.458944 61.37856-13.666304 19.24096-21.458944 39.799808-21.458944 61.37856l0 61.37856c0 101.658624 164.895744 184.13568 368.273408 184.13568 203.375616 0 368.272384-82.477056 368.272384-184.13568l0-61.37856c0-21.938176-8.091648-42.857472-22.1184-62.338048-0.119808 0.119808-0.238592 0.300032-0.359424 0.41984 10.308608-14.625792 18.40128-29.850624 20.978688-45.974528 76.06272-33.74592 124.255232-82.837504 124.255232-137.622528l0-61.37856C1005.001728 391.631872 953.213952 340.682752 871.994368 306.935808zM513.972224 49.611776c198.941696 0 337.583104 80.859136 337.583104 153.447424 0 72.528896-138.641408 153.447424-337.583104 153.447424-198.943744 0-337.584128-80.918528-337.584128-153.447424C176.388096 130.471936 315.02848 49.611776 513.972224 49.611776zM53.630976 325.817344c0-35.84512 33.985536-73.546752 92.06784-102.677504l0 41.298944c0 101.658624 164.895744 184.136704 368.273408 184.136704 30.390272 0 59.758592-2.03776 87.99232-5.51424-56.285184 21.638144-127.792128 36.20352-210.750464 36.20352C192.27136 479.263744 53.630976 398.34624 53.630976 325.817344zM851.555328 755.469312c0 72.52992-138.641408 153.447424-337.583104 153.447424-198.943744 0-337.584128-80.917504-337.584128-153.447424 0-12.048384 5.154816-24.275968 12.407808-36.383744-0.060416-0.060416-0.180224-0.180224-0.239616-0.299008 61.7984 58.320896 184.316928 98.062336 325.415936 98.062336 141.277184 0 263.196672-40.040448 324.876288-98.482176-0.060416 0.060416-0.060416 0.060416-0.119808 0.119808C846.280704 730.774528 851.555328 743.181312 851.555328 755.469312zM724.842496 688.576512c-56.343552 21.697536-127.854592 36.20352-210.870272 36.20352-198.943744 0-337.584128-80.919552-337.584128-153.448448 0-10.42944 3.596288-20.978688 9.051136-31.408128 30.092288 10.130432 63.356928 18.102272 98.90304 23.436288 45.790208 75.644928 186.17344 130.729984 352.387072 130.729984 30.507008 0 59.998208-2.03776 88.351744-5.573632C725.020672 688.516096 724.962304 688.576512 724.842496 688.576512zM636.730368 602.021888c-78.764032 0-147.453952-12.947456-202.48064-32.78848 173.047808-10.190848 309.712896-79.660032 323.738624-167.17312 41.775104-18.521088 75.225088-41.6 96.744448-67.852288-0.060416 0-0.060416 0-0.060416 0 74.324992 30.210048 119.640064 73.366528 119.640064 114.366464C974.312448 521.102336 835.67104 602.021888 636.730368 602.021888zM579.547136 247.775232c0-6.473728-5.154816-11.449344-15.465472-14.7456-10.309632-3.356672-33.268736-7.672832-68.810752-12.828672-31.9488-4.496384-56.945664-8.991744-74.927104-13.426688s-32.607232-10.67008-43.81696-18.582528c-11.208704-8.03328-16.842752-17.383424-16.842752-27.932672 0-13.90592 10.068992-26.494976 30.091264-37.64224 20.020224-11.088896 51.549184-17.862656 94.585856-20.379648L484.361216 80.30208l58.143744 0 0 21.9392c64.975872 3.237888 107.05408 18.22208 126.173184 45.196288l-80.077824 13.426688c-15.644672-18.461696-39.743488-27.693056-72.46848-27.693056-16.425984 0-29.612032 2.038784-39.5008 6.234112-9.952256 4.07552-14.9248 9.110528-14.9248 14.98624 0 5.994496 4.795392 10.549248 14.385152 13.787136 9.530368 3.176448 30.09024 7.073792 61.498368 11.869184 34.526208 5.15584 61.6192 10.010624 81.21856 14.624768 19.6608 4.555776 35.305472 10.91072 47.053824 19.001344 11.687936 8.091648 17.5616 17.5616 17.5616 28.350464 0 16.664576-12.109824 30.449664-36.263936 41.537536-24.154112 11.088896-59.03872 17.624064-104.655872 19.601408l0 28.408832-58.143744 0 0-28.291072c-76.06272-3.177472-123.117568-21.339136-141.277184-54.306816l89.910272-9.590784c8.331264 20.740096 35.904512 31.110144 82.717696 31.110144 21.875712 0 38.06208-2.217984 48.371712-6.654976S579.547136 254.068736 579.547136 247.775232z" />
    </svg>
  );
}

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const response = await authApi.login(email, password);
      if (response.success && response.data) {
        localStorage.setItem('token', response.data.token);
        localStorage.setItem('user', JSON.stringify(response.data.user));
        router.push('/dashboard');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Login failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-gray-100">
      <Card className="w-[400px]">
        <CardHeader className="space-y-1">
          <div className="flex items-center justify-center gap-2 mb-2">
            <Logo className="h-10 w-10" />
            <CardTitle className="text-2xl">Calcest Admin</CardTitle>
          </div>
          <CardDescription className="text-center">
            Enter your credentials to login
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            {error && (
              <div className="p-3 text-sm text-red-500 bg-red-50 rounded-md">
                {error}
              </div>
            )}
            <div className="space-y-2">
              <label htmlFor="email" className="text-sm font-medium">
                Email
              </label>
              <Input
                id="email"
                type="email"
                placeholder="admin@calcest.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>
            <div className="space-y-2">
              <label htmlFor="password" className="text-sm font-medium">
                Password
              </label>
              <div className="relative">
                <Input
                  id="password"
                  type={showPassword ? 'text' : 'password'}
                  placeholder="Enter password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  className="pr-10"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 hover:text-gray-700"
                >
                  {showPassword ? (
                    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-5 h-5">
                      <path strokeLinecap="round" strokeLinejoin="round" d="M3.98 8.223A10.477 10.477 0 0 0 1.934 12C3.226 16.338 7.244 19.5 12 19.5c.993 0 1.953-.138 2.863-.395M6.228 6.228A10.451 10.451 0 0 1 12 4.5c4.756 0 8.773 3.162 10.065 7.498a10.522 10.522 0 0 1-4.293 5.774M6.228 6.228 3 3m3.228 3.228 3.65 3.65m7.894 7.894L21 21m-3.228-3.228-3.65-3.65m0 0a3 3 0 1 0-4.243-4.243m4.242 4.242L9.88 9.88" />
                    </svg>
                  ) : (
                    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-5 h-5">
                      <path strokeLinecap="round" strokeLinejoin="round" d="M2.036 12.322a1.012 1.012 0 0 1 0-.639C3.423 7.51 7.36 4.5 12 4.5c4.638 0 8.573 3.007 9.963 7.178.07.207.07.431 0 .639C20.577 16.49 16.64 19.5 12 19.5c-4.638 0-8.573-3.007-9.963-7.178Z" />
                      <path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z" />
                    </svg>
                  )}
                </button>
              </div>
            </div>
            <Button type="submit" className="w-full" disabled={loading}>
              {loading ? 'Logging in...' : 'Login'}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
