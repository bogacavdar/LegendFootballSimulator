// Ölçüm araçlarının ortak parçası: AYAR='{"FARK":{"guc":0.05},"ROL":{"uz":{"arka":0.04}}}' motorun ayar tablolarını yalnızca o deneme için değiştirir
const isle = (a, b) => { for (const k in b) if (b[k] && typeof b[k] === 'object' && !Array.isArray(b[k]) && a[k]) isle(a[k], b[k]); else a[k] = b[k]; };
module.exports = M => { if (process.env.AYAR) isle(M, JSON.parse(process.env.AYAR.replace(/([:,[-])\./g, '$10.'))); return M; };
