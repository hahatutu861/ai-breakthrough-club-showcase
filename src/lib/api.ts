import { createClient } from './supabase-client'

// 获取所有训练营
export async function getBootcamps() {
  const supabase = createClient()
  const { data, error } = await supabase
    .from('bootcamps')
    .select('*')
    .order('created_at', { ascending: false })

  if (error) {
    console.error('Error fetching bootcamps:', error)
    return []
  }

  return data
}

// 获取所有项目（可选训练营筛选）
export async function getProjects(bootcampId?: number, status: 'all' | 'approved' = 'approved') {
  const supabase = createClient()
  let query = supabase
    .from('projects')
    .select(`
      *,
      bootcamps (
        id,
        name
      )
    `)
    .order('created_at', { ascending: false })

  if (bootcampId) {
    query = query.eq('bootcamp_id', bootcampId)
  }

  if (status !== 'all') {
    query = query.eq('status', status)
  }

  const { data, error } = await query

  if (error) {
    console.error('Error fetching projects:', error)
    return []
  }

  return data
}

// 获取项目投票统计
export async function getProjectVoteStats() {
  const supabase = createClient()
  const { data, error } = await supabase
    .from('project_vote_stats')
    .select('*')
    .order('vote_count', { ascending: false })

  if (error) {
    console.error('Error fetching vote stats:', error)
    return []
  }

  return data
}

// 获取特色项目
export async function getFeaturedProjects() {
  const supabase = createClient()
  const { data, error } = await supabase
    .from('projects')
    .select(`
      *,
      bootcamps (
        id,
        name
      )
    `)
    .eq('is_featured', true)
    .eq('status', 'approved')
    .order('created_at', { ascending: false })
    .limit(6)

  if (error) {
    console.error('Error fetching featured projects:', error)
    return []
  }

  return data
}

// 创建新项目
export async function createProject(project: {
  title: string
  description: string
  technologies: string[]
  github_url?: string
  demo_url?: string
  image_url?: string
  bootcamp_id: number
  student_name: string
  student_email?: string
}) {
  const supabase = createClient()

  const { data, error } = await supabase
    .from('projects')
    .insert([project])
    .select()

  if (error) {
    console.error('Error creating project:', error)
    throw error
  }

  return data[0]
}

// 投票功能
export async function voteForProject(projectId: number, voterIp: string) {
  const supabase = createClient()

  try {
    const { data, error } = await supabase
      .from('votes')
      .insert([{
        project_id: projectId,
        voter_ip: voterIp
      }])
      .select()

    if (error) {
      // 如果是唯一约束错误，说明已经投过票
      if (error.code === '23505') {
        throw new Error('您已经为这个项目投过票了')
      }
      throw error
    }

    return data[0]
  } catch (error) {
    console.error('Error voting for project:', error)
    throw error
  }
}

// 获取项目的投票数
export async function getProjectVotes(projectId: number) {
  const supabase = createClient()
  const { data, error } = await supabase
    .from('votes')
    .select('id')
    .eq('project_id', projectId)

  if (error) {
    console.error('Error fetching project votes:', error)
    return 0
  }

  return data.length
}

// 检查用户是否已投票
export async function hasUserVoted(projectId: number, voterIp: string) {
  const supabase = createClient()
  const { data, error } = await supabase
    .from('votes')
    .select('id')
    .eq('project_id', projectId)
    .eq('voter_ip', voterIp)
    .single()

  if (error && error.code !== 'PGRST116') { // PGRST116 = not found
    console.error('Error checking vote status:', error)
    return false
  }

  return !!data
}

// 更新项目浏览次数
export async function incrementProjectViews(projectId: number) {
  const supabase = createClient()
  const { error } = await supabase.rpc('increment_views', {
    project_id: projectId
  })

  if (error) {
    console.error('Error incrementing project views:', error)
  }
}

// 获取待审核项目
export async function getPendingProjects() {
  const supabase = createClient()
  const { data, error } = await supabase
    .from('projects')
    .select(`
      *,
      bootcamps (
        id,
        name
      )
    `)
    .eq('status', 'pending')
    .order('created_at', { ascending: true })

  if (error) {
    console.error('Error fetching pending projects:', error)
    return []
  }

  return data
}

// 审核项目 - 通过
export async function approveProject(projectId: number, reviewerId: string) {
  const supabase = createClient()

  const { data, error } = await supabase
    .from('projects')
    .update({
      status: 'approved',
      reviewed_by: reviewerId,
      reviewed_at: new Date().toISOString(),
      rejection_reason: null
    })
    .eq('id', projectId)
    .select()
    .single()

  if (error) {
    console.error('Error approving project:', error)
    throw error
  }

  // 触发通知函数（可选）
  await supabase.rpc('notify_project_approval', { project_id: projectId })

  return data
}

// 审核项目 - 拒绝
export async function rejectProject(projectId: number, reviewerId: string, reason: string) {
  const supabase = createClient()

  const { data, error } = await supabase
    .from('projects')
    .update({
      status: 'rejected',
      reviewed_by: reviewerId,
      reviewed_at: new Date().toISOString(),
      rejection_reason: reason
    })
    .eq('id', projectId)
    .select()
    .single()

  if (error) {
    console.error('Error rejecting project:', error)
    throw error
  }

  // 触发通知函数（可选）
  await supabase.rpc('notify_project_rejection', { project_id: projectId })

  return data
}

// 获取审核统计
export async function getReviewStats() {
  const supabase = createClient()
  const { data, error } = await supabase
    .from('projects')
    .select('status')

  if (error) {
    console.error('Error fetching review stats:', error)
    return { pending: 0, approved: 0, rejected: 0 }
  }

  const stats = {
    pending: data.filter(p => p.status === 'pending').length,
    approved: data.filter(p => p.status === 'approved').length,
    rejected: data.filter(p => p.status === 'rejected').length
  }

  return stats
}