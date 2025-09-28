'use client'

import { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import {
  Settings, Users, FileText, BarChart3,
  Shield, AlertCircle, CheckCircle, Clock,
  Plus, Edit, Trash2, Search, Filter, Eye, X
} from 'lucide-react'
import { Navigation } from '@/components/Navigation'
import { Footer } from '@/components/Footer'
import { Project, Bootcamp } from '@/types/database'
import { getProjects, getBootcamps, getProjectVoteStats, getPendingProjects, getReviewStats, approveProject, rejectProject } from '@/lib/api'
import { AuthButton } from '@/components/AuthButton'

type AdminTab = 'overview' | 'projects' | 'bootcamps' | 'review' | 'users' | 'settings'

interface ProjectWithStats extends Project {
  vote_count?: number
  bootcamp_name?: string
}

export default function AdminPage() {
  const [projects, setProjects] = useState<ProjectWithStats[]>([])
  const [bootcamps, setBootcamps] = useState<Bootcamp[]>([])
  const [voteStats, setVoteStats] = useState<any[]>([])
  const [pendingProjects, setPendingProjects] = useState<any[]>([])
  const [reviewStats, setReviewStats] = useState({ pending: 0, approved: 0, rejected: 0 })
  const [isLoading, setIsLoading] = useState(true)
  const [activeTab, setActiveTab] = useState<AdminTab>('overview')

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [projectsData, bootcampsData, voteStatsData, pendingProjectsData, reviewStatsData] = await Promise.all([
          getProjects(),
          getBootcamps(),
          getProjectVoteStats(),
          getPendingProjects(),
          getReviewStats()
        ])

        // Enhance projects with vote stats and bootcamp names
        const enhancedProjects = projectsData.map(project => ({
          ...project,
          vote_count: voteStatsData.find(stat => stat.id === project.id)?.vote_count || 0,
          bootcamp_name: bootcampsData.find(bootcamp => bootcamp.id === project.bootcamp_id)?.name
        }))

        setProjects(enhancedProjects)
        setBootcamps(bootcampsData)
        setVoteStats(voteStatsData)
        setPendingProjects(pendingProjectsData)
        setReviewStats(reviewStatsData)
      } catch (error) {
        console.error('Failed to fetch admin data:', error)
      } finally {
        setIsLoading(false)
      }
    }

    fetchData()
  }, [])

  // Calculate statistics
  const stats = {
    totalProjects: projects.length,
    totalVotes: projects.reduce((sum, project) => sum + (project.vote_count || 0), 0),
    totalViews: projects.reduce((sum, project) => sum + (project.view_count || 0), 0),
    totalBootcamps: bootcamps.length,
    featuredProjects: projects.filter(p => p.is_featured).length,
    recentProjects: projects.filter(p => {
      const createdDate = new Date(p.created_at)
      const weekAgo = new Date()
      weekAgo.setDate(weekAgo.getDate() - 7)
      return createdDate > weekAgo
    }).length,
    pendingProjects: reviewStats.pending,
    approvedProjects: reviewStats.approved,
    rejectedProjects: reviewStats.rejected
  }

  const adminTabs = [
    { id: 'overview' as AdminTab, name: '概览', icon: BarChart3 },
    { id: 'projects' as AdminTab, name: '项目管理', icon: FileText },
    { id: 'bootcamps' as AdminTab, name: '训练营管理', icon: Users },
    { id: 'review' as AdminTab, name: '作品审核', icon: Eye },
    { id: 'users' as AdminTab, name: '用户管理', icon: Users },
    { id: 'settings' as AdminTab, name: '系统设置', icon: Settings }
  ]

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gray-50 dark:bg-gray-900">
        <Navigation />
        <div className="flex items-center justify-center py-20">
          <div className="text-center">
            <div className="w-16 h-16 animate-spin rounded-full border-4 border-blue-600 border-t-transparent mx-auto mb-4"></div>
            <p className="text-gray-600 dark:text-gray-400">正在加载管理面板...</p>
          </div>
        </div>
        <Footer />
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900">
      <Navigation />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Header */}
        <div className="mb-8">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold text-gray-900 dark:text-white mb-2">
                管理面板
              </h1>
              <p className="text-gray-600 dark:text-gray-400">
                管理训练营、项目和用户数据
              </p>
            </div>
            <div className="flex items-center space-x-4">
              <AuthButton />
            </div>
          </div>
        </div>

        {/* Admin Navigation */}
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm mb-8">
          <nav className="flex space-x-1 p-1">
            {adminTabs.map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`flex items-center space-x-2 px-4 py-2 rounded-lg transition-colors ${
                  activeTab === tab.id
                    ? 'bg-blue-100 dark:bg-blue-900 text-blue-700 dark:text-blue-300'
                    : 'text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-700'
                }`}
              >
                <tab.icon className="w-4 h-4" />
                <span>{tab.name}</span>
              </button>
            ))}
          </nav>
        </div>

        {/* Tab Content */}
        <div className="space-y-6">
          {activeTab === 'overview' && (
            <OverviewTab stats={stats} recentProjects={projects.slice(0, 5)} />
          )}
          {activeTab === 'projects' && (
            <ProjectsTab projects={projects} bootcamps={bootcamps} />
          )}
          {activeTab === 'bootcamps' && (
            <BootcampsTab bootcamps={bootcamps} />
          )}
          {activeTab === 'review' && (
            <ReviewTab pendingProjects={pendingProjects} />
          )}
          {activeTab === 'users' && (
            <UsersTab />
          )}
          {activeTab === 'settings' && (
            <SettingsTab />
          )}
        </div>
      </div>

      <Footer />
    </div>
  )
}

