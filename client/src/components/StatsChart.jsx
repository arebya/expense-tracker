import React from 'react';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer
} from 'recharts';

const CATEGORY_COLORS = {
  餐饮: '#ff6b6b',
  交通: '#ffa94d',
  购物: '#74c0fc',
  娱乐: '#a9e34b',
  住房: '#da77f2',
  其他: '#adb5bd'
};

export default function StatsChart({ transactions }) {
  const expenses = transactions.filter(t => t.type === 'expense');

  const categories = [...new Set(expenses.map(t => t.category))];

  const byDate = {};
  expenses.forEach(t => {
    const date = new Date(t.date).toLocaleDateString('zh-CN', { month: 'numeric', day: 'numeric' });
    if (!byDate[date]) byDate[date] = {};
    byDate[date][t.category] = (byDate[date][t.category] || 0) + t.amount;
  });

  const data = Object.entries(byDate)
    .sort((a, b) => new Date(a[0]) - new Date(b[0]))
    .map(([date, cats]) => ({ date, ...cats }));

  if (data.length === 0) {
    return <div className="chart"><h2>支出分类汇总</h2><p className="empty">暂无数据</p></div>;
  }

  return (
    <div className="chart">
      <h2>支出分类汇总</h2>
      <ResponsiveContainer width="100%" height={300}>
        <BarChart data={data}>
          <CartesianGrid strokeDasharray="3 3" />
          <XAxis dataKey="date" />
          <YAxis />
          <Tooltip formatter={(value) => `¥${value.toFixed(2)}`} />
          <Legend />
          {categories.map(cat => (
            <Bar key={cat} dataKey={cat} stackId="a" fill={CATEGORY_COLORS[cat] || '#868e96'} />
          ))}
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
