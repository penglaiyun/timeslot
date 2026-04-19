# TimeSlot - Claude Code 项目指令

## 项目概述
TimeSlot 是一个基于 React + TypeScript 的时间管理与项目工时追踪 PWA 应用。所有数据使用 IndexedDB (Dexie) 本地存储，无需后端服务。

## 技术栈
- React 19 + TypeScript + Vite 8
- Dexie 4 (IndexedDB) 客户端存储
- Tailwind CSS 4 样式
- Recharts 3 数据可视化
- React Router DOM 7 路由

## 常用命令
- `npm run dev` — 启动开发服务器
- `npm run build` — 生产构建
- `npm run preview` — 预览构建产物

## 项目结构
```
src/
├── types/index.ts       # TypeScript 类型定义
├── db/index.ts          # Dexie 数据库 Schema & 种子数据
├── hooks/               # 自定义 Hooks（数据层）
├── utils/               # 工具函数（时间、排班、备份）
├── components/
│   ├── layout/          # 导航栏、计时器条
│   ├── dashboard/       # 仪表盘 & 项目卡片
│   ├── schedule/        # 周计划排班视图
│   ├── timeline/        # 时间线视图
│   ├── reports/         # 报表 & 图表
│   ├── settings/        # 设置页面
│   ├── projects/        # 项目创建/编辑弹窗
│   └── shared/          # 通用组件
```

## 编码约定
- 使用函数式组件 + Hooks
- 数据访问通过自定义 Hooks（useProjects, useTimeEntries, useTimer 等）
- 使用 `useLiveQuery` 实现 Dexie 数据的响应式更新
- 不可变数据模式：始终创建新对象，不修改原对象
- UI 文本使用中文
- 文件按功能模块组织，单文件不超过 800 行

## 路由
- `/` — 仪表盘
- `/timeline` — 时间线
- `/reports` — 报表
- `/settings` — 设置

## 数据库表
- **Projects** — 项目（名称、颜色、预估工时、截止日期、状态）
- **TimeEntries** — 工时记录（项目关联、起止时间、时长、备注）
- **Schedules** — 排班计划（项目、日期、计划工时）
- **TimeSlots** — 时间段（项目、日期、起止小时）
- **Settings** — 应用设置（工作日、每日目标、备份时间）

## 注意事项
- 不要修改 `video/` 目录的内容，那是独立的视频项目
- 不要提交 `node_modules/` 的变更
- 所有数据存储在客户端 IndexedDB，无后端 API
