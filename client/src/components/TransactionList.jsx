import React from 'react';

export default function TransactionList({ transactions, onDelete }) {
  return (
    <div className="list">
      <h2>交易记录</h2>
      {transactions.map(t => (
        <div key={t.id} className={`item ${t.type}`}>
          <div>
            <div className="category">{t.category}</div>
            <div className="desc">{t.description}</div>
            <div className="date">{new Date(t.date).toLocaleDateString('zh-CN')}</div>
          </div>
          <div className="amount">
            {t.type === 'income' ? '+' : '-'}¥{t.amount.toFixed(2)}
          </div>
          <button onClick={() => onDelete(t.id)}>删除</button>
        </div>
      ))}
    </div>
  );
}
