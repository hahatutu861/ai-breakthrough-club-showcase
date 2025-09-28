'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase-client'

export default function AuthCallback() {
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const router = useRouter()
  const supabase = createClient()

  useEffect(() => {
    const handleCallback = async () => {
      try {
        // 获取URL中的code和state
        const { data, error } = await supabase.auth.exchangeCodeForSession(
          window.location.search.split('code=')[1]?.split('&')[0] || ''
        )

        if (error) {
          throw error
        }

        if (data.session) {
          // 成功登录，重定向到首页
          router.push('/')
          router.refresh()
        }
      } catch (err) {
        console.error('Auth callback error:', err)
        setError('登录失败，请重试')
        setTimeout(() => {
          router.push('/')
        }, 3000)
      } finally {
        setLoading(false)
      }
    }

    handleCallback()
  }, [router, supabase])

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 dark:bg-gray-900 flex items-center justify-center">
        <div className="text-center">
          <div className="w-16 h-16 animate-spin rounded-full border-4 border-blue-600 border-t-transparent mx-auto mb-4"></div>
          <p className="text-gray-600 dark:text-gray-400">正在处理登录...</p>
        </div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="min-h-screen bg-gray-50 dark:bg-gray-900 flex items-center justify-center">
        <div className="text-center">
          <div className="text-red-600 mb-4">{error}</div>
          <p className="text-gray-600 dark:text-gray-400">即将跳转到首页...</p>
        </div>
      </div>
    )
  }

  return null
}