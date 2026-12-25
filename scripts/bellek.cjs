// Web sunucusuna --require ile yüklenir (scripts/start.mjs). Node 22, kesintisiz yükte çalışmış setImmediate kayıtlarını birbirine bağlı
// (_idlePrev / _idleNext) bırakıyor; her kayıt kendi isteğinin verisini (AsyncLocalStorage) tuttuğu için bellek boşalmıyor ve bot taraması
// gibi yoğunlukta süreç "heap out of memory" ile düşüyordu (2026-12-25: 3-5 bin sayfada). Burada çalışmış kaydın bağları, bir sonraki kayıt
// çalışırken koparılır; sıra ve davranış değişmez.
const timers = require('node:timers');
const { promisify } = require('node:util');

const original = timers.setImmediate;
let last = null;
function setImmediate(callback, ...args) {
  if (typeof callback !== 'function') return original(callback, ...args);
  const immediate = original(function run(...values) {
    if (last) last._idleNext = last._idlePrev = null;
    last = immediate;
    return callback.apply(this, values);
  }, ...args);
  return immediate;
}
Object.defineProperty(setImmediate, promisify.custom, { enumerable: true, get: () => original[promisify.custom] });
timers.setImmediate = setImmediate;
globalThis.setImmediate = setImmediate;
