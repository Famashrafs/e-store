import { MongoMemoryServer } from 'mongodb-memory-server';
const m = await MongoMemoryServer.create({
  instance: { port: 27017, dbName: 'e-store', dbPath: '/tmp/mongo-data' },
});
console.log('MONGO_URI=' + m.getUri());
setInterval(() => {}, 1 << 30);
