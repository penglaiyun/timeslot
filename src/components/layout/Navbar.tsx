import { Link, useLocation } from 'react-router-dom';

const navItems = [
  { path: '/', label: '仪表盘' },
  { path: '/timeline', label: '时间线' },
  { path: '/reports', label: '报告' },
  { path: '/settings', label: '设置' },
];

export function Navbar() {
  const location = useLocation();
  const today = new Date();
  const weekDays = ['日', '一', '二', '三', '四', '五', '六'];
  const dateStr = `${today.getFullYear()}年${today.getMonth() + 1}月${today.getDate()}日 周${weekDays[today.getDay()]}`;

  return (
    <nav className="bg-slate-800 px-4 py-2 flex items-center justify-between">
      <div className="flex items-center gap-4">
        <span className="text-white font-bold text-sm">⏱ TimeConsole</span>
        <div className="flex gap-0.5">
          {navItems.map(item => (
            <Link
              key={item.path}
              to={item.path}
              className={`px-2.5 py-1 rounded text-xs ${
                location.pathname === item.path
                  ? 'bg-indigo-500 text-white'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              {item.label}
            </Link>
          ))}
        </div>
      </div>
      <span className="text-slate-400 text-xs">{dateStr}</span>
    </nav>
  );
}
