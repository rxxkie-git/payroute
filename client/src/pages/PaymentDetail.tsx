import React, { useEffect, useState } from 'react';
import api from '../api';
import { useParams } from 'react-router-dom';
import { format } from 'date-fns';

export const PaymentDetail = () => {
  const { id } = useParams();
  const [payment, setPayment] = useState<any>(null);

  useEffect(() => {
    api.get(`/payments/${id}`).then(res => setPayment(res.data.data));
  }, [id]);

  if (!payment) return <div>Loading...</div>;

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-bold text-gray-900">Payment Details</h2>
        <span className={`px-3 py-1 text-sm font-semibold rounded-full ${payment.status === 'SUCCESS' ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'}`}>
          {payment.status}
        </span>
      </div>

      <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-6 grid grid-cols-2 gap-4">
        <div>
          <p className="text-sm text-gray-500">Amount</p>
          <p className="text-lg font-bold">${(payment.amount / 100).toFixed(2)} {payment.currency}</p>
        </div>
        <div>
          <p className="text-sm text-gray-500">Provider</p>
          <p className="text-lg font-medium">{payment.providerId || '-'}</p>
        </div>
        <div>
          <p className="text-sm text-gray-500">Transaction ID</p>
          <p className="font-mono text-sm">{payment.providerTransactionId || '-'}</p>
        </div>
        <div>
          <p className="text-sm text-gray-500">Created At</p>
          <p className="text-sm">{format(new Date(payment.createdAt), 'PP pp')}</p>
        </div>
      </div>

      <h3 className="text-xl font-bold text-gray-900 mt-8 mb-4">Attempt Timeline</h3>
      <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
        <table className="min-w-full divide-y divide-gray-200">
          <thead className="bg-gray-50">
            <tr>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">#</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Provider</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Status</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Response Code</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Latency</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-200">
            {payment.attempts.map((attempt: any) => (
              <tr key={attempt.id}>
                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">{attempt.attemptNumber}</td>
                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 font-medium">{attempt.providerId}</td>
                <td className="px-6 py-4 whitespace-nowrap text-sm">
                  <span className={`px-2 py-1 inline-flex text-xs font-semibold rounded-full ${attempt.status === 'SUCCESS' ? 'bg-green-100 text-green-800' : attempt.status === 'TIMEOUT' ? 'bg-orange-100 text-orange-800' : 'bg-red-100 text-red-800'}`}>
                    {attempt.status}
                  </span>
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-sm font-mono text-gray-600">{attempt.responseCode || '-'}</td>
                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{attempt.latency ? `${attempt.latency}ms` : '-'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};
