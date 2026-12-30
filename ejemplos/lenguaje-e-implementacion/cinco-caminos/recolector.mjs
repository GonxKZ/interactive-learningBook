// Cuatro objetos, y solo dos los usa alguien. Una `WeakRef` deja mirar si uno sigue en la memoria sin contar como que se usa.
const enUso = [];
const todos = ['uno', 'dos', 'tres', 'cuatro'].map((nombre) => {
  const objeto = { nombre };
  if (nombre === 'uno' || nombre === 'tres') enUso.push(objeto);
  return [nombre, new WeakRef(objeto)];
});
const siguen = () => todos.filter(([, cual]) => cual.deref() !== undefined).map(([nombre]) => nombre);
const unRato = () => new Promise((sigue) => setTimeout(sigue));

console.log('antes de que pase:', siguen().join(', '));
await unRato();
globalThis.gc();
await unRato();
console.log('después:          ', siguen().join(', '));
console.log('en uso:           ', enUso.map(({ nombre }) => nombre).join(', '));
