const { UsageLog } = require('../models');
// 使用事件紀錄（登入、提問、影片開啟、短影音查看…），供管理員「使用統計」；失敗不影響主流程
const logEvent = (type, user, course) => UsageLog.create({ type, user, course }).catch(() => {});
module.exports = { logEvent };
