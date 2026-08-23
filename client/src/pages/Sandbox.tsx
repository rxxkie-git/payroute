import { useState } from 'react';
import api from '../api';
import { CheckCircle, XCircle, Clock, Server } from 'lucide-react';
export const Sandbox = () => {
  const [amount, setAmount] = useState(1499);
  const [currency, setCurrency] = useState('USD');
  const [token, setToken] = useState('tok_test_success');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<any>(null);
  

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

        <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-6 flex flex-col max-h-[800px] overflow-y-auto">
          <h3 className="text-lg font-bold text-gray-900 mb-4">Orchestration Results</h3>
          {result ? (
            <div className="flex-1 flex flex-col gap-4">
              <div className="bg-gray-50 border border-gray-200 rounded-lg p-4">
                <div className="flex items-center justify-between mb-4">
                  <span className="font-semibold text-gray-700">Payment Status:</span>
                  <span className={`px-3 py-1 rounded-full text-sm font-medium ${
                    result.status === 'SUCCESS' ? 'bg-green-100 text-green-700' : 
                    result.status === 'DECLINED' ? 'bg-red-100 text-red-700' : 'bg-yellow-100 text-yellow-700'
                  }`}>
                    {result.status || 'UNKNOWN'}
                  </span>
                </div>
                
                {result.attempts && result.attempts.length > 0 && (
                  <div>
                    <h4 className="text-sm font-semibold text-gray-600 mb-3">Routing Timeline</h4>
                    <div className="space-y-4 ml-2 border-l-2 border-indigo-100 pl-4">
                      {result.attempts.map((attempt: any, index: number) => (
                        <div key={index} className="relative">
                          <div className={`absolute -left-[21px] top-1.5 w-3 h-3 rounded-full border-2 border-white ${
                            attempt.status === 'SUCCESS' ? 'bg-green-500' : 'bg-red-500'
                          }`} />
                          <div className="bg-white border border-gray-100 shadow-sm rounded-lg p-3">
                            <div className="flex items-center justify-between mb-2">
                              <div className="flex items-center gap-2">
                                <Server className="w-4 h-4 text-gray-400" />
                                <span className="font-bold text-gray-900 uppercase text-sm">{attempt.providerId}</span>
                              </div>
                              <span className="text-xs text-gray-500 flex items-center gap-1">
                                <Clock className="w-3 h-3" />
                                {attempt.latency}ms
                              </span>
                            </div>
                            <div className="flex items-center gap-2 text-sm">
                              {attempt.status === 'SUCCESS' ? (
                                <CheckCircle className="w-4 h-4 text-green-500" />
                              ) : (
                                <XCircle className="w-4 h-4 text-red-500" />
                              )}
                              <span className={`font-medium ${attempt.status === 'SUCCESS' ? 'text-green-700' : 'text-red-700'}`}>
                                {attempt.responseMessage || attempt.status}
                              </span>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
              
              <div className="mt-4">
                <h4 className="text-sm font-semibold text-gray-600 mb-2">Raw JSON Response</h4>
                <div className="bg-gray-900 text-green-400 p-4 rounded-md overflow-auto font-mono text-xs max-h-64">
                  <pre>{JSON.stringify(result, null, 2)}</pre>
                </div>
              </div>
            </div>
          ) : (
            <div className="flex-1 bg-gray-50 rounded-lg flex items-center justify-center text-gray-500 border border-dashed border-gray-300 min-h-[300px]">
              Run a simulation to see the orchestration flow
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
