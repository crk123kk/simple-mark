App({
  onLaunch() {
    // 替换为你的云开发环境 ID（在微信云开发控制台获取）
    const ENV_ID = 'your-env-id'

    wx.cloud.init({
      env: ENV_ID,
      traceUser: true,
    })

    this.globalData = {}
  },

  globalData: {
    userInfo: null,
    openid: null,
  },
})
