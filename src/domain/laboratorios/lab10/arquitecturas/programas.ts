/**
 * Los programas en marcha. Cada uno lee y escribe en su propia memoria, dirección a dirección, así que
 * lo que calcula y lo que toca salen de las mismas operaciones.
 *
 * Las cuentas son las de `clases.ts`, en binario32, y el orden de las lecturas y las escrituras es el
 * del código fuente de C++: el que se graba con lackey al compilar sin optimizar. Lo que se empujan las
 * partículas llega ya calculado; está en `empujones.ts`.
 */
import { bitsDeFloat, f32 } from '../../../particulas/binario32.ts';
import { CONSTANTES_P, crearEstadoInicial } from '../../../particulas/modelo.ts';
import { REGLAS_DE_CLASE } from '../../../particulas/clases.ts';
import type { Particula } from '../../../particulas/modelo.ts';
import { clasesDe } from './disposicion.ts';
import type { Disposicion, FichaDeParticula, Lectura, Mundo } from './disposicion.ts';

/** Las palabras de 32 bits de la memoria dinámica, desde `base`. Los números, por sus bits. */
export type Memoria = readonly number[];

export interface AccesoDePrograma extends Lectura {
  readonly tipo: 'lectura' | 'escritura';
}

export interface TrasMover {
  readonly memoria: Memoria;
  readonly accesos: readonly AccesoDePrograma[];
}

export interface ParticulaLeida extends Particula {
  readonly fx: number;
  readonly fy: number;
  readonly brillo: number;
}

const BYTES_DE_PALABRA = 4;
const VISTA = new DataView(new ArrayBuffer(BYTES_DE_PALABRA));

export const aFlotante = (bits: number): number => {
  VISTA.setUint32(0, bits);
  return VISTA.getFloat32(0);
};

/** Una memoria abierta para escribir en ella, y todo lo que se le va haciendo. */
interface Obra {
  readonly base: number;
  readonly palabras: number[];
  readonly accesos: AccesoDePrograma[];
}

const lugarDe = (base: number, direccion: number): number => (direccion - base) / BYTES_DE_PALABRA;

function leer(obra: Obra, direccion: number): number {
  obra.accesos.push({ tipo: 'lectura', direccion, bytes: BYTES_DE_PALABRA });
  return aFlotante(obra.palabras[lugarDe(obra.base, direccion)] ?? 0);
}

function escribir(obra: Obra, direccion: number, valor: number): void {
  obra.accesos.push({ tipo: 'escritura', direccion, bytes: BYTES_DE_PALABRA });
  obra.palabras[lugarDe(obra.base, direccion)] = bitsDeFloat(valor);
}

const { DT } = CONSTANTES_P;
const APAGADO = 127 / 128;

/** Lo que empujan a una partícula sus vecinas, en un eje. */
type Empujon = (cual: 'fx' | 'fy') => number;

function acelerar(obra: Obra, { vx, vy }: FichaDeParticula, empujon: Empujon, gravedad: () => number): void {
  const enX = leer(obra, vx);
  escribir(obra, vx, f32(enX + f32(empujon('fx') * DT)));
  const enY = leer(obra, vy);
  const fuerza = empujon('fy');
  escribir(obra, vy, f32(enY + f32(f32(fuerza - gravedad()) * DT)));
}

function amortiguar(obra: Obra, { fx, fy }: FichaDeParticula, ligereza: number): void {
  for (const f of [fx, fy]) {
    const antes = leer(obra, f);
    escribir(obra, f, f32(antes * leer(obra, ligereza)));
  }
}

function frenar(obra: Obra, { vx, vy }: FichaDeParticula, arrastre: () => number): void {
  for (const v of [vx, vy]) {
    const antes = leer(obra, v);
    escribir(obra, v, f32(antes * arrastre()));
  }
}

function desplazar(obra: Obra, { x, y, vx, vy }: FichaDeParticula): void {
  for (const [donde, v] of [
    [x, vx],
    [y, vy],
  ] as const) {
    const antes = leer(obra, donde);
    escribir(obra, donde, f32(antes + f32(leer(obra, v) * DT)));
  }
}

/** Refleja una coordenada en sus dos paredes. Dice si ha tocado alguna, y entonces pierde velocidad. */
function rebotar(obra: Obra, x: number, v: number, lado: number, restitucion: number): boolean {
  let toca = false;
  if (leer(obra, x) < 0) {
    escribir(obra, x, -leer(obra, x));
    escribir(obra, v, -leer(obra, v));
    toca = true;
  }
  if (leer(obra, x) > lado) {
    escribir(obra, x, f32(f32(lado + lado) - leer(obra, x)));
    escribir(obra, v, -leer(obra, v));
    toca = true;
  }
  if (toca) escribir(obra, v, f32(leer(obra, v) * restitucion));
  return toca;
}

function rebotarYApagarse(obra: Obra, ficha: FichaDeParticula, lado: number, restitucion: number): void {
  const enX = rebotar(obra, ficha.x, ficha.vx, lado, restitucion);
  const enY = rebotar(obra, ficha.y, ficha.vy, lado, restitucion);
  escribir(obra, ficha.brillo, enX || enY ? 1 : f32(leer(obra, ficha.brillo) * APAGADO));
}

/**
 * El empujón de una partícula en los programas de C++, que se lo pasan por valor a la función que la
 * mueve. GCC lee los argumentos del último al primero, antes de entrar.
 */
function comoArgumento(obra: Obra, { fx, fy }: FichaDeParticula): Empujon {
  const enY = leer(obra, fy);
  const enX = leer(obra, fx);
  return (cual) => (cual === 'fx' ? enX : enY);
}

/** Todo lo que le pasa a una partícula en un fotograma, con las constantes de su clase en el código. */
function integrar(obra: Obra, ficha: FichaDeParticula, lado: number, empujon: Empujon): void {
  const { gravedad, arrastre, restitucion, escalaFuerza } = REGLAS_DE_CLASE[ficha.clase];
  acelerar(
    obra,
    ficha,
    (cual) => f32(empujon(cual) * escalaFuerza),
    () => gravedad,
  );
  if (arrastre !== 1) frenar(obra, ficha, () => arrastre);
  desplazar(obra, ficha);
  rebotarYApagarse(obra, ficha, lado, restitucion);
}

function pasar(obra: Obra, { programa, fichas, visitas }: Disposicion, lado: number, visita: number): void {
  const { particula, sistema } = visitas[visita] ?? { particula: -1, sistema: 'todo' };
  const ficha = fichas[particula];
  if (ficha === undefined) return;
  for (const lectura of ficha.llegar) obra.accesos.push({ tipo: 'lectura', ...lectura });
  const { regla } = ficha;
  if (regla === null) {
    // En C la función recibe un puntero a la partícula y lee cada empujón cuando le hace falta.
    const enSuSitio: Empujon = (cual) => leer(obra, ficha[cual]);
    integrar(obra, ficha, lado, programa === 'tabla' ? enSuSitio : comoArgumento(obra, ficha));
    return;
  }
  const { freno, ligereza } = regla;
  switch (sistema) {
    case 'amortiguar':
      if (ligereza !== null) amortiguar(obra, ficha, ligereza);
      break;
    case 'caer':
      acelerar(
        obra,
        ficha,
        (cual) => leer(obra, ficha[cual]),
        () => leer(obra, regla.peso),
      );
      break;
    case 'frenar':
      if (freno !== null) frenar(obra, ficha, () => leer(obra, freno));
      break;
    case 'mover':
      desplazar(obra, ficha);
      break;
    case 'rebotar':
      rebotarYApagarse(obra, ficha, lado, leer(obra, regla.rebote));
      break;
    case 'todo':
      break;
  }
}

const abrir = (base: number, memoria: Memoria): Obra => ({ base, palabras: [...memoria], accesos: [] });

/** Una vuelta del bucle: lo que hace el programa con una partícula y las direcciones que toca. */
export function visitar(disposicion: Disposicion, memoria: Memoria, lado: number, visita: number): TrasMover {
  const obra = abrir(disposicion.base, memoria);
  pasar(obra, disposicion, lado, visita);
  return { memoria: obra.palabras, accesos: obra.accesos };
}

/** El fotograma entero, de la primera visita a la última. */
export function moverFotograma(disposicion: Disposicion, memoria: Memoria, lado: number): TrasMover {
  const obra = abrir(disposicion.base, memoria);
  disposicion.visitas.forEach((_, visita) => pasar(obra, disposicion, lado, visita));
  return { memoria: obra.palabras, accesos: obra.accesos };
}

/** La palabra que hay en una dirección de la memoria dinámica. */
export const palabraEn = ({ base }: Disposicion, memoria: Memoria, direccion: number): number =>
  memoria[lugarDe(base, direccion)] ?? 0;

/** El color de una partícula en el modelo del libro: sale de su identificador. */
export const colorDe = (particula: number): number => Math.imul(particula, 2654435761) >>> 0;

/** La memoria del programa recién creado, con las partículas de partida del modelo. */
export function cargar(disposicion: Disposicion, mundo: Mundo): Memoria {
  const { base, hasta, bloques, fichas } = disposicion;
  const palabras = Array.from({ length: (hasta - base) / BYTES_DE_PALABRA }, () => 0);
  const poner = (direccion: number, palabra: number): void => {
    palabras[lugarDe(base, direccion)] = palabra;
  };
  for (const { direccion, bytes } of bloques) {
    // El tamaño del bloque de malloc, con el bit que dice que el de antes está en uso.
    if (direccion >= base) poner(direccion - 8, Math.max(32, Math.ceil((bytes + 8) / 16) * 16) + 1);
  }
  const clases = clasesDe(mundo);
  const { particulas } = crearEstadoInicial(mundo.cuantas, mundo.semilla);
  for (const ficha of fichas) {
    const partida = particulas[ficha.particula];
    if (partida === undefined) continue;
    poner(ficha.x, bitsDeFloat(partida.x));
    poner(ficha.y, bitsDeFloat(partida.y));
    poner(ficha.vx, bitsDeFloat(partida.vx));
    poner(ficha.vy, bitsDeFloat(partida.vy));
    poner(ficha.brillo, bitsDeFloat(1));
    for (const { campo, direccion } of ficha.quietos) {
      if (campo === 'id') poner(direccion, ficha.particula);
      if (campo === 'color') poner(direccion, colorDe(ficha.particula));
    }
    const { gravedad, arrastre, restitucion, escalaFuerza } = REGLAS_DE_CLASE[ficha.clase];
    if (ficha.regla !== null) {
      poner(ficha.regla.peso, bitsDeFloat(gravedad));
      if (ficha.regla.freno !== null) poner(ficha.regla.freno, bitsDeFloat(arrastre));
      if (ficha.regla.ligereza !== null) poner(ficha.regla.ligereza, bitsDeFloat(escalaFuerza));
      poner(ficha.regla.rebote, bitsDeFloat(restitucion));
    }
    // Los pasos para llegar: un puntero lleva al siguiente, y la marca de una unión dice la clase.
    ficha.llegar.forEach(({ direccion, bytes }, paso) => {
      const siguiente = ficha.llegar[paso + 1];
      if (direccion < base) return;
      poner(direccion, bytes === 1 ? clases.indexOf(ficha.clase) : (siguiente?.direccion ?? 0));
    });
  }
  return palabras;
}

/** Una partícula tal como está en la memoria del programa. */
export function particulaEn(
  disposicion: Disposicion,
  memoria: Memoria,
  { quietos, x, y, vx, vy, fx, fy, brillo }: FichaDeParticula,
): ParticulaLeida {
  const dato = (direccion: number): number => aFlotante(palabraEn(disposicion, memoria, direccion));
  return {
    id: palabraEn(disposicion, memoria, quietos[0]?.direccion ?? disposicion.base),
    x: dato(x),
    y: dato(y),
    vx: dato(vx),
    vy: dato(vy),
    fx: dato(fx),
    fy: dato(fy),
    brillo: dato(brillo),
  };
}

/** Todas, por orden de identificador. */
export const particulasDe = (disposicion: Disposicion, memoria: Memoria): readonly ParticulaLeida[] =>
  disposicion.fichas.map((ficha) => particulaEn(disposicion, memoria, ficha));
