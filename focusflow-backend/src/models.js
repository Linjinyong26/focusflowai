// 有設定 MONGODB_URI（且不是範例佔位字串）就用 MongoDB；否則用本機檔案資料庫
const uri = process.env.MONGODB_URI || '';
const useMongo = !!uri && !/USER:PASS@CLUSTER/.test(uri);
module.exports = { ...(useMongo ? require('./models.mongo') : require('./models.local')), useMongo };