// Overview Tab Component
function OverviewTab({ stats, recentProjects }: { stats: any; recentProjects: ProjectWithStats[] }) {
  return (
    <div className="space-y-6">
      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <StatCard
          title="总项目数"
          value={stats.totalProjects}
          icon={FileText}
          color="blue"
        />
        <StatCard
          title="总投票数"
          value={stats.totalVotes}
          icon={CheckCircle}
          color="green"
        />
        <StatCard
          title="总浏览量"
          value={stats.totalViews}
          icon={BarChart3}
          color="purple"
        />
        <StatCard
          title="训练营数"
          value={stats.totalBootcamps}
          icon={Users}
          color="orange"
        />
      </div>

      {/* Review Stats */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600 dark:text-gray-400 mb-1">待审核作品</p>
              <p className="text-2xl font-bold text-gray-900 dark:text-white">{stats.pendingProjects}</p>
            </div>
            <div className="p-3 rounded-lg bg-yellow-100 dark:bg-yellow-900 text-yellow-600 dark:text-yellow-400">
              <Clock className="w-6 h-6" />
            </div>
          </div>
        </div>
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600 dark:text-gray-400 mb-1">已通过作品</p>
              <p className="text-2xl font-bold text-gray-900 dark:text-white">{stats.approvedProjects}</p>
            </div>
            <div className="p-3 rounded-lg bg-green-100 dark:bg-green-900 text-green-600 dark:text-green-400">
              <CheckCircle className="w-6 h-6" />
            </div>
          </div>
        </div>
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600 dark:text-gray-400 mb-1">已拒绝作品</p>
              <p className="text-2xl font-bold text-gray-900 dark:text-white">{stats.rejectedProjects}</p>
            </div>
            <div className="p-3 rounded-lg bg-red-100 dark:bg-red-900 text-red-600 dark:text-red-400">
              <X className="w-6 h-6" />
            </div>
          </div>
        </div>
      </div>

      {/* Recent Projects */}
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm p-6">
        <h2 className="text-xl font-semibold mb-4 flex items-center space-x-2">
          <Clock className="w-5 h-5" />
          <span>最近项目</span>
        </h2>
        <div className="space-y-3">
          {recentProjects.map((project) => (
            <div key={project.id} className="flex items-center justify-between p-3 bg-gray-50 dark:bg-gray-700 rounded-lg">
              <div className="flex items-center space-x-3">
                <div className="w-10 h-10 bg-blue-100 dark:bg-blue-900 rounded-lg flex items-center justify-center">
                  <FileText className="w-5 h-5 text-blue-600 dark:text-blue-400" />
                </div>
                <div>
                  <h3 className="font-medium text-gray-900 dark:text-white">{project.title}</h3>
                  <p className="text-sm text-gray-500 dark:text-gray-400">
                    {project.student_name} · {project.bootcamp_name}
                  </p>
                </div>
              </div>
              <div className="flex items-center space-x-4 text-sm text-gray-500 dark:text-gray-400">
                <span>🗳️ {project.vote_count || 0}</span>
                <span>👁️ {project.view_count || 0}</span>
                <span className={`px-2 py-1 rounded-full text-xs ${
                  project.is_featured
                    ? 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200'
                    : 'bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-200'
                }`}>
                  {project.is_featured ? '精选' : '普通'}
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

// Projects Tab Component
function ProjectsTab({ projects, bootcamps }: { projects: ProjectWithStats[]; bootcamps: Bootcamp[] }) {
  const [searchTerm, setSearchTerm] = useState('')
  const [filteredProjects, setFilteredProjects] = useState(projects)

  useEffect(() => {
    const filtered = projects.filter(project =>
      project.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
      project.student_name.toLowerCase().includes(searchTerm.toLowerCase())
    )
    setFilteredProjects(filtered)
  }, [projects, searchTerm])

  return (
    <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm p-6">
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-xl font-semibold">项目管理</h2>
        <div className="flex items-center space-x-4">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
            <input
              type="text"
              placeholder="搜索项目..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-9 pr-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
            />
          </div>
          <button className="flex items-center space-x-2 bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors">
            <Plus className="w-4 h-4" />
            <span>添加项目</span>
          </button>
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full">
          <thead>
            <tr className="border-b border-gray-200 dark:border-gray-700">
              <th className="text-left py-3 px-4 font-medium text-gray-900 dark:text-white">项目名称</th>
              <th className="text-left py-3 px-4 font-medium text-gray-900 dark:text-white">作者</th>
              <th className="text-left py-3 px-4 font-medium text-gray-900 dark:text-white">训练营</th>
              <th className="text-left py-3 px-4 font-medium text-gray-900 dark:text-white">投票</th>
              <th className="text-left py-3 px-4 font-medium text-gray-900 dark:text-white">浏览</th>
              <th className="text-left py-3 px-4 font-medium text-gray-900 dark:text-white">状态</th>
              <th className="text-left py-3 px-4 font-medium text-gray-900 dark:text-white">操作</th>
            </tr>
          </thead>
          <tbody>
            {filteredProjects.map((project) => (
              <tr key={project.id} className="border-b border-gray-200 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-700">
                <td className="py-3 px-4">
                  <div className="font-medium text-gray-900 dark:text-white">{project.title}</div>
                  <div className="text-sm text-gray-500 dark:text-gray-400">{project.technologies.slice(0, 3).join(', ')}</div>
                </td>
                <td className="py-3 px-4">{project.student_name}</td>
                <td className="py-3 px-4">{project.bootcamp_name}</td>
                <td className="py-3 px-4">{project.vote_count || 0}</td>
                <td className="py-3 px-4">{project.view_count || 0}</td>
                <td className="py-3 px-4">
                  <span className={`px-2 py-1 rounded-full text-xs ${
                    project.is_featured
                      ? 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200'
                      : 'bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-200'
                  }`}>
                    {project.is_featured ? '精选' : '普通'}
                  </span>
                </td>
                <td className="py-3 px-4">
                  <div className="flex items-center space-x-2">
                    <button className="p-1 text-blue-600 hover:bg-blue-100 dark:hover:bg-blue-900 rounded">
                      <Edit className="w-4 h-4" />
                    </button>
                    <button className="p-1 text-red-600 hover:bg-red-100 dark:hover:bg-red-900 rounded">
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}

// Bootcamps Tab Component
function BootcampsTab({ bootcamps }: { bootcamps: Bootcamp[] }) {
  return (
    <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm p-6">
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-xl font-semibold">训练营管理</h2>
        <button className="flex items-center space-x-2 bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors">
          <Plus className="w-4 h-4" />
          <span>添加训练营</span>
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {bootcamps.map((bootcamp) => (
          <div key={bootcamp.id} className="border border-gray-200 dark:border-gray-700 rounded-lg p-4">
            <div className="flex items-center justify-between mb-3">
              <h3 className="font-semibold text-gray-900 dark:text-white">{bootcamp.name}</h3>
              <span className={`px-2 py-1 rounded-full text-xs ${
                bootcamp.is_active
                  ? 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200'
                  : 'bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-200'
              }`}>
                {bootcamp.is_active ? '活跃' : '非活跃'}
              </span>
            </div>
            <p className="text-gray-600 dark:text-gray-400 text-sm mb-4">{bootcamp.description}</p>
            <div className="flex items-center justify-between text-sm text-gray-500 dark:text-gray-400">
              <span>
                {bootcamp.start_date && `${bootcamp.start_date} - ${bootcamp.end_date}`}
              </span>
              <div className="flex items-center space-x-2">
                <button className="p-1 text-blue-600 hover:bg-blue-100 dark:hover:bg-blue-900 rounded">
                  <Edit className="w-4 h-4" />
                </button>
                <button className="p-1 text-red-600 hover:bg-red-100 dark:hover:bg-red-900 rounded">
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}

// Users Tab Component
function UsersTab() {
  return (
    <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm p-6">
      <h2 className="text-xl font-semibold mb-6">用户管理</h2>
      <div className="text-center py-12 text-gray-500 dark:text-gray-400">
        <Users className="w-16 h-16 mx-auto mb-4" />
        <p>用户管理功能开发中...</p>
      </div>
    </div>
  )
}

// Review Tab Component
function ReviewTab({ pendingProjects }: { pendingProjects: any[] }) {
  const [selectedProject, setSelectedProject] = useState<any>(null)
  const [rejectionReason, setRejectionReason] = useState('')
  const [isProcessing, setIsProcessing] = useState(false)

  const handleApprove = async (projectId: number) => {
    setIsProcessing(true)
    try {
      await approveProject(projectId, 'admin-user-id') // In real app, get from auth
      setSelectedProject(null)
      // Refresh the page or update state
      window.location.reload()
    } catch (error) {
      console.error('Error approving project:', error)
      alert('审批失败，请重试')
    } finally {
      setIsProcessing(false)
    }
  }

  const handleReject = async (projectId: number) => {
    if (!rejectionReason.trim()) {
      alert('请输入拒绝原因')
      return
    }

    setIsProcessing(true)
    try {
      await rejectProject(projectId, 'admin-user-id', rejectionReason) // In real app, get from auth
      setSelectedProject(null)
      setRejectionReason('')
      // Refresh the page or update state
      window.location.reload()
    } catch (error) {
      console.error('Error rejecting project:', error)
      alert('拒绝失败，请重试')
    } finally {
      setIsProcessing(false)
    }
  }

  return (
    <div className="space-y-6">
      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600 dark:text-gray-400 mb-1">待审核</p>
              <p className="text-2xl font-bold text-gray-900 dark:text-white">{pendingProjects.length}</p>
            </div>
            <div className="p-3 rounded-lg bg-yellow-100 dark:bg-yellow-900 text-yellow-600 dark:text-yellow-400">
              <Clock className="w-6 h-6" />
            </div>
          </div>
        </div>
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600 dark:text-gray-400 mb-1">今日已审核</p>
              <p className="text-2xl font-bold text-gray-900 dark:text-white">0</p>
            </div>
            <div className="p-3 rounded-lg bg-green-100 dark:bg-green-900 text-green-600 dark:text-green-400">
              <CheckCircle className="w-6 h-6" />
            </div>
          </div>
        </div>
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600 dark:text-gray-400 mb-1">平均审核时间</p>
              <p className="text-2xl font-bold text-gray-900 dark:text-white">2小时</p>
            </div>
            <div className="p-3 rounded-lg bg-blue-100 dark:bg-blue-900 text-blue-600 dark:text-blue-400">
              <BarChart3 className="w-6 h-6" />
            </div>
          </div>
        </div>
      </div>

      {/* Pending Projects List */}
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm p-6">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-xl font-semibold">待审核作品 ({pendingProjects.length})</h2>
        </div>

        {pendingProjects.length === 0 ? (
          <div className="text-center py-12 text-gray-500 dark:text-gray-400">
            <CheckCircle className="w-16 h-16 mx-auto mb-4" />
            <p className="text-lg">暂无待审核作品</p>
            <p className="text-sm">所有作品都已审核完毕</p>
          </div>
        ) : (
          <div className="space-y-4">
            {pendingProjects.map((project) => (
              <div key={project.id} className="border border-gray-200 dark:border-gray-700 rounded-lg p-4">
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <div className="flex items-center space-x-2 mb-2">
                      <h3 className="text-lg font-semibold text-gray-900 dark:text-white">{project.title}</h3>
                      <span className="px-2 py-1 bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200 rounded-full text-xs">
                        待审核
                      </span>
                    </div>
                    <p className="text-gray-600 dark:text-gray-400 mb-2">{project.description}</p>
                    <div className="flex items-center space-x-4 text-sm text-gray-500 dark:text-gray-400">
                      <span>作者: {project.student_name}</span>
                      <span>训练营: {project.bootcamps?.name}</span>
                      <span>提交时间: {new Date(project.created_at).toLocaleDateString()}</span>
                    </div>
                    <div className="flex items-center space-x-2 mt-2">
                      {project.technologies?.map((tech: string, index: number) => (
                        <span key={index} className="px-2 py-1 bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200 rounded text-xs">
                          {tech}
                        </span>
                      ))}
                    </div>
                  </div>
                  <div className="flex items-center space-x-2 ml-4">
                    <button
                      onClick={() => setSelectedProject(project)}
                      className="px-3 py-1 bg-blue-600 text-white rounded hover:bg-blue-700 transition-colors"
                    >
                      审核
                    </button>
                    <a
                      href={project.github_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="px-3 py-1 bg-gray-600 text-white rounded hover:bg-gray-700 transition-colors"
                    >
                      代码
                    </a>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Review Modal */}
      {selectedProject && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white dark:bg-gray-800 rounded-lg max-w-2xl w-full max-h-[90vh] overflow-y-auto">
            <div className="p-6">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-xl font-semibold">审核作品: {selectedProject.title}</h3>
                <button
                  onClick={() => {
                    setSelectedProject(null)
                    setRejectionReason('')
                  }}
                  className="text-gray-500 hover:text-gray-700"
                >
                  <X className="w-6 h-6" />
                </button>
              </div>

              <div className="space-y-4">
                <div>
                  <h4 className="font-medium mb-2">作品描述</h4>
                  <p className="text-gray-600 dark:text-gray-400">{selectedProject.description}</p>
                </div>

                <div>
                  <h4 className="font-medium mb-2">技术栈</h4>
                  <div className="flex flex-wrap gap-2">
                    {selectedProject.technologies?.map((tech: string, index: number) => (
                      <span key={index} className="px-2 py-1 bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200 rounded text-sm">
                        {tech}
                      </span>
                    ))}
                  </div>
                </div>

                <div>
                  <h4 className="font-medium mb-2">链接</h4>
                  <div className="space-y-2">
                    {selectedProject.github_url && (
                      <a
                        href={selectedProject.github_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-blue-600 hover:text-blue-800"
                      >
                        GitHub 仓库
                      </a>
                    )}
                    {selectedProject.demo_url && (
                      <a
                        href={selectedProject.demo_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-blue-600 hover:text-blue-800"
                      >
                        在线演示
                      </a>
                    )}
                  </div>
                </div>

                <div>
                  <h4 className="font-medium mb-2">拒绝原因</h4>
                  <textarea
                    value={rejectionReason}
                    onChange={(e) => setRejectionReason(e.target.value)}
                    placeholder="请输入拒绝原因（仅拒绝时需要）"
                    className="w-full p-3 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                    rows={3}
                  />
                </div>

                <div className="flex items-center justify-end space-x-4">
                  <button
                    onClick={() => {
                      setSelectedProject(null)
                      setRejectionReason('')
                    }}
                    className="px-4 py-2 text-gray-600 border border-gray-300 rounded-lg hover:bg-gray-50"
                  >
                    取消
                  </button>
                  <button
                    onClick={() => handleReject(selectedProject.id)}
                    disabled={isProcessing}
                    className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 disabled:opacity-50"
                  >
                    {isProcessing ? '处理中...' : '拒绝'}
                  </button>
                  <button
                    onClick={() => handleApprove(selectedProject.id)}
                    disabled={isProcessing}
                    className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:opacity-50"
                  >
                    {isProcessing ? '处理中...' : '通过'}
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

// Settings Tab Component
function SettingsTab() {
  return (
    <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm p-6">
      <h2 className="text-xl font-semibold mb-6">系统设置</h2>
      <div className="text-center py-12 text-gray-500 dark:text-gray-400">
        <Settings className="w-16 h-16 mx-auto mb-4" />
        <p>系统设置功能开发中...</p>
      </div>
    </div>
  )
}

// Stat Card Component
function StatCard({ title, value, icon: Icon, color }: { title: string; value: number; icon: any; color: string }) {
  const colorClasses = {
    blue: 'bg-blue-100 dark:bg-blue-900 text-blue-600 dark:text-blue-400',
    green: 'bg-green-100 dark:bg-green-900 text-green-600 dark:text-green-400',
    purple: 'bg-purple-100 dark:bg-purple-900 text-purple-600 dark:text-purple-400',
    orange: 'bg-orange-100 dark:bg-orange-900 text-orange-600 dark:text-orange-400'
  }

  return (
    <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm p-6">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm text-gray-600 dark:text-gray-400 mb-1">{title}</p>
          <p className="text-2xl font-bold text-gray-900 dark:text-white">{value}</p>
        </div>
        <div className={`p-3 rounded-lg ${colorClasses[color]}`}>
          <Icon className="w-6 h-6" />
        </div>
      </div>
    </div>
  )
}