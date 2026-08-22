import React, { useEffect, useState } from 'react';
import api from '../api';
import { CreditCard, CheckCircle, XCircle, Activity } from 'lucide-react';
import { format } from 'date-fns';

export const Dashboard = () => {
  const [data, setData] = useState<any>(null);

  useEffect(() => {
    api.get('/dashboard/analytics').then((res) => setData(res.data.data));
  }, []);

  if (!data) return <div>Loading dashboard...</div>;

  const stats = [
    { label: 'Total Volume (Payments)', value: data.totalPayments, icon: CreditCard, color: 'text-blue-600', bg: 'bg-blue-50' },
    { label: 'Successful Payments', value: data.successfulPayments, icon: CheckCircle, color: 'text-green-600', bg: 'bg-green-50' },
    { label: 'Failed Payments', value: data.failedPayments, icon: XCircle, color: 'text-red-600', bg: 'bg-red-50' },
    { label: 'Success Rate', value: `${data.successRate}%`, icon: Activity, color: 'text-indigo-600', bg: 'bg-indigo-50' },
  ];

  return (
    <div className="max-w-6xl mx-auto space-y-8">
      <div>
        <h2 className="text-2xl font-bold text-gray-900">Dashboard</h2>
        <p className="text-gray-500">Overview of your payment infrastructure</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {stats.map((s, i) => (
          <div key={i} className="bg-white p-6 rounded-xl border border-gray-200 shadow-sm flex items-center gap-4">
            <div className={`p-4 rounded-full ${s.bg}`}>
              <s.icon className={`w-6 h-6 ${s.color}`} />
            </div>
            <div>
              <p className="text-sm font-medium text-gray-500">{s.label}</p>
              <p className="text-2xl font-bold text-gray-900">{s.value}</p>
            </div>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-6">
          <h3 className="text-lg font-bold text-gray-900 mb-4">Recent Transactions</h3>
          <div className="space-y-4">
            {data.recentTransactions.map((tx: any) => (
              <div key={tx.id} className="flex justify-between items-center p-3 hover:bg-gray-50 rounded-lg">
                <div>
                  <p className="font-medium text-gray-900">${(tx.amount / 100).toFixed(2)} {tx.currency}</p>
                  <p className="text-xs text-gray-500">{format(new Date(tx.createdAt), 'PP p')}</p>
                </div>
                <div className={`px-2 py-1 text-xs font-medium rounded-full ${tx.status === 'SUCCESS' ? 'bg-green-100 text-green-700' : tx.status === 'FAILED' ? 'bg-red-100 text-red-700' : 'bg-gray-100 text-gray-700'}`}>
                  {tx.status}
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-6">
          <h3 className="text-lg font-bold text-gray-900 mb-4">Provider Health</h3>
          <div className="space-y-4">
            {data.providers.map((p: any) => (
              <div key={p.id} className="flex justify-between items-center p-3 border border-gray-100 rounded-lg">
                <div className="flex items-center gap-3">
                  <div className={`w-3 h-3 rounded-full ${p.healthStatus === 'HEALTHY' ? 'bg-green-500' : 'bg-red-500'}`} />
                  <span className="font-medium text-gray-900">{p.name}</span>
                </div>
                <div className="text-sm text-gray-500">
                  {p.successRate}% SR • {p.averageLatency}ms
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
