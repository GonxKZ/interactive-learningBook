/** Todo lo que se puede señalar en la caja: las casillas, las partículas y sus dos números, la hoja y la frase. */
import type { PiezaViva, RelacionViva } from '#dominio/laboratorios/nucleo/motor.ts';
import type { Caja, Particula } from './caja.ts';
import { contrario, dibujar, estaDentro, juntas } from './caja.ts';
import { CONJETURAS } from './conjeturas.ts';
import type { Estado } from './estado.ts';
import { examenDe, hojaDe } from './estado.ts';
import {
  casillasDe,
  conMillares,
  conSigno,
  enumerar,
  escribirCuenta,
  escribirNumero,
  haciaDonde,
  seSaldria,
} from './palabras.ts';

export const idDeParticula = (nombre: string): string => `particula-${nombre.toLowerCase()}`;
const estaFuera = (caja: Caja, { x }: Particula): boolean => !estaDentro(x, caja.ancho);

/** Las partículas que se han salido no cuelgan de ninguna casilla, así que van sueltas. */
export function piezas({ ahora, conjetura }: Estado): readonly string[] {
  const fuera = ahora.particulas
    .filter((una) => estaFuera(ahora, una))
    .map(({ nombre }) => idDeParticula(nombre));
  return ['caja', 'regla', ...(conjetura === null ? ['nota', 'hoja'] : ['frase']), ...fuera];
}

const suelta = (
  pieza: Omit<PiezaViva, 'padre' | 'partes' | 'relaciones'> & Partial<PiezaViva>,
): PiezaViva => ({
  padre: null,
  partes: [],
  relaciones: [],
  ...pieza,
});

function examinarCaja({ ahora, rebote }: Estado): PiezaViva {
  return suelta({
    id: 'caja',
    nombre: 'La caja',
    valor: dibujar(ahora),
    explicacion: `Una fila de ${ahora.ancho} casillas, ${casillasDe(ahora)}, con una pared a cada lado. En el dibujo hay una letra \`o\` donde hay alguna partícula y un punto donde no hay ninguna.${rebote ? '' : ' Las que se han salido no se dibujan.'}`,
    categoria: 'ilustracion',
    partes: Array.from({ length: ahora.ancho }, (_, casilla) => `casilla-${casilla}`),
  });
}

function examinarCasilla({ ahora }: Estado, casilla: number): PiezaViva {
  const aqui = ahora.particulas.filter(({ x }) => x === casilla).map(({ nombre }) => nombre);
  const paredes = [
    casilla === 0 ? 'A su izquierda está la pared. ' : '',
    casilla === ahora.ancho - 1 ? 'A su derecha está la pared. ' : '',
  ].join('');
  const gente =
    aqui.length === 0
      ? 'Ahora no hay nadie.'
      : aqui.length === 1
        ? `Ahora está ${enumerar(aqui)}.`
        : `Ahora están ${enumerar(aqui)} a la vez. No se estorban, así que caben.`;
  return suelta({
    id: `casilla-${casilla}`,
    padre: 'caja',
    nombre: `Casilla ${casilla}`,
    valor: aqui.length === 0 ? 'vacía' : enumerar(aqui),
    explicacion: `Es una casilla ${casilla % 2 === 0 ? 'par' : 'impar'}. ${paredes}${gente}`,
    partes: aqui.map(idDeParticula),
  });
}

function examinarParticula({ ahora, inicial }: Estado, particula: Particula): PiezaViva {
  const { nombre, x, v } = particula;
  const id = idDeParticula(nombre);
  const fuera = estaFuera(ahora, particula);
  const salida = inicial.particulas.find((una) => una.nombre === nombre) ?? particula;
  const compania = ahora.particulas.filter((otra) => otra.x === x && otra.nombre !== nombre);
  const ahoraMismo = fuera
    ? ' Se ha salido de la caja, y sin pared que la devuelva seguirá alejándose.'
    : compania.length > 0
      ? ` Ahora comparte casilla con ${enumerar(compania.map((otra) => otra.nombre))}.`
      : '';
  return suelta({
    id,
    padre: fuera ? null : `casilla-${x}`,
    nombre: `Partícula ${nombre}`,
    valor: `casilla ${escribirNumero(x)}, ${conSigno(v)}`,
    explicacion: `En t = 0 salió de la casilla ${salida.x} hacia ${haciaDonde(salida.v)}. Avanza una casilla en cada paso.${ahoraMismo}`,
    partes: [`${id}/x`, `${id}/v`],
    relaciones: [{ tipo: 'necesita', hacia: 'regla', explicacion: 'La regla dice adónde va en cada paso.' }],
  });
}

