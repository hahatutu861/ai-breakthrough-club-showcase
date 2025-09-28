'use client'

import { useEffect, useState } from 'react'
import { motion } from 'framer-motion'
import { getBootcamps } from '@/lib/api'
import { Bootcamp, Project } from '@/types/database'
import { ProjectUploadForm } from '@/components/ProjectUploadForm'
import { Navigation } from '@/components/Navigation'

export default function UploadPage() {
  const [bootcamps, setBootcamps] = useState<Bootcamp[]>([])
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    const fetchBootcamps = async () => {
      try {
        const data = await getBootcamps()
        setBootcamps(data)
      } catch (error) {
        console.error('Failed to fetch bootcamps:', error)
      } finally {
        setIsLoading(false)
      }
    }

    fetchBootcamps()
  }, [])

  const handleProjectCreated = (project: Project) => {
    // 可以在这里添加成功提示或跳转逻辑
    alert('项目创建成功！')
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-green-50 dark:from-gray-900 dark:via-gray-800 dark:to-gray-900">
      <Navigation />

      <main className="container mx-auto px-4 py-8">
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="max-w-4xl mx-auto"
        >
          <div className="text-center mb-8">
            <h1 className="text-4xl font-bold mb-4 bg-gradient-to-r from-blue-600 to-blue-400 bg-clip-text text-transparent">
              上传你的项目
            </h1>
            <p className="text-gray-600 dark:text-gray-300 text-lg">
              分享你的AI编程训练营项目，展示你的技术实力
            </p>
          </div>

          {isLoading ? (
            <div className="flex justify-center items-center h-64">
              <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
            </div>
          ) : (
            <ProjectUploadForm
              bootcamps={bootcamps}
              onSuccess={handleProjectCreated}
            />
          )}
        </motion.div>
      </main>
    </div>
  )
}