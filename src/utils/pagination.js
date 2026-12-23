function toSkipLimit({ page = 1, limit = 20 } = {}) {
  return { skip: (page - 1) * limit, limit };
}

function meta({ page = 1, limit = 20 } = {}, total) {
  return { page, limit, total, pages: Math.max(1, Math.ceil(total / limit)) };
}

module.exports = { toSkipLimit, meta };
