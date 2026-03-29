import React, { useState } from 'react';

const CATEGORIES = {
  income: ['工资', '奖金', '其他收入'],
  expense: ['餐饮', '交通', '购物', '娱乐', '住房', '其他']
};

export default function TransactionForm({ onAdd }) {
  const [type, setType] = useState('expense');
  const [amount, setAmount] = useState('');
  const [category, setCategory] = useState('餐饮');
  const [description, setDescription] = useState('');
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!amount || isSubmitting) return;

    setIsSubmitting(true);
    await onAdd({
      type,
      amount: parseFloat(amount),
      category,
      description,
      date: new Date(date).toISOString()
    });
    setAmount('');
    setDescription('');
    setIsSubmitting(false);
  };

  return (
    <form className="form" onSubmit={handleSubmit}>
      <div className="form-row">
        <select value={type} onChange={e => { setType(e.target.value); setCategory(CATEGORIES[e.target.value][0]); }}>
          <option value="expense">支出</option>
          <option value="income">收入</option>
        </select>
        <input type="number" placeholder="金额" value={amount} onChange={e => setAmount(e.target.value)} />
        <select value={category} onChange={e => setCategory(e.target.value)}>
          {CATEGORIES[type].map(c => <option key={c}>{c}</option>)}
        </select>
        <input type="date" value={date} onChange={e => setDate(e.target.value)} />
      </div>
      <input type="text" placeholder="备注（可选）" value={description} onChange={e => setDescription(e.target.value)} />
      <button type="submit" disabled={isSubmitting}>
        {isSubmitting ? '添加中...' : '添加'}
      </button>
    </form>
  );
}
