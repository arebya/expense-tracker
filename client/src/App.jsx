import React, { useState, useEffect } from 'react';
import Sidebar from './components/Sidebar';
import TransactionForm from './components/TransactionForm';
import TransactionList from './components/TransactionList';
import Chart from './components/Chart';
import StatsChart from './components/StatsChart';
import Auth from './components/Auth';
import './App.css';

export default function App() {
  const [user, setUser] = useState(null);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [loading, setLoading] = useState(true);
  const [transactions, setTransactions] = useState([]);
  const [budget, setBudget] = useState(0);
  const [showBudgetForm, setShowBudgetForm] = useState(false);
  const [budgetInput, setBudgetInput] = useState('');
  const [activeView, setActiveView] = useState('overview');
  const currentMonth = new Date().toISOString().slice(0, 7);

  useEffect(() => {
    fetch('http://localhost:3001/api/auth/me', { credentials: 'include' })
      .then(res => res.ok ? res.json() : Promise.reject())
      .then(data => {
        setUser(data);
        setIsAuthenticated(true);
        return Promise.all([
          fetch('http://localhost:3001/api/transactions', { credentials: 'include' }).then(r => r.json()),
          fetch(`http://localhost:3001/api/budget?month=${currentMonth}`, { credentials: 'include' }).then(r => r.json())
        ]);
      })
      .then(([trans, budgetData]) => {
        setTransactions(trans);
        setBudget(budgetData.amount);
      })
      .catch(() => setIsAuthenticated(false))
      .finally(() => setLoading(false));
  }, []);

  const addTransaction = async (transaction) => {
    const res = await fetch('http://localhost:3001/api/transactions', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify(transaction)
    });
    if (!res.ok) return setIsAuthenticated(false);
    const data = await res.json();
    setTransactions([{ ...transaction, id: data.id }, ...transactions]);
  };

  const deleteTransaction = async (id) => {
    const res = await fetch(`http://localhost:3001/api/transactions/${id}`, {
      method: 'DELETE',
      credentials: 'include'
    });
    if (!res.ok) return setIsAuthenticated(false);
    setTransactions(transactions.filter(t => t.id !== id));
  };

  const setBudgetAmount = async (amount) => {
    const res = await fetch('http://localhost:3001/api/budget', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify({ amount, month: currentMonth })
    });
    if (!res.ok) return setIsAuthenticated(false);
    setBudget(amount);
    setShowBudgetForm(false);
  };

  const handleLogin = async (userData) => {
    setUser(userData);
    setIsAuthenticated(true);

    try {
      const [trans, budgetData] = await Promise.all([
        fetch('http://localhost:3001/api/transactions', { credentials: 'include' }).then(r => r.json()),
        fetch(`http://localhost:3001/api/budget?month=${currentMonth}`, { credentials: 'include' }).then(r => r.json())
      ]);
      setTransactions(trans);
      setBudget(budgetData.amount);
    } catch (err) {
      console.error('Failed to load data:', err);
    }
  };

  const handleLogout = async () => {
    await fetch('http://localhost:3001/api/auth/logout', {
      method: 'POST',
      credentials: 'include'
    });
    setIsAuthenticated(false);
    setUser(null);
  };

  if (loading) return (
    <div style={{
      display: 'flex',
      justifyContent: 'center',
      alignItems: 'center',
      height: '100vh',
      fontSize: '18px',
      color: 'white'
    }}>
      <div style={{
        textAlign: 'center',
        animation: 'fadeIn 0.5s ease'
      }}>
        <div style={{
          width: '50px',
          height: '50px',
          border: '4px solid rgba(255,255,255,0.3)',
          borderTop: '4px solid white',
          borderRadius: '50%',
          animation: 'spin 1s linear infinite',
          margin: '0 auto 20px'
        }}></div>
        加载中...
      </div>
    </div>
  );
  if (!isAuthenticated) return <Auth onLogin={handleLogin} />;

  const monthExpense = transactions
    .filter(t => t.type === 'expense' && t.date.startsWith(currentMonth))
    .reduce((acc, t) => acc + t.amount, 0);

  const remaining = budget - monthExpense;
  const percentage = budget > 0 ? (monthExpense / budget) * 100 : 0;

  return (
    <div className="app-container">
      <Sidebar activeView={activeView} setActiveView={setActiveView} onLogout={handleLogout} />
      <div className="main-content">
        <header>
          <h1>
            {activeView === 'overview' && '概览'}
            {activeView === 'transactions' && '交易记录'}
            {activeView === 'budget' && '预算管理'}
            {activeView === 'stats' && '统计分析'}
          </h1>
          <div className="balance">余额: ¥{remaining.toFixed(2)}</div>
        </header>

        {activeView === 'overview' && (
          <>
            <div className="budget-card">
              <div className="budget-header">
                <h2>本月预算</h2>
                <button onClick={() => setActiveView('budget')}>管理</button>
              </div>
              {budget > 0 && (
                <>
                  <div className="budget-info">
                    <span>已支出: ¥{monthExpense.toFixed(2)}</span>
                    <span className={remaining < 0 ? 'over' : ''}>
                      剩余: ¥{remaining.toFixed(2)}
                    </span>
                  </div>
                  <div className="progress-bar">
                    <div className={`progress ${percentage > 100 ? 'over' : ''}`}
                         style={{ width: `${Math.min(percentage, 100)}%` }} />
                  </div>
                  {remaining < 0 && <div className="warning">⚠️ 预算已超支</div>}
                </>
              )}
            </div>
            <Chart transactions={transactions} />
          </>
        )}

        {activeView === 'transactions' && (
          <>
            <TransactionForm onAdd={addTransaction} />
            <TransactionList transactions={transactions} onDelete={deleteTransaction} />
          </>
        )}

        {activeView === 'budget' && (
          <div className="budget-card">
            <div className="budget-header">
              <h2>设置月度预算</h2>
            </div>
            <div className="budget-form">
              <input
                type="number"
                placeholder="输入预算金额"
                value={budgetInput}
                onChange={(e) => setBudgetInput(e.target.value)}
              />
              <button onClick={() => budgetInput && setBudgetAmount(parseFloat(budgetInput))}>
                保存
              </button>
            </div>
            <div className="budget-info">
              <span>当前预算: {budget > 0 ? `¥${budget.toFixed(2)}` : '-'}</span>
              <span>已支出: {budget > 0 ? `¥${monthExpense.toFixed(2)}` : '-'}</span>
              <span className={remaining < 0 ? 'over' : ''}>
                剩余: {budget > 0 ? `¥${remaining.toFixed(2)}` : '-'}
              </span>
            </div>
          </div>
        )}

        {activeView === 'stats' && (
          <StatsChart transactions={transactions} />
        )}
      </div>
    </div>
  );
}
