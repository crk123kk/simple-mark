const db = wx.cloud.database()
const _ = db.command

// 账单分类配置
const CATEGORIES = {
  expense: [
    { id: 'food', name: '餐饮', icon: '🍜' },
    { id: 'transport', name: '交通', icon: '🚌' },
    { id: 'shopping', name: '购物', icon: '🛍️' },
    { id: 'entertainment', name: '娱乐', icon: '🎮' },
    { id: 'medical', name: '医疗', icon: '💊' },
    { id: 'education', name: '教育', icon: '📚' },
    { id: 'housing', name: '住房', icon: '🏠' },
    { id: 'other_expense', name: '其他', icon: '💸' },
  ],
  income: [
    { id: 'salary', name: '工资', icon: '💰' },
    { id: 'bonus', name: '奖金', icon: '🎁' },
    { id: 'investment', name: '理财', icon: '📈' },
    { id: 'other_income', name: '其他', icon: '💵' },
  ],
}

Page({
  data: {
    year: new Date().getFullYear(),
    month: new Date().getMonth() + 1,
    bills: [],
    groupedBills: [],
    totalIncome: 0,
    totalExpense: 0,
    loading: true,
    filterType: 'all', // all / income / expense
  },

  onLoad() {
    this.loadBills()
  },

  onShow() {
    this.loadBills()
  },

  async loadBills() {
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
      this.processBills(bills)
    } catch (e) {
      wx.showToast({ title: '加载失败', icon: 'none' })
    } finally {
      this.setData({ loading: false })
    }
  },

  processBills(bills) {
    const { filterType } = this.data
    let filtered = bills

    if (filterType === 'income') {
      filtered = bills.filter(b => b.type === 'income')
    } else if (filterType === 'expense') {
      filtered = bills.filter(b => b.type === 'expense')
    }

    let totalIncome = 0
    let totalExpense = 0
    bills.forEach(b => {
      if (b.type === 'income') totalIncome += b.amount
      else totalExpense += b.amount
    })

    // 按日期分组
    const groups = {}
    filtered.forEach(bill => {
      const date = new Date(bill.date)
      const key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
      if (!groups[key]) groups[key] = { date: key, items: [], dayTotal: 0 }
      groups[key].items.push({
        ...bill,
        categoryInfo: this.getCategoryInfo(bill.type, bill.category),
      })
      if (bill.type === 'expense') groups[key].dayTotal -= bill.amount
      else groups[key].dayTotal += bill.amount
    })

    const groupedBills = Object.values(groups).sort((a, b) => b.date.localeCompare(a.date))

    this.setData({
      bills,
      groupedBills,
      totalIncome: totalIncome.toFixed(2),
      totalExpense: totalExpense.toFixed(2),
    })
  },

  getCategoryInfo(type, categoryId) {
    const list = CATEGORIES[type] || []
    return list.find(c => c.id === categoryId) || { name: '其他', icon: '💰' }
  },

  onFilterChange(e) {
    const filterType = e.currentTarget.dataset.type
    this.setData({ filterType })
    this.processBills(this.data.bills)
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
    this.loadBills()
  },

  goAddBill() {
    wx.navigateTo({ url: '/pages/add/add' })
  },

  onEditBill(e) {
    const { id } = e.currentTarget.dataset
    wx.navigateTo({ url: `/pages/add/add?id=${id}` })
  },

  onDeleteBill(e) {
    const { id } = e.currentTarget.dataset
    wx.showModal({
      title: '删除确认',
      content: '确定要删除这条记录吗？',
      success: async (res) => {
        if (res.confirm) {
          try {
            await wx.cloud.callFunction({
              name: 'bills',
              data: { action: 'delete', id },
            })
            wx.showToast({ title: '已删除' })
            this.loadBills()
          } catch (e) {
            wx.showToast({ title: '删除失败', icon: 'none' })
          }
        }
      },
    })
  },
})
