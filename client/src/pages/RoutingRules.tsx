import React, { useEffect, useState } from 'react';
import api from '../api';

export const RoutingRules = () => {
  const [rules, setRules] = useState<any[]>([]);

  useEffect(() => {
    fetchRules();
  }, []);

  const fetchRules = () => {
    api.get('/providers/routing').then(res => setRules(res.data.data));
  };

  const handleMoveUp = async (index: number) => {
    if (index === 0) return;
    const newRules = [...rules];
    const temp = newRules[index].priority;
    newRules[index].priority = newRules[index - 1].priority;
    newRules[index - 1].priority = temp;
    
    // sorting locally
    newRules.sort((a, b) => a.priority - b.priority);
    setRules(newRules);
    
    await api.post('/providers/routing', { rules: newRules });
    fetchRules();
  };

  const handleMoveDown = async (index: number) => {
    if (index === rules.length - 1) return;
    const newRules = [...rules];
    const temp = newRules[index].priority;
    newRules[index].priority = newRules[index + 1].priority;
    newRules[index + 1].priority = temp;
    
    newRules.sort((a, b) => a.priority - b.priority);
    setRules(newRules);
    
    await api.post('/providers/routing', { rules: newRules });
    fetchRules();
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <h2 className="text-2xl font-bold text-gray-900">Routing Rules</h2>
      <p className="text-gray-500">Configure priority-based routing for your payment providers.</p>

      <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
        <ul className="divide-y divide-gray-200">
          {rules.map((rule, index) => (
            <li key={rule.id} className="p-4 flex items-center justify-between hover:bg-gray-50">
              <div className="flex items-center gap-4">
                <span className="w-8 h-8 rounded-full bg-indigo-100 text-indigo-700 flex items-center justify-center font-bold">
                  {index + 1}
                </span>
                <div>
                  <p className="font-bold text-gray-900">{rule.providerId}</p>
                  <p className="text-sm text-gray-500">Priority: {rule.priority}</p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <button
                  disabled={index === 0}
                  onClick={() => handleMoveUp(index)}
                  className="px-3 py-1 bg-white border border-gray-300 rounded text-sm disabled:opacity-50"
                >
                  Up
                </button>
                <button
                  disabled={index === rules.length - 1}
                  onClick={() => handleMoveDown(index)}
                  className="px-3 py-1 bg-white border border-gray-300 rounded text-sm disabled:opacity-50"
                >
                  Down
                </button>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
};
