-- AI Breakthrough Club Database Schema
-- 创建训练营表
create table public.bootcamps (
  id bigint primary key generated always as identity,
  name text not null,
  description text,
  start_date date,
  end_date date,
  is_active boolean default true,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

-- 创建项目表
create table public.projects (
  id bigint primary key generated always as identity,
  title text not null,
  description text not null,
  technologies text[], -- 技术栈数组
  github_url text,
  demo_url text,
  image_url text,
  bootcamp_id bigint references public.bootcamps(id) on delete cascade,
  student_name text not null,
  student_email text,
  is_featured boolean default false,
  view_count bigint default 0,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

-- 创建投票表
create table public.votes (
  id bigint primary key generated always as identity,
  project_id bigint references public.projects(id) on delete cascade,
  voter_ip text not null, -- 投票者IP地址
  user_id uuid references auth.users(id) on delete set null, -- 如果用户登录则记录用户ID
  created_at timestamptz default now(),
  unique(project_id, voter_ip) -- 防止同一IP对同一项目重复投票
);

-- 启用行级安全策略
alter table public.bootcamps enable row level security;
alter table public.projects enable row level security;
alter table public.votes enable row level security;

-- 创建策略：所有人可以读取训练营信息
create policy "Public can read bootcamps" on public.bootcamps
for select using (true);

-- 创建策略：所有人可以读取项目信息
create policy "Public can read projects" on public.projects
for select using (true);

-- 创建策略：已认证用户可以创建项目
create policy "Authenticated users can create projects" on public.projects
for insert with check (auth.role() = 'authenticated');

-- 创建策略：项目创建者可以更新自己的项目
create policy "Users can update own projects" on public.projects
for update using (
  auth.role() = 'authenticated'
  and exists (
    select 1 from auth.users
    where auth.users.id = auth.uid()
    and auth.users.email = public.projects.student_email
  )
);

-- 创建策略：所有人可以投票（通过IP限制）
create policy "Public can vote" on public.votes
for insert with check (true);

-- 创建策略：所有人可以读取投票记录
create policy "Public can read votes" on public.votes
for select using (true);

-- 创建项目投票统计视图
create view public.project_vote_stats as
select
  p.id,
  p.title,
  p.student_name,
  p.view_count,
  count(v.id) as vote_count,
  p.created_at
from public.projects p
left join public.votes v on p.id = v.project_id
group by p.id, p.title, p.student_name, p.view_count, p.created_at;

-- 创建触发器函数：更新updated_at时间戳
create function public.handle_updated_at()
returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql;

-- 创建递增浏览次数的函数
create function public.increment_views(project_id bigint)
returns void as $$
begin
  update public.projects
  set view_count = view_count + 1
  where id = project_id;
end;
$$ language plpgsql;

-- 为projects表创建updated_at触发器
create trigger handle_projects_updated_at
  before update on public.projects
  for each row
  execute function public.handle_updated_at();

-- 为bootcamps表创建updated_at触发器
create trigger handle_bootcamps_updated_at
  before update on public.bootcamps
  for each row
  execute function public.handle_updated_at();

-- 插入示例数据
-- 插入示例训练营
insert into public.bootcamps (name, description, start_date, end_date, is_active) values
('AI编程训练营第1期', '专注于AI应用开发的全栈训练营', '2024-01-15', '2024-03-15', true),
('AI编程训练营第2期', '深入机器学习与前端开发的综合训练营', '2024-04-01', '2024-06-01', true),
('AI编程训练营第3期', '最新AI技术与实战项目训练营', '2024-07-01', '2024-09-01', false);

-- 插入示例项目
insert into public.projects (title, description, technologies, github_url, demo_url, image_url, bootcamp_id, student_name, student_email, is_featured) values
('AI智能助手', '基于GPT的智能对话助手，支持多轮对话和上下文理解', array['Next.js', 'TypeScript', 'OpenAI API', 'Tailwind CSS'], 'https://github.com/example/ai-assistant', 'https://ai-assistant-demo.vercel.app', 'https://images.unsplash.com/photo-1677442136019-21780ecad995?w=800&h=400&fit=crop', 1, '张三', 'zhangsan@example.com', true),
('机器学习可视化平台', '交互式机器学习模型训练和可视化平台', array['Python', 'React', 'D3.js', 'Flask'], 'https://github.com/example/ml-viz', 'https://ml-viz-demo.vercel.app', 'https://images.unsplash.com/photo-1551288049-bebda4e38f71?w=800&h=400&fit=crop', 1, '李四', 'lisi@example.com', true),
('AI图像识别应用', '基于深度学习的图像识别和分类Web应用', array['Vue.js', 'Python', 'TensorFlow', 'Node.js'], 'https://github.com/example/image-recognition', 'https://image-recognition-demo.vercel.app', 'https://images.unsplash.com/photo-1551030173-122aabcdd5ee?w=800&h=400&fit=crop', 2, '王五', 'wangwu@example.com', false),
('智能代码审查工具', '自动化的代码质量审查和优化建议工具', array['Next.js', 'TypeScript', 'Anthropic API', 'Prisma'], 'https://github.com/example/code-review', 'https://code-review-demo.vercel.app', 'https://images.unsplash.com/photo-1555066931-4365d14bab8c?w=800&h=400&fit=crop', 2, '赵六', 'zhaoliu@example.com', false),
('AI驱动的数据分析平台', '使用人工智能进行数据分析和洞察生成的平台', array['React', 'Python', 'Pandas', 'Scikit-learn'], 'https://github.com/example/data-analysis', 'https://data-analysis-demo.vercel.app', 'https://images.unsplash.com/photo-1551288049-bebda4e38f71?w=800&h=400&fit=crop', 3, '孙七', 'sunqi@example.com', false),
('自然语言处理工具包', '中文文本处理和情感分析的完整工具包', array['Next.js', 'TypeScript', 'Transformers', 'FastAPI'], 'https://github.com/example/nlp-toolkit', 'https://nlp-toolkit-demo.vercel.app', 'https://images.unsplash.com/photo-1677442136019-21780ecad995?w=800&h=400&fit=crop', 3, '周八', 'zhouba@example.com', false);

-- 插入示例投票数据
insert into public.votes (project_id, voter_ip) values
(1, '192.168.1.1'),
(1, '192.168.1.2'),
(1, '192.168.1.3'),
(2, '192.168.1.1'),
(2, '192.168.1.4'),
(3, '192.168.1.2'),
(4, '192.168.1.5'),
(4, '192.168.1.6'),
(5, '192.168.1.3'),
(6, '192.168.1.4');