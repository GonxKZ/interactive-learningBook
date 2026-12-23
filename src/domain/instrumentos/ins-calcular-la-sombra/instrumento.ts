/**
 * La comprobación de AddressSanitizer, paso a paso: de la dirección a su sombra, del byte de sombra a la
 * decisión, y al final, si la decisión coincide con lo que dicen las reglas de C.
 */
import { haCambiado, registrar } from '../../laboratorios/nucleo/motor.ts';
import type { Escenario, Mesa, Motor, PiezaViva } from '../../laboratorios/nucleo/motor.ts';
import { decirValor, enByte, hexadecimal, nombreDeBloque, piezasDe } from './piezas.ts';
import type { Calculado } from './piezas.ts';
import {
  avisa,
  bloqueDe,
  direccionDe,
  direccionDeSombra,
  esNegativo,
  esUnError,
  estaAlineado,
  llegaHasta,
  seSale,
  tocaZonaRoja,
  valorDeSombra,
} from './sombra.ts';
import type { Acceso, Montaje } from './sombra.ts';

export interface Configuracion {
  readonly montaje: Montaje;
  readonly acceso: Acceso;
}
export interface Situacion extends Configuracion {
  readonly calculado: Calculado;
}

export const PASOS = ['divide', 'lee', 'decide', 'contrasta'] as const;
export type Paso = (typeof PASOS)[number];
export interface Accion {
  readonly paso: Paso;
}
export interface Suceso {
  readonly texto: string;
  readonly piezas: readonly string[];
}

const SIN_CALCULAR: Calculado = { sombra: null, valor: null, avisa: null, contrastado: false };

const LO_QUE_HACE: Readonly<Record<Paso, string>> = {
  divide: 'Calcula la dirección de la sombra',
  lee: 'Lee el byte de sombra',
  decide: 'Decide si avisa',
  contrasta: 'Compara la decisión con las reglas de C',
};

function pasoQueToca({ sombra, valor, avisa: decidido, contrastado }: Calculado): Paso | null {
  if (sombra === null) return 'divide';
  if (valor === null) return 'lee';
  if (decidido === null) return 'decide';
  return contrastado ? null : 'contrasta';
}

function calcular({ montaje, acceso, calculado }: Situacion, paso: Paso): Calculado {
  const valor = valorDeSombra(montaje, acceso.desde);
  switch (paso) {
    case 'divide':
      return { ...calculado, sombra: direccionDeSombra(direccionDe(montaje, acceso.desde)) };
    case 'lee':
      return { ...calculado, valor };
    case 'decide':
      return { ...calculado, avisa: avisa(valor, acceso) };
    case 'contrasta':
      return { ...calculado, contrastado: true };
  }
}

function porQueDecide(valor: number, acceso: Acceso): string {
  if (valor === 0) return 'Es un 0, así que deja pasar el acceso sin mirar nada más.';
  if (esNegativo(valor)) return `${enByte(valor)} es un número negativo. Avisa y para el programa.`;
  const hasta = llegaHasta(acceso);
  return hasta > valor
    ? `El acceso llega hasta el byte ${String(hasta)} del grupo y solo valen ${String(valor)}. Avisa y para el programa.`
    : `El acceso llega hasta el byte ${String(hasta)} del grupo y valen ${String(valor)}. Lo deja pasar.`;
}

/** Qué hay de verdad donde cae el acceso, según las reglas de C. */
function segunC(montaje: Montaje, acceso: Acceso): string {
  if (montaje.vida !== 'vivo') return 'el bloque `a` ya se había liberado';
  if (!seSale(montaje, acceso)) return 'el acceso cae entero dentro de `a`';
  const otro = bloqueDe(montaje, acceso.desde);
  return otro !== null && otro > 0
    ? `el acceso se sale de \`a\` y cae en \`${nombreDeBloque(otro)}\``
    : 'el acceso se sale de `a`';
}

function contraste({ montaje, acceso, calculado }: Situacion): string {
  const error = esUnError(montaje, acceso);
  const verdad = segunC(montaje, acceso);
  if (calculado.avisa === true) return `Ha hecho bien en avisar, porque ${verdad}.`;
  if (error) return `Se le ha escapado un error, porque ${verdad}.`;
  return estaAlineado(acceso)
    ? `Ha hecho bien en callar, porque ${verdad}.`
    : `Ha callado porque ${verdad}. Está mal alineado, y eso lo mira otro detector.`;
}

