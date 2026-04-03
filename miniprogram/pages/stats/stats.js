const CATEGORY_NAMES = {
  food: '餐饮', transport: '交通', shopping: '购物',
  entertainment: '娱乐', medical: '医疗', education: '教育',
  housing: '住房', other_expense: '其他支出',
  salary: '工资', bonus: '奖金', investment: '理财', other_income: '其他收入',
}

const CATEGORY_ICONS = {
  food: '🍜', transport: '🚌', shopping: '🛍️',
  entertainment: '🎮', medical: '💊', education: '📚',
  housing: '🏠', other_expense: '💸',
  salary: '💰', bonus: '🎁', investment: '📈', other_income: '💵',
}

Page({
  data: {
    year: new Date().getFullYear(),
    month: new Date().getMonth() + 1,
    viewType: 'expense', // expense / income
    totalIncome: 0,
    totalExpense: 0,
    balance: 0,
    categoryStats: [],
    monthlyTrend: [],
    loading: true,
  },

  onLoad() {
    this.loadStats()
  },

  onShow() {
    this.loadStats()
  },

  async loadStats() {
    this.setData({ loading: true })
    const { year, month } = this.data

    const startDate = new Date(year, month - 1, 1)
    const endDate = new Date(year, month, 1)

    try {
      const res = await wx.cloud.callFunction({
        name: 'bills',
        data: {
          action: 'list',
          startDate: startDate.getTime(),
          endDate: endDate.getTime(),
        },
      })

      const bills = res.result.data || []
      this.processStats(bills)
    } catch (e) {
      wx.showToast({ title: '加载失败', icon: 'none' })
    } finally {
      this.setData({ loading: false })
    }
  },

  processStats(bills) {
    const { viewType } = this.data

    let totalIncome = 0
    let totalExpense = 0

    bills.forEach(b => {
      if (b.type === 'income') totalIncome += b.amount
      else totalExpense += b.amount
    })

    // 分类统计
    const catMap = {}
    const filtered = bills.filter(b => b.type === viewType)
    const total = viewType === 'expense' ? totalExpense : totalIncome

    filtered.forEach(b => {
      if (!catMap[b.category]) catMap[b.category] = 0
      catMap[b.category] += b.amount
    })

    const categoryStats = Object.entries(catMap)
      .map(([id, amount]) => ({
        id,
        name: CATEGORY_NAMES[id] || id,
        icon: CATEGORY_ICONS[id] || '💰',
        amount: amount.toFixed(2),
        percent: total > 0 ? Math.round((amount / total) * 100) : 0,
      }))
      .sort((a, b) => b.amount - a.amount)

    // 每日趋势（当月每天支出/收入）
    const dayMap = {}
    const daysInMonth = new Date(this.data.year, this.data.month, 0).getDate()
    for (let i = 1; i <= daysInMonth; i++) {
      dayMap[i] = 0
    }

    filtered.forEach(b => {
      const day = new Date(b.date).getDate()
      dayMap[day] += b.amount
    })

    const maxVal = Math.max(...Object.values(dayMap), 1)
    const monthlyTrend = Object.entries(dayMap).map(([day, amount]) => ({
      day: parseInt(day),
      amount: amount.toFixed(2),
      height: Math.max(Math.round((amount / maxVal) * 100), amount > 0 ? 4 : 0),
    }))

    this.setData({
      totalIncome: totalIncome.toFixed(2),
      totalExpense: totalExpense.toFixed(2),
      balance: (totalIncome - totalExpense).toFixed(2),
      categoryStats,
      monthlyTrend,
    })
  },

  onViewTypeChange(e) {
    const viewType = e.currentTarget.dataset.type
    this.setData({ viewType })
    this.loadStats()
  },

  onMonthChange(e) {
    let { year, month } = this.data
    const dir = e.currentTarget.dataset.dir

    if (dir === 'prev') {
      month -= 1
      if (month < 1) { month = 12; year -= 1 }
    } else {
      month += 1
      if (month > 12) { month = 1; year += 1 }
    }

    this.setData({ year, month })
    this.loadStats()
  },
})
