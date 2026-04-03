const cloud = require('wx-server-sdk')

cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV })

const db = cloud.database()
const _ = db.command
const billsCollection = db.collection('bills')

exports.main = async (event, context) => {
  const { OPENID } = cloud.getWXContext()
  const { action } = event

  switch (action) {
    case 'create':
      return await createBill(event, OPENID)
    case 'list':
      return await listBills(event, OPENID)
    case 'get':
      return await getBill(event, OPENID)
    case 'update':
      return await updateBill(event, OPENID)
    case 'delete':
      return await deleteBill(event, OPENID)
    case 'count':
      return await countBills(OPENID)
    case 'clearMonth':
      return await clearMonth(event, OPENID)
    default:
      return { code: 400, message: '未知操作' }
  }
}

async function createBill(event, openid) {
  const { type, amount, category, remark, date } = event

  if (!type || !amount || !category || !date) {
    return { code: 400, message: '参数不完整' }
  }

  const res = await billsCollection.add({
    data: {
      openid,
      type,
      amount,
      category,
      remark: remark || '',
      date,
      createTime: db.serverDate(),
    },
  })

  return { code: 0, id: res._id }
}

async function listBills(event, openid) {
  const { startDate, endDate } = event

  let query = billsCollection
    .where({
      openid,
      date: _.gte(startDate).and(_.lt(endDate)),
    })
    .orderBy('date', 'desc')
    .limit(500)

  const res = await query.get()
  return { code: 0, data: res.data }
}

async function getBill(event, openid) {
  const { id } = event
  const res = await billsCollection.doc(id).get()
  if (res.data.openid !== openid) {
    return { code: 403, message: '无权限' }
  }
  return { code: 0, data: res.data }
}

async function updateBill(event, openid) {
  const { id, type, amount, category, remark, date } = event

  const existing = await billsCollection.doc(id).get()
  if (existing.data.openid !== openid) {
    return { code: 403, message: '无权限' }
  }

  await billsCollection.doc(id).update({
    data: {
      type,
      amount,
      category,
      remark: remark || '',
      date,
      updateTime: db.serverDate(),
    },
  })

  return { code: 0 }
}

async function deleteBill(event, openid) {
  const { id } = event

  const existing = await billsCollection.doc(id).get()
  if (existing.data.openid !== openid) {
    return { code: 403, message: '无权限' }
  }

  await billsCollection.doc(id).remove()
  return { code: 0 }
}

async function countBills(openid) {
  const res = await billsCollection
    .where({ openid })
    .count()
  return { code: 0, count: res.total }
}

async function clearMonth(event, openid) {
  const { year, month } = event
  const startDate = new Date(year, month - 1, 1).getTime()
  const endDate = new Date(year, month, 1).getTime()

  // 云函数中批量删除需要先查询 id 再逐条删除
  const res = await billsCollection
    .where({
      openid,
      date: _.gte(startDate).and(_.lt(endDate)),
    })
    .get()

  const deletePromises = res.data.map(item =>
    billsCollection.doc(item._id).remove()
  )
  await Promise.all(deletePromises)

  return { code: 0, deleted: res.data.length }
}
