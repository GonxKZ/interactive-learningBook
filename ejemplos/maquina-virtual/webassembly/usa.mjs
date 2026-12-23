import { readFileSync } from 'node:fs';

const bytes = readFileSync('restos.wasm');
const { instance } = await WebAssembly.instantiate(bytes);
console.log(`${bytes.length} bytes`);
console.log(instance.exports.restos(1000n));
