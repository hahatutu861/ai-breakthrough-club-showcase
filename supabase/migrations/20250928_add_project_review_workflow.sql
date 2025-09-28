-- Add project status and review workflow
-- Add status field to projects table
alter table public.projects
add column status text default 'pending' check (status in ('pending', 'approved', 'rejected'));

-- Add rejection reason field
alter table public.projects
add column rejection_reason text;

-- Add reviewer information
alter table public.projects
add column reviewed_by uuid references auth.users(id) on delete set null;

-- Add review timestamp
alter table public.projects
add column reviewed_at timestamptz;

-- Create policy: Admin can review projects
create policy "Admin can review projects" on public.projects
for update using (
  auth.role() = 'authenticated'
  and (
    -- Allow status changes
    exists (
      select 1 from auth.users
      where auth.users.id = auth.uid()
      and auth.users.email in ('admin@example.com') -- Replace with actual admin emails
    )
  )
);

-- Create function to send approval notification (optional)
create function public.notify_project_approval(project_id bigint)
returns void as $$
declare
  project_rec record;
begin
  -- Get project details
  select * into project_rec
  from public.projects
  where id = project_id;

  -- Here you would integrate with an email service
  -- For now, we'll just log the action
  raise notice 'Project % has been approved', project_rec.title;
end;
$$ language plpgsql;

-- Create function to send rejection notification (optional)
create function public.notify_project_rejection(project_id bigint)
returns void as $$
declare
  project_rec record;
begin
  -- Get project details
  select * into project_rec
  from public.projects
  where id = project_id;

  -- Here you would integrate with an email service
  -- For now, we'll just log the action
  raise notice 'Project % has been rejected. Reason: %', project_rec.title, project_rec.rejection_reason;
end;
$$ language plpgsql;

-- Update existing sample projects to be approved
update public.projects
set status = 'approved', reviewed_at = now()
where id in (1, 2, 3, 4, 5, 6);

-- Add some pending projects for testing
insert into public.projects (title, description, technologies, github_url, demo_url, image_url, bootcamp_id, student_name, student_email, is_featured, status) values
('AI聊天机器人', '基于最新LLM技术的智能聊天机器人', array['Next.js', 'TypeScript', 'OpenAI API', 'WebSocket'], 'https://github.com/example/chatbot', 'https://chatbot-demo.vercel.app', 'https://images.unsplash.com/photo-1677442136019-21780ecad995?w=800&h=400&fit=crop', 1, '钱九', 'qianjiu@example.com', false, 'pending'),
('智能推荐系统', '基于协同过滤的个性化推荐引擎', array['Python', 'Flask', 'Scikit-learn', 'React'], 'https://github.com/example/recommendation', 'https://recommendation-demo.vercel.app', 'https://images.unsplash.com/photo-1551288049-bebda4e38f71?w=800&h=400&fit=crop', 2, '吴十', 'wushi@example.com', false, 'pending');