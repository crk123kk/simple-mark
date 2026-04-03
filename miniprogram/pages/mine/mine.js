Page({
  data: {
    userInfo: null,
    hasLogin: false,
    totalBills: 0,
    totalDays: 0,
    thisMonthExpense: 0,
  },

  onLoad() {
    const app = getApp()
    if (app.globalData.userInfo) {
      this.setData({
        userInfo: app.globalData.userInfo,
        hasLogin: true,
      })
      this.loadUserStats()
    }
  },

  onShow() {
    if (this.data.hasLogin) {
      this.loadUserStats()
    }
  },

  async onGetUserInfo(e) {
    if (!e.detail.userInfo) return

    const userInfo = e.detail.userInfo
    const app = getApp()
    app.globalData.userInfo = userInfo

    try {
      const res = await wx.cloud.callFunction({ name: 'login' })
      app.globalData.openid = res.result.openid
    } catch (err) {
      console.error('登录失败', err)
    }

    this.setData({ userInfo, hasLogin: true })
    this.loadUserStats()
  },

  async loadUserStats() {
    try {
      // 当月支出
      const now = new Date()
      const startDate = new Date(now.getFullYear(), now.getMonth(), 1)
      const endDate = new Date(now.getFullYear(), now.getMonth() + 1, 1)

      const res = await wx.cloud.callFunction({
        name: 'bills',
        data: {
          action: 'list',
          startDate: startDate.getTime(),
          endDate: endDate.getTime(),
        },
      })

      const bills = res.result.data || []
      let thisMonthExpense = 0
      bills.forEach(b => {
        if (b.type === 'expense') thisMonthExpense += b.amount
      })

      // 总账单数（全部）
      const allRes = await wx.cloud.callFunction({
        name: 'bills',
        data: { action: 'count' },
      })

      this.setData({
        thisMonthExpense: thisMonthExpense.toFixed(2),
        totalBills: allRes.result.count || 0,
      })
    } catch (e) {
      console.error('加载统计失败', e)
    }
  },

  onClearData() {
    wx.showModal({
      title: '清除数据',
      content: '确定要清除本月所有账单吗？此操作不可撤销。',
      confirmColor: '#f44336',
      success: async (res) => {
        if (res.confirm) {
          wx.showLoading({ title: '清除中...' })
          try {
            const now = new Date()
            await wx.cloud.callFunction({
              name: 'bills',
              data: {
                action: 'clearMonth',
                year: now.getFullYear(),
                month: now.getMonth() + 1,
              },
            })
            wx.showToast({ title: '已清除' })
            this.loadUserStats()
          } catch (e) {
            wx.showToast({ title: '操作失败', icon: 'none' })
          } finally {
            wx.hideLoading()
          }
        }
      },
    })
  },

  onFeedback() {
    wx.showModal({
      title: '意见反馈',
      content: '如有问题或建议，请发送邮件至开发者邮箱',
      showCancel: false,
    })
  },

  onAbout() {
    wx.showModal({
      title: '关于小账本',
      content: '版本 1.0.0\n一款简洁好用的个人记账工具',
      showCancel: false,
    })
  },
})
