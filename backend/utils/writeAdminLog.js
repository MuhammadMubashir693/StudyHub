const AdminLog = require('../models/AdminLog');

const writeAdminLog = (actor, action, targetType, targetId, details = {}) =>
  AdminLog.create({ actor, action, targetType, targetId, details });

module.exports = writeAdminLog;
