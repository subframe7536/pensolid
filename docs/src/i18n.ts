import { defineI18n } from 'pensolid/source'
import type { Translations } from 'pensolid/ui'

export const i18n = defineI18n({ languages: ['en', 'zh'], defaultLanguage: 'en' })

export const locales = [
  { locale: 'en', name: 'English' },
  { locale: 'zh', name: '中文' },
]

export const translations: Record<string, Partial<Translations>> = {
  zh: {
    search: '搜索',
    searchNoResult: '没有结果',
    toc: '本页目录',
    previousPage: '上一页',
    nextPage: '下一页',
    lastUpdate: '最后更新于',
    editOnGithub: '在 GitHub 上编辑',
    chooseLanguage: '选择语言',
    toggleTheme: '切换主题',
    openMenu: '打开菜单',
    closeMenu: '关闭菜单',
    notFound: '页面不存在',
    notFoundDescription: '你访问的页面不存在。',
    backToHome: '返回首页',
  },
}