function contar(situacion: Situacion, paso: Paso): string {
  const { montaje, acceso } = situacion;
  const direccion = direccionDe(montaje, acceso.desde);
  const valor = valorDeSombra(montaje, acceso.desde);
  switch (paso) {
    case 'divide':
      return `${hexadecimal(direccion)} entre ocho, más el desplazamiento, da ${hexadecimal(direccionDeSombra(direccion))}. Ahí está su sombra.`;
    case 'lee':
      return `El byte de sombra vale ${enByte(valor)}. ${decirValor(valor)}`;
    case 'decide':
      return porQueDecide(valor, acceso);
    case 'contrasta':
      return contraste(situacion);
  }
}

/* Se pregunta muchas veces por la misma situación, y nunca cambia. */
const PIEZAS = new WeakMap<Situacion, ReadonlyMap<string, PiezaViva>>();

function piezasEn(situacion: Situacion): ReadonlyMap<string, PiezaViva> {
  const hechas = PIEZAS.get(situacion);
  if (hechas !== undefined) return hechas;
  const piezas = piezasDe(situacion.montaje, situacion.acceso, situacion.calculado);
  PIEZAS.set(situacion, piezas);
  return piezas;
}

function reducir(
  situacion: Situacion,
  { paso }: Accion,
): ReturnType<Motor<Configuracion, Situacion, Accion, Suceso>['reducir']> {
  const toca = pasoQueToca(situacion.calculado);
  if (paso !== toca) {
    const texto =
      toca === null
        ? 'La comprobación ha terminado.'
        : `Todavía no. Antes hay otro paso: ${LO_QUE_HACE[toca].toLowerCase()}.`;
    return { estado: situacion, sucesos: [{ texto, piezas: [] }] };
  }
  const estado: Situacion = { ...situacion, calculado: calcular(situacion, paso) };
  const antes = piezasEn(situacion);
  const piezas = [...piezasEn(estado)].flatMap(([id, pieza]) =>
    haCambiado(antes.get(id) ?? null, pieza) ? [id] : [],
  );
  return { estado, sucesos: [{ texto: contar(estado, paso), piezas }] };
}

export const motor: Motor<Configuracion, Situacion, Accion, Suceso> = {
  id: 'ins-calcular-la-sombra',
  iniciar: ({ montaje, acceso }) => ({ montaje, acceso, calculado: SIN_CALCULAR }),
  reducir,
  siguiente: ({ calculado }) => {
    const paso = pasoQueToca(calculado);
    return paso === null ? null : { paso };
  },
  describir: ({ paso }) => LO_QUE_HACE[paso],
  narrar: ({ texto, piezas }) => ({ texto, piezas, categoria: 'implementacion' }),
  piezas: (situacion) =>
    [...piezasEn(situacion).values()].filter(({ padre }) => padre === null).map(({ id }) => id),
  examinar: (situacion, id) => piezasEn(situacion).get(id) ?? null,
  invariantes: [
    {
      nombre: 'la sombra de una dirección está en la dirección entre ocho más el desplazamiento',
      seCumple: ({ montaje, acceso, calculado: { sombra } }) =>
        sombra === null || sombra === direccionDeSombra(direccionDe(montaje, acceso.desde)),
    },
    {
      nombre: 'si AddressSanitizer avisa, el acceso estaba mal',
      seCumple: ({ montaje, acceso, calculado }) => calculado.avisa !== true || esUnError(montaje, acceso),
    },
    {
      nombre: 'un acceso alineado que toca una zona roja siempre se detecta',
      seCumple: ({ montaje, acceso, calculado }) =>
        calculado.avisa !== false || !estaAlineado(acceso) || !tocaZonaRoja(montaje, acceso),
    },
  ],
};

type Escena = Escenario<Configuracion, Situacion, Accion>;

const vivo = (bytes: number): Montaje => ({ bytes, bloques: 2, vida: 'vivo' });
const comun = { horizonte: PASOS.length, fotogramas: [2, 4] } as const;

