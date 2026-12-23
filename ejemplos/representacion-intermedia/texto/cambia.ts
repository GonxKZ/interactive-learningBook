import { readFileSync } from 'node:fs';

// region: cambia
const ultimo = new Map<string, string>();
for (const linea of readFileSync('precio.l', 'utf8').split('\n')) {
  const asigna = /^(.*?)(\w+) = (\d+);$/.exec(linea);
  if (asigna !== null) {
    const [, , nombre = '', numero = ''] = asigna;
    ultimo.set(nombre, numero);
    console.log(linea);
  } else console.log(linea.replace(/\w+/g, (p) => ultimo.get(p) ?? p));
}
// endregion
