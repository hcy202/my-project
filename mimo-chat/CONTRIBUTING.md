# 贡献指南

感谢你对 MIMO Chat 的关注！

## 如何贡献

1. Fork 本仓库
2. 创建功能分支：`git checkout -b feature/my-feature`
3. 提交更改：`git commit -m 'feat: add my feature'`
4. 推送分支：`git push origin feature/my-feature`
5. 创建 Pull Request

## 提交规范

使用 [Conventional Commits](https://www.conventionalcommits.org/) 格式：

- `feat:` 新功能
- `fix:` Bug 修复
- `docs:` 文档更新
- `style:` 代码格式
- `refactor:` 重构
- `test:` 测试
- `chore:` 构建/工具

## 开发环境

### 前端

```bash
cd frontend
npm install
npm run dev
```

### 后端

```bash
cd backend
pip install -r requirements.txt
uvicorn main:app --reload
```

## 代码规范

- 前端使用 ESLint + Prettier
- 后端使用 Black + Ruff
- 所有代码需通过类型检查

## 问题反馈

使用 [GitHub Issues](https://github.com/hcy202/mimo-chat/issues) 提交问题。
