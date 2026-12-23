import { inspect } from 'node:util';

// region: estados
let resuelve;
const promesa = new Promise((r) => (resuelve = r));
console.log(inspect(promesa));

resuelve(7);
console.log(inspect(promesa));

const doble = promesa.then((n) => n * 2);
console.log(inspect(doble));
console.log(await doble, await promesa.then((n) => n + 1));

const rota = promesa.then(() => {
  throw new Error('no se puede');
});
await rota.catch((error) => console.log('atrapado:', error.message));
const [final] = await Promise.allSettled([rota]);
console.log(final.status);
// endregion
