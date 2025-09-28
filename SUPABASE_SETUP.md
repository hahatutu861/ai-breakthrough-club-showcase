# Supabase 设置指南

这个指南将帮助你设置 Supabase 项目并连接到 AI Breakthrough Club 应用。

## 1. 创建 Supabase 项目

1. 访问 [Supabase 官网](https://supabase.com) 并注册/登录
2. 点击 "New Project" 创建新项目
3. 填写项目信息：
   - **Project Name**: `ai-breakthrough-club`
   - **Database Password**: 设置一个强密码
   - **Region**: 选择离你最近的区域（建议选择 `East US (North Virginia)` 或 `Southeast Asia (Singapore)`）
4. 点击 "Create new project" 等待项目创建完成（通常需要 2-3 分钟）

## 2. 获取项目凭证

项目创建完成后，在项目仪表板中：

1. 点击左侧菜单的 "Settings" → "API"
2. 复制以下信息：
   - **Project URL**: `https://your-project-id.supabase.co`
   - **anon public key**: `eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...`

## 3. 配置环境变量

在项目根目录创建 `.env.local` 文件：

```bash
# 复制模板文件
cp .env.local.example .env.local
```

编辑 `.env.local` 文件，填入你的 Supabase 凭证：

```env
NEXT_PUBLIC_SUPABASE_URL=your-project-url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
```

## 4. 运行数据库迁移

### 方法一：使用 Supabase CLI（推荐）

1. 安装 Supabase CLI：
```bash
npm install -g supabase
```

2. 登录到 Supabase：
```bash
supabase login
```

3. 链接项目：
```bash
supabase link --project-ref your-project-id
```

4. 推送数据库迁移：
```bash
supabase db push
```

### 方法二：使用 Supabase Dashboard

1. 在 Supabase Dashboard 中，点击 "SQL Editor"
2. 点击 "New query"
3. 复制 `supabase/migrations/20250928_create_ai_breakthrough_tables.sql` 文件的内容
4. 点击 "Run" 执行 SQL

## 5. 验证设置

启动开发服务器：

```bash
npm run dev
```

访问 http://localhost:3000，你应该能看到：

- 首页显示从数据库加载的项目
- 导航栏显示登录按钮
- 能够上传新项目
- 投票功能正常工作

## 6. 身份验证配置（可选）

如果你想启用 GitHub 登录：

1. 在 Supabase Dashboard 中，点击 "Authentication" → "Providers"
2. 找到 "GitHub" 并点击启用
3. 点击 "GitHub Developer Settings" 创建新的 OAuth App
4. 配置：
   - **Homepage URL**: `https://your-project-id.supabase.co`
   - **Authorization callback URL**: `https://your-project-id.supabase.co/auth/v1/callback`
5. 复制 Client ID 和 Client Secret 到 Supabase

## 7. 行级安全策略 (RLS)

数据库迁移文件已经包含了必要的 RLS 策略：

- `bootcamps` 表：所有人可读
- `projects` 表：所有人可读，已认证用户可创建
- `votes` 表：所有人可读和投票（通过 IP 限制重复投票）

## 8. 测试功能

### 测试项目上传
1. 点击导航栏的 "上传作品"
2. 填写项目信息并提交
3. 检查项目是否出现在首页

### 测试投票功能
1. 鼠标悬停在项目卡片上查看背面
2. 点击 "投票支持" 按钮
3. 验证同一 IP 不能重复投票

### 测试用户认证
1. 点击导航栏的 "登录"
2. 使用 GitHub 账户登录
3. 验证用户信息显示正确

## 9. 生产环境部署

在部署到生产环境之前，确保：

1. 在托管平台设置环境变量
2. 更新 Supabase CORS 设置（如果需要）
3. 检查所有功能在生产环境中正常工作

## 10. 故障排除

### 常见问题

**Q: 连接数据库失败**
- 检查 `.env.local` 文件中的 URL 和密钥是否正确
- 确保 Supabase 项目正在运行

**Q: 迁移失败**
- 检查 SQL 语法是否正确
- 确保你有足够的权限

**Q: 认证不工作**
- 检查 GitHub OAuth 应用配置
- 确保回调 URL 正确

**Q: 图片不显示**
- 检查图片 URL 是否有效
- 确保图片域名允许跨域访问

### 获取帮助

如果遇到问题：
1. 查看浏览器控制台的错误信息
2. 检查 Supabase Dashboard 的日志
3. 参考 [Supabase 文档](https://supabase.com/docs)
4. 查看项目的 GitHub Issues