# TimeSlot ⏰

一个基于 React + TypeScript 的时间管理与项目工时追踪 PWA 应用。

## 功能特性

- **项目追踪** — 创建项目、设置颜色和预估工时、跟踪完成状态
- **实时计时** — 一键启动计时器，自动关联项目，记录工时
- **周计划排班** — 可视化周视图，拖拽调整时间段，智能冲突检测
- **智能排班算法** — 根据项目优先级和截止日期自动分配工时
- **数据报表** — 堆叠柱状图展示每日工时，饼图展示项目占比
- **时间线视图** — 查看历史工时记录
- **数据备份** — JSON 导出/导入，防止数据丢失
- **离线可用** — 所有数据存储在浏览器 IndexedDB，无需后端

## 技术栈

| 技术 | 用途 |
|------|------|
| React 19 | UI 框架 |
| TypeScript | 类型安全 |
| Vite 8 | 构建工具 |
| Dexie 4 | IndexedDB 封装 |
| Tailwind CSS 4 | 样式 |
| Recharts 3 | 数据可视化 |
| React Router 7 | 路由 |

## 快速开始

```bash
# 安装依赖
npm install

# 启动开发服务器
npm run dev

# 构建生产版本
npm run build
```

## 项目结构

```
src/
├── components/        # UI 组件
│   ├── layout/        # 导航栏、计时器
│   ├── dashboard/     # 仪表盘
│   ├── schedule/      # 周计划
│   ├── timeline/      # 时间线
│   ├── reports/       # 报表
│   ├── settings/      # 设置
│   └── projects/      # 项目管理
├── hooks/             # 数据 Hooks
├── utils/             # 工具函数
├── types/             # 类型定义
└── db/                # 数据库 Schema
```

## 数据模型

- **Project** — 项目信息（名称、颜色、预估工时、截止日期、状态）
- **TimeEntry** — 工时记录（关联项目、起止时间、时长、备注）
- **Schedule** — 排班计划（项目、日期、计划工时）
- **TimeSlot** — 时间段（项目、日期、小时范围）
- **Settings** — 应用配置（工作日、每日目标等）

## License

MIT