function examinarPosicion(estado: Estado, { nombre, x, v }: Particula): PiezaViva {
  const { ahora, rebote, t } = estado;
  const id = idDeParticula(nombre);
  const antes = hojaDe(estado)[t - 1]?.particulas.find((una) => una.nombre === nombre);
  const llegada =
    antes === undefined
      ? 'Es la casilla de la que sale.'
      : antes.v === v
        ? `Estaba en la ${escribirNumero(antes.x)} con velocidad ${conSigno(v)}, y ${escribirCuenta(antes.x, v)}.`
        : `Estaba en la ${antes.x}, pegada a la pared, y ${escribirCuenta(antes.x, antes.v)} caía fuera. Se movió una hacia el otro lado.`;
  const siguiente =
    rebote && seSaldria(x, v, ahora)
      ? `En el paso siguiente ${escribirCuenta(x, v)} cae fuera, así que irá a la ${x + contrario(v)}.`
      : `En el paso siguiente le tocará ${escribirCuenta(x, v)}.`;
  return suelta({
    id: `${id}/x`,
    padre: id,
    nombre: `Posición de ${nombre}`,
    valor: escribirNumero(x),
    explicacion: `${llegada} ${siguiente}`,
  });
}

function examinarVelocidad(estado: Estado, { nombre, x, v }: Particula): PiezaViva {
  const { ahora, rebote, t } = estado;
  const id = idDeParticula(nombre);
  const antes = hojaDe(estado)[t - 1]?.particulas.find((una) => una.nombre === nombre);
  const porque =
    antes !== undefined && antes.v !== v
      ? `Va hacia ${haciaDonde(v)}. Acaba de cambiar, porque ${escribirCuenta(antes.x, antes.v)} caía fuera de la caja.`
      : rebote && seSaldria(x, v, ahora)
        ? `Va hacia ${haciaDonde(v)}. En el paso siguiente ${escribirCuenta(x, v)} cae fuera, así que cambiará a ${conSigno(contrario(v))}.`
        : rebote
          ? `Va hacia ${haciaDonde(v)} y seguirá así hasta que el paso siguiente caiga fuera.`
          : `Va hacia ${haciaDonde(v)} y sin rebote no cambiará nunca.`;
  return suelta({
    id: `${id}/v`,
    padre: id,
    nombre: `Velocidad de ${nombre}`,
    valor: conSigno(v),
    explicacion: porque,
    relaciones: [
      {
        tipo: 'alimenta',
        hacia: `${id}/x`,
        explicacion: 'La casilla siguiente es la de ahora más la velocidad.',
      },
    ],
  });
}

function examinarRegla({ ahora, rebote }: Estado): PiezaViva {
  const manda = ahora.particulas.map(({ nombre }): RelacionViva => ({
    tipo: 'controla',
    hacia: `${idDeParticula(nombre)}/${rebote ? 'v' : 'x'}`,
    explicacion: rebote
      ? `Le cambia el signo cuando la casilla siguiente de ${nombre} cae fuera.`
      : `Le suma la velocidad de ${nombre}, haya casilla o no.`,
  }));
  return suelta({
    id: 'regla',
    nombre: 'La regla del paso',
    valor: rebote ? 'con rebote' : 'sin rebote',
    explicacion: rebote
      ? 'Cada partícula calcula `x + v`. Si esa casilla está dentro, va a ella. Si cae fuera, le cambia el signo a `v` y avanza una hacia el otro lado, en el mismo paso.'
      : 'Cada partícula va a la casilla `x + v`, y nadie comprueba si esa casilla existe.',
    relaciones: manda,
  });
}

function examinarNota({ ahora, t }: Estado): PiezaViva {
  const { particulas } = ahora;
  return suelta({
    id: 'nota',
    nombre: `La nota de t = ${t}`,
    valor: particulas.map(({ nombre, x, v }) => `${nombre} ${escribirNumero(x)} ${conSigno(v)}`).join(', '),
    explicacion: `La posición y la velocidad de cada una. Con estos ${2 * particulas.length} números y la regla, otra persona puede seguir desde aquí sin saber nada más.`,
    termino: 'estado',
    relaciones: particulas.map(({ nombre }): RelacionViva => ({
      tipo: 'describe',
      hacia: idDeParticula(nombre),
      explicacion: `Lleva apuntados los dos números de ${nombre}.`,
    })),
  });
}

function examinarHoja({ t }: Estado): PiezaViva {
  return suelta({
    id: 'hoja',
    nombre: 'La hoja',
    valor: t === 0 ? '1 fila' : `${t + 1} filas`,
    explicacion: 'El dibujo de la caja en cada instante, con una fila por paso. La última es la de ahora.',
    partes: Array.from({ length: t + 1 }, (_, fila) => `hoja/t-${fila}`),
    relaciones: [
      { tipo: 'describe', hacia: 'caja', explicacion: 'Cada fila es la caja vista en un instante.' },
    ],
  });
}

