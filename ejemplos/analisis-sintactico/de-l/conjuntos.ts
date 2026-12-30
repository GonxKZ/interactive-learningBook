// node conjuntos.ts regla,regla… gramatica.ebnf …
// Por qué ficha puede empezar cada regla, cuál puede ir detrás, y en qué
// sitios no basta con mirar una para decidir.
import { readFileSync } from 'node:fs';
import { leerEbnf, type Gramatica, type Parte } from './ebnf.ts';

const [cuales = '', ...archivos] = process.argv.slice(2);
const gramatica: Gramatica = new Map(
  archivos.flatMap((a) => [...leerEbnf(readFileSync(a, 'utf8'))]),
);
const inicio = [...gramatica.keys()][0] ?? '';

type Conjunto = Set<string>;
const primeros = new Map<string, Conjunto>();
const siguientes = new Map<string, Conjunto>();
const vacias = new Set<string>(); // las que pueden no ocupar nada
let cambia = false;
const mete = (
  en: Map<string, Conjunto>,
  nombre: string,
  que: Conjunto,
) => {
  const suyo = en.get(nombre) ?? new Set();
  en.set(nombre, suyo);
  for (const ficha of que) {
    cambia ||= !suyo.has(ficha);
    suyo.add(ficha);
  }
};
const repite = (una: () => void) => {
  do {
    cambia = false;
    una();
  } while (cambia);
};

// region: primeros
/** FIRST: las fichas por las que puede empezar `p`. */
function first(p: Parte): Conjunto {
  switch (p.clase) {
    case 'ficha':
      return new Set([`"${p.texto}"`]);
    case 'nombre':
      if (!gramatica.has(p.nombre)) return new Set([p.nombre]);
      return primeros.get(p.nombre) ?? new Set();
    case 'seguidas':
      return puedeFaltar(p.a) ? first(p.a).union(first(p.b)) : first(p.a);
    case 'una-de':
      return p.partes.map(first).reduce((a, b) => a.union(b));
    case 'opcional':
    case 'repetida':
      return first(p.dentro);
  }
}
// endregion

function puedeFaltar(p: Parte): boolean {
  if (p.clase === 'nombre') return vacias.has(p.nombre);
  if (p.clase === 'seguidas') return puedeFaltar(p.a) && puedeFaltar(p.b);
  if (p.clase === 'una-de') return p.partes.some(puedeFaltar);
  return p.clase !== 'ficha';
}

repite(() => {
  for (const [nombre, parte] of gramatica) {
    mete(primeros, nombre, first(parte));
    if (puedeFaltar(parte) && !vacias.has(nombre)) {
      vacias.add(nombre);
      cambia = true;
    }
  }
});

// region: siguientes
const choques = new Set<string>();

/** Recorre `p` sabiendo qué fichas pueden ir `detras`. */
function recorre(p: Parte, detras: Conjunto, regla: string): void {
  switch (p.clase) {
    case 'ficha':
      return;
    case 'nombre': // de aquí sale FOLLOW
      return mete(siguientes, p.nombre, detras);
    case 'seguidas': {
      const b = first(p.b);
      recorre(p.a, puedeFaltar(p.b) ? b.union(detras) : b, regla);
      return recorre(p.b, detras, regla);
    }
    case 'una-de':
      p.partes.forEach((una, i) => {
        for (const otra of p.partes.slice(i + 1)) {
          choca(regla, 'dos formas empiezan', first(una), first(otra));
          if (puedeFaltar(una) && puedeFaltar(otra)) vacia(regla);
        }
        if (p.partes.some((otra) => otra !== una && puedeFaltar(otra)))
          choca(regla, 'puede seguir o acabar', first(una), detras);
        recorre(una, detras, regla);
      });
      return;
    case 'opcional':
    case 'repetida': {
      const dentro = first(p.dentro);
      if (puedeFaltar(p.dentro)) vacia(regla);
      choca(regla, 'puede seguir o acabar', dentro, detras);
      const vuelta = p.clase === 'repetida' ? dentro : new Set<string>();
      return recorre(p.dentro, detras.union(vuelta), regla);
    }
  }
}
// endregion

/** El texto vacío sale por dos caminos. */
const vacia = (regla: string) =>
  choques.add(`${regla.padEnd(17)}dos formas pueden quedar vacías`);

/** Las fichas que están en los dos lados. `y` y `o` son nombres. */
function choca(regla: string, que: string, a: Conjunto, b: Conjunto) {
  const nombres = (c: Conjunto) => c.has('"y"') || c.has('"o"');
  const comunes = a.intersection(b);
  if (a.has('NOMBRE') && nombres(b)) comunes.add('NOMBRE');
  if (b.has('NOMBRE') && nombres(a)) comunes.add('NOMBRE');
  for (const ficha of comunes)
    choques.add(`${regla.padEnd(17)}${que} con ${ficha}`);
}

repite(() => {
  mete(siguientes, inicio, new Set(['fin']));
  choques.clear();
  for (const [nombre, parte] of gramatica)
    recorre(parte, siguientes.get(nombre) ?? new Set(), nombre);
});

/** Un conjunto en renglones de 72 letras. */
function escribe(titulo: string, conjunto: Conjunto = new Set()): void {
  const renglones = [`  ${titulo.padEnd(8)}`];
  for (const ficha of conjunto) {
    const ultimo = renglones.at(-1) ?? '';
    if (ultimo.length + ficha.length > 70)
      renglones.push(' '.repeat(10) + ficha);
    else renglones[renglones.length - 1] = `${ultimo} ${ficha}`;
  }
  console.log(renglones.join('\n'));
}
for (const regla of cuales.split(',').filter((r) => r !== '')) {
  console.log(regla);
  escribe('empieza', primeros.get(regla));
  escribe('detrás', siguientes.get(regla));
}
console.log(`\nchoques: ${choques.size}`);
for (const choque of choques) console.log(`  ${choque}`);
