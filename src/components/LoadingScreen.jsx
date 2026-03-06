import { Brain, TrendingUp } from 'lucide-react';

export default function LoadingScreen() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900 flex items-center justify-center">
      <div className="text-center">
        <div className="relative inline-block mb-8">
          <Brain className="w-24 h-24 text-purple-500 animate-pulse" />
          <TrendingUp className="w-12 h-12 text-green-500 absolute -bottom-2 -right-2 animate-bounce" />
        </div>
        <h1 className="text-4xl font-bold text-white mb-4">
          AI Crypto Predictor
        </h1>
        <div className="flex items-center justify-center space-x-2">
          <div className="w-3 h-3 bg-purple-500 rounded-full animate-bounce" style={{ animationDelay: '0ms' }}></div>
          <div className="w-3 h-3 bg-purple-500 rounded-full animate-bounce" style={{ animationDelay: '150ms' }}></div>
          <div className="w-3 h-3 bg-purple-500 rounded-full animate-bounce" style={{ animationDelay: '300ms' }}></div>
        </div>
        <p className="text-gray-300 mt-4">
          Initializing prediction engine...
        </p>
      </div>
    </div>
  );
}
