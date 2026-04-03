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
    editId: null,
    type: 'expense',
    amount: '',
    category: 'food',
    remark: '',
    date: new Date().toISOString().split('T')[0],
    maxDate: new Date().toISOString().split('T')[0],
    categories: CATEGORIES.expense,
    submitting: false,
  },

  onLoad(options) {
    if (options.id) {
      this.setData({ editId: options.id })
      this.loadBill(options.id)
      wx.setNavigationBarTitle({ title: '编辑账单' })
    } else {
      wx.setNavigationBarTitle({ title: '添加账单' })
    }
  },

  async loadBill(id) {
    try {
      const res = await wx.cloud.callFunction({
        name: 'bills',
        data: { action: 'get', id },
      })
      const bill = res.result.data
      if (bill) {
        this.setData({
          type: bill.type,
          amount: String(bill.amount),
          category: bill.category,
          remark: bill.remark || '',
          date: new Date(bill.date).toISOString().split('T')[0],
          categories: CATEGORIES[bill.type],
        })
      }
    } catch (e) {
      wx.showToast({ title: '加载失败', icon: 'none' })
    }
  },

  onTypeChange(e) {
    const type = e.currentTarget.dataset.type
    const categories = CATEGORIES[type]
    this.setData({
      type,
      categories,
      category: categories[0].id,
    })
  },

  onCategoryChange(e) {
    this.setData({ category: e.currentTarget.dataset.id })
  },

  onAmountInput(e) {
    // 只允许数字和最多两位小数
    let value = e.detail.value.replace(/[^\d.]/g, '')
    const parts = value.split('.')
    if (parts.length > 2) value = parts[0] + '.' + parts.slice(1).join('')
    if (parts[1] && parts[1].length > 2) value = parts[0] + '.' + parts[1].slice(0, 2)
    this.setData({ amount: value })
  },

  onRemarkInput(e) {
    this.setData({ remark: e.detail.value })
  },

  onDateChange(e) {
    this.setData({ date: e.detail.value })
  },

  async onSubmit() {
    const { type, amount, category, remark, date, editId, submitting } = this.data

    if (submitting) return

    if (!amount || parseFloat(amount) <= 0) {
      wx.showToast({ title: '请输入金额', icon: 'none' })
      return
    }

    this.setData({ submitting: true })
    wx.showLoading({ title: '保存中...' })

    try {
      const payload = {
        action: editId ? 'update' : 'create',
        id: editId,
        type,
        amount: parseFloat(amount),
        category,
        remark: remark.trim(),
        date: new Date(date).getTime(),
      }

      await wx.cloud.callFunction({ name: 'bills', data: payload })

      wx.showToast({ title: editId ? '修改成功' : '添加成功' })
      setTimeout(() => wx.navigateBack(), 1000)
    } catch (e) {
      wx.showToast({ title: '保存失败，请重试', icon: 'none' })
    } finally {
      wx.hideLoading()
      this.setData({ submitting: false })
    }
  },
})