const escenarios: readonly [Escena, ...Escena[]] = [
  {
    ...comun,
    id: 'trece-bytes',
    titulo: 'Un bloque de 13 bytes',
    invitacion:
      'Lee cuatro bytes a partir del 12. Haz la cuenta en un papel antes de dar cada paso y compárala con la de una lectura de un solo byte.',
    configuracion: { montaje: vivo(13), acceso: { desde: 12, tamano: 4 } },
    comparar: {
      rotulos: ['Leer 4 bytes', 'Leer 1 byte'],
      configuracion: { montaje: vivo(13), acceso: { desde: 12, tamano: 1 } },
    },
    prediccion: {
      pregunta: '¿En cuál de las dos lecturas avisa AddressSanitizer?',
      opciones: ['En ninguna', 'Solo en la de 4 bytes', 'Solo en la de 1 byte', 'En las dos'],
      segun: 'las-dos-historias',
      correcta: ([cuatro, uno]) =>
        (cuatro.estado.calculado.avisa === true ? 1 : 0) + (uno.estado.calculado.avisa === true ? 2 : 0),
      explicacion: ([cuatro, uno]) =>
        `Las dos miran el mismo byte de sombra, que vale ${String(cuatro.estado.calculado.valor)}. La de cuatro bytes llega hasta el ${String(llegaHasta(cuatro.estado.acceso))} del grupo y la de uno, hasta el ${String(llegaHasta(uno.estado.acceso))}.`,
    },
  },
  {
    ...comun,
    id: 'por-encima-de-la-zona-roja',
    titulo: 'Un índice que salta la zona roja',
    invitacion:
      'Los dos accesos se salen de `a`. Mira en qué grupo cae cada uno y qué dice su byte de sombra.',
    configuracion: { montaje: vivo(100), acceso: { desde: 176, tamano: 1 } },
    comparar: {
      rotulos: ['El índice 176', 'El índice 100'],
      configuracion: { montaje: vivo(100), acceso: { desde: 100, tamano: 1 } },
    },
  },
  {
    ...comun,
    id: 'medio-fuera',
    titulo: 'Medio dentro y medio fuera',
    invitacion:
      'Escribe un `int` que empieza en el byte 6 de un bloque de 8. Fíjate en cuántos bytes de sombra se consultan.',
    configuracion: { montaje: vivo(8), acceso: { desde: 6, tamano: 4 } },
    comparar: {
      rotulos: ['Desde el byte 6', 'Desde el byte 8'],
      configuracion: { montaje: vivo(8), acceso: { desde: 8, tamano: 4 } },
    },
  },
  {
    ...comun,
    id: 'despues-de-liberar',
    titulo: 'Leer un bloque liberado',
    invitacion:
      'El puntero es el mismo en las dos historias. Mira cómo cambia la sombra cuando el bloque sale de la cuarentena y se entrega a otro.',
    configuracion: {
      montaje: { bytes: 24, bloques: 2, vida: 'en-cuarentena' },
      acceso: { desde: 0, tamano: 1 },
    },
    comparar: {
      rotulos: ['En cuarentena', 'Entregado a otro'],
      configuracion: {
        montaje: { bytes: 24, bloques: 2, vida: 'entregado-a-otro' },
        acceso: { desde: 0, tamano: 1 },
      },
    },
  },
  {
    ...comun,
    id: 'libre',
    titulo: 'Libre',
    invitacion:
      'Elige el tamaño de los bloques, por dónde empieza el acceso y cuántos bytes toca. Busca un acceso que se salga y al que AddressSanitizer no diga nada.',
    configuracion: { montaje: { bytes: 24, bloques: 3, vida: 'vivo' }, acceso: { desde: 24, tamano: 4 } },
  },
];

export const mesaDeLaSombra: Mesa<Configuracion, Situacion, Accion, Suceso> = {
  ficha: {
    id: 'ins-calcular-la-sombra',
    titulo: 'La comprobación de AddressSanitizer',
    resumen:
      'Toma un acceso a memoria, calcula dónde está su byte de sombra, lo lee y decide si AddressSanitizer avisaría.',
    representa: [
      'La dirección de la sombra en x86-64, que es la del acceso entre ocho más `0x7fff8000`.',
      'Los valores de la sombra alrededor de bloques pequeños pedidos seguidos, comprobados con los de GCC 15.2 y Clang 21.',
      'La comprobación que el compilador pone delante de un acceso de 1, 2, 4 u 8 bytes, que consulta un solo byte de sombra.',
    ],
    omite: [
      'Las variables de la pila y las globales. También llevan zonas rojas, con otros valores.',
      'Los bloques de tamaños distintos, que ASan reparte en regiones de direcciones alejadas entre sí.',
      'Las funciones como `strcpy` o `memcpy`, que ASan sustituye por otras que comprueban el tramo entero.',
    ],
    fuentes: [
      { recurso: '04-paper-2012-serebryany-asan-2012', lugar: 'págs. 3 a 5' },
      { recurso: '04-especificacion-2025-clang-asan', lugar: '«Introduction»' },
    ],
  },
  motor,
  escenarios,
};

export default registrar(mesaDeLaSombra);
