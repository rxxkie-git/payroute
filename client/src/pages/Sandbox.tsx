import React, { useState } from 'react';
import api from '../api';
import { useAuth } from '../context/AuthContext';

export const Sandbox = () => {
  const [amount, setAmount] = useState(1499);
  const [currency, setCurrency] = useState('USD');
  const [token, setToken] = useState('tok_test_success');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<any>(null);
  
  const { user } = useAuth();

  const handleSimulate = async () => {
    setLoading(true);
    setResult(null);
    try {
      const res = await api.post('/payments', {
        amount,
        currency,
        paymentMethod: { type: 'card', token },
        metadata: { source: 'developer_sandbox' }
      }, {
        headers: { 'Idempotency-Key': `sandbox_${Date.now()}` }
      });
      setResult(res.data);
    } catch (error: any) {
      setResult(error.response?.data || error.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <h2 className="text-2xl font-bold text-gray-900">Developer Sandbox</h2>
      <p className="text-gray-500">Test the payment orchestration logic with mock provider tokens.</p>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-6">
          <h3 className="text-lg font-bold text-gray-900 mb-4">Create Payment</h3>
          
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Amount (cents)</label>
              <input type="number" value={amount} onChange={e => setAmount(Number(e.target.value))} className="w-full px-3 py-2 border border-gray-300 rounded-md" />
            </div>
            
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Currency</label>
              <input type="text" value={currency} onChange={e => setCurrency(e.target.value)} className="w-full px-3 py-2 border border-gray-300 rounded-md" />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Test Token (Controls Provider Outcome)</label>
              <select value={token} onChange={e => setToken(e.target.value)} className="w-full px-3 py-2 border border-gray-300 rounded-md">
                <option value="tok_test_success">tok_test_success (Success)</option>
                <option value="tok_test_decline">tok_test_decline (Card Declined - Permanent)</option>
                <option value="tok_test_timeout">tok_test_timeout (Timeout - Fallback)</option>
                <option value="tok_test_error">tok_test_error (Server Error - Fallback)</option>
              </select>
            </div>

            <button 
              onClick={handleSimulate}
              disabled={loading}
              className="w-full bg-indigo-600 text-white font-medium py-2 rounded-md hover:bg-indigo-700 disabled:opacity-50"
            >
              {loading ? 'Processing...' : 'Simulate Payment'}
            </button>
          </div>
        </div>

        <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-6 flex flex-col">
          <h3 className="text-lg font-bold text-gray-900 mb-4">API Response</h3>
          <div className="flex-1 bg-gray-900 text-green-400 p-4 rounded-md overflow-auto font-mono text-sm">
            {result ? JSON.stringify(result, null, 2) : 'Waiting for request...'}
          </div>
        </div>
      </div>
    </div>
  );
};
