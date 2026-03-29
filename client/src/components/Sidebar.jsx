import React from 'react';

export default function Sidebar({ activeView, setActiveView, onLogout }) {
  const menuItems = [
    { id: 'overview', label: '概览', icon: '📊' },
    { id: 'transactions', label: '交易记录', icon: '💰' },
    { id: 'budget', label: '预算管理', icon: '🎯' },
    { id: 'stats', label: '统计分析', icon: '📈' }
  ];

  return (
    <div className="sidebar">
      <div className="logo">💳 记账本</div>
      <nav>
        {menuItems.map(item => (
          <div
            key={item.id}
            className={`menu-item ${activeView === item.id ? 'active' : ''}`}
            onClick={() => setActiveView(item.id)}
          >
            <span className="icon">{item.icon}</span>
            <span>{item.label}</span>
          </div>
        ))}
      </nav>
      <div className="logout-section">
        <button onClick={onLogout} className="logout-btn">🚪 登出</button>
      </div>
    </div>
  );
}
