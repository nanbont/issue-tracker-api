const mongoose = require('mongoose');

async function supportsTransactions() {
  const hello = await mongoose.connection.db.admin().command({ hello: 1 });
  return Boolean(hello.setName) || hello.msg === 'isdbgrid';
}

async function runInTransaction(work) {
  if (!(await supportsTransactions())) {
    return work();
  }
  return mongoose.connection.transaction(work);
}

module.exports = { supportsTransactions, runInTransaction };
