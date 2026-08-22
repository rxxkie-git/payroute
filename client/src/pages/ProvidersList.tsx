import React, { useEffect, useState } from 'react';
import api from '../api';

export const ProvidersList = () => {
  const [providers, setProviders] = useState<any[]>([]);

  useEffect(() => {
    api.get('/providers').then(res => setProviders(res.data.data));
  }, []);

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      <h2 className="text-2xl font-bold text-gray-900">Payment Providers</h2>
      
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {providers.map(p => (
          <div key={p.id} className="bg-white rounded-xl border border-gray-200 shadow-sm p-6 relative overflow-hidden">
            <div className={`absolute top-0 left-0 w-full h-1 ${p.healthStatus === 'HEALTHY' ? 'bg-green-500' : p.healthStatus === 'DEGRADED' ? 'bg-yellow-500' : 'bg-red-500'}`} />
            
            <div className="flex justify-between items-start mb-4 mt-2">
              <h3 className="text-xl font-bold text-gray-900">{p.name}</h3>
              <span className={`px-2 py-1 text-xs font-semibold rounded-full ${p.healthStatus === 'HEALTHY' ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'}`}>
                {p.healthStatus}
              </span>
            </div>
            
            <div className="space-y-2 mt-6">
              <div className="flex justify-between">
                <span className="text-sm text-gray-500">Code</span>
                <span className="text-sm font-mono text-gray-900">{p.code}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-sm text-gray-500">Success Rate</span>
                <span className="text-sm font-medium text-gray-900">{p.successRate}%</span>
              </div>
              <div className="flex justify-between">
                <span className="text-sm text-gray-500">Avg Latency</span>
                <span className="text-sm font-medium text-gray-900">{p.averageLatency}ms</span>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
