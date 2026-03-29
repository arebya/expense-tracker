import React from 'react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';

export default function Chart({ transactions }) {
  const byDate = {};
  transactions
    .filter(t => t.type === 'expense')
    .forEach(t => {
      const date = new Date(t.date).toLocaleDateString('zh-CN', { month: 'numeric', day: 'numeric' });
      byDate[date] = (byDate[date] || 0) + t.amount;
    });

  const data = Object.entries(byDate)
    .sort((a, b) => new Date(a[0]) - new Date(b[0]))
    .map(([date, amount]) => ({ date, amount }));

  return (
    <div className="chart">
      <h2>支出趋势</h2>
      <ResponsiveContainer width="100%" height={200}>
        <LineChart data={data}>
          <CartesianGrid strokeDasharray="3 3" />
          <XAxis dataKey="date" />
          <YAxis />
          <Tooltip formatter={(value) => `¥${value.toFixed(2)}`} />
          <Line type="monotone" dataKey="amount" stroke="#ff6b6b" dot={false} />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