/** Por qué en una fila hay menos letras que partículas. */
function porQueFaltanLetras(caja: Caja): string {
  const { particulas } = caja;
  const letras = dibujar(caja).replaceAll('.', '').length;
  const fuera = particulas.filter((una) => estaFuera(caja, una)).map(({ nombre }) => nombre);
  const reunidas = juntas(caja).map(({ nombres }) => enumerar(nombres));
  const razones = [
    ...(fuera.length === 0 ? [] : [`${enumerar(fuera)} ${fuera.length === 1 ? 'se ha' : 'se han'} salido`]),
    ...(reunidas.length === 0 ? [] : [`comparten casilla ${reunidas.join(', y también ')}`]),
  ];
  if (razones.length === 0) return '';
  const hay = letras === 0 ? 'No hay letras' : letras === 1 ? 'Hay 1 letra' : `Hay ${letras} letras`;
  return ` ${hay} para ${particulas.length} partículas, porque ${razones.join(' y porque ')}.`;
}

function examinarFila(estado: Estado, t: number): PiezaViva | null {
  const caja = hojaDe(estado)[t];
  if (caja === undefined) return null;
  const { particulas } = caja;
  const lugares = enumerar(particulas.map(({ nombre, x }) => `${nombre} en la ${escribirNumero(x)}`));
  return suelta({
    id: `hoja/t-${t}`,
    padre: 'hoja',
    nombre: `Fila de t = ${t}`,
    valor: dibujar(caja),
    explicacion: `Están ${lugares}.${porQueFaltanLetras(caja)}`,
  });
}

const PARTES_DE_LA_FRASE = ['frase/empezar', 'frase/conservar', 'frase/bastar'] as const;

function examinarFrase(estado: Estado, id: string): PiezaViva | null {
  const { conjetura, probados } = estado;
  const examen = examenDe(estado);
  if (conjetura === null || examen === null) return null;
  if (id === 'frase') {
    return suelta({
      id,
      nombre: 'La frase',
      valor: CONJETURAS[conjetura].texto,
      explicacion: `Para que sirva tiene que pasar tres pruebas. La segunda se hace con los ${conMillares(examen.estados)} estados que puede tener la caja, uno a uno.`,
      termino: 'invariante',
      partes: [...PARTES_DE_LA_FRASE],
      relaciones: [
        {
          tipo: 'describe',
          hacia: 'caja',
          explicacion: 'Dice algo que se quiere cierto en todos los instantes.',
        },
      ],
    });
  }
  const pruebas = [
    {
      nombre: 'Vale al empezar',
      pregunta: 'Si no es cierta en t = 0, no puede serlo siempre.',
      pasa: examen.valeAlEmpezar,
    },
    {
      nombre: 'Cada paso la conserva',
      pregunta: 'De cualquier estado que la cumpla se tiene que pasar a otro que también la cumpla.',
      pasa: examen.contraejemplo === null,
    },
    {
      nombre: 'Con ella basta para A',
      pregunta: 'De la frase tiene que salir que A no comparte casilla con nadie.',
      pasa: examen.basta,
    },
  ];
  const lugar = PARTES_DE_LA_FRASE.findIndex((parte) => parte === id);
  const prueba = pruebas[lugar];
  if (prueba === undefined) return null;
  return suelta({
    id,
    padre: 'frase',
    nombre: prueba.nombre,
    valor: probados <= lugar ? 'sin probar' : prueba.pasa ? 'sí' : 'no',
    explicacion: prueba.pregunta,
  });
}

/** Cómo está una pieza, o `null` si ahora no existe. */
export function examinar(estado: Estado, id: string): PiezaViva | null {
  const { ahora, conjetura } = estado;
  if (id === 'caja') return examinarCaja(estado);
  if (id === 'regla') return examinarRegla(estado);
  if (id.startsWith('frase')) return examinarFrase(estado, id);
  if (conjetura === null && id === 'nota') return examinarNota(estado);
  if (conjetura === null && id === 'hoja') return examinarHoja(estado);

  const casilla = /^casilla-(\d)$/u.exec(id)?.[1];
  if (casilla !== undefined)
    return Number(casilla) < ahora.ancho ? examinarCasilla(estado, Number(casilla)) : null;
  const fila = /^hoja\/t-(\d+)$/u.exec(id)?.[1];
  if (fila !== undefined) return conjetura === null ? examinarFila(estado, Number(fila)) : null;

  const [entera, numero] = id.split('/');
  const particula = ahora.particulas.find(({ nombre }) => idDeParticula(nombre) === entera);
  if (particula === undefined) return null;
  if (numero === undefined) return examinarParticula(estado, particula);
  if (numero === 'x') return examinarPosicion(estado, particula);
  return numero === 'v' ? examinarVelocidad(estado, particula) : null;
}
