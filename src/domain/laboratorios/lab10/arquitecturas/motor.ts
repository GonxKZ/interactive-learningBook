/**
 * La mesa de las arquitecturas: cinco programas mueven la misma pecera, cada uno con sus datos puestos a
 * su manera, y se ve qué parte de la memoria recorre cada uno.
 *
 * Los cinco corren de verdad, cada uno sobre su memoria. Que acaben con los mismos bits es un resultado,
 * no una suposición, y es lo que comprueba el invariante.
 */
import { ladoDeCaja } from '../../../particulas/modelo.ts';
import type { Motor, Transicion } from '../../nucleo/motor.ts';
import type { FichaDeParticula, IdPrograma } from './disposicion.ts';
import { empujar } from './empujones.ts';
import { coinciden, disposicionDe, iniciar, LIMITES } from './estado.ts';
import type { Accion, Configuracion, Estado, ProgramaEnMarcha, Suceso } from './estado.ts';
import { describir, narrar } from './palabras.ts';
import { examinar, piezas } from './piezas.ts';
import { nivelQueLaGuarda, pisada } from './pisada.ts';
import { colorDe, moverFotograma, palabraEn, visitar } from './programas.ts';
import type { TrasMover } from './programas.ts';
import { bytesUsados, cacheEnMiniatura, RASTRO_VACIO, seguir } from './rastro.ts';
import type { Rastro } from './rastro.ts';

/** Un programa después de unos accesos: su memoria nueva y su rastro, que empieza de cero si se pide. */
function pasar(
  { configuracion }: Estado,
  programa: ProgramaEnMarcha,
  { memoria, accesos }: TrasMover,
  desde: Rastro,
  visita: number,
): ProgramaEnMarcha {
  const tras = seguir(desde, accesos, cacheEnMiniatura(configuracion.bytesDeL1), programa.cache, visita);
  return { ...programa, memoria, ...tras };
}

/** El programa con los empujones de este fotograma ya escritos en su memoria. */
const conEmpujones = ({ configuracion }: Estado, programa: ProgramaEnMarcha): ProgramaEnMarcha => ({
  ...programa,
  ...empujar(disposicionDe(configuracion, programa.programa), programa.memoria, programa.orden),
});

/** El fotograma entero de un programa, o lo que le queda si se le había empezado. */
function terminar(estado: Estado, programa: ProgramaEnMarcha): ProgramaEnMarcha {
  const disposicion = disposicionDe(estado.configuracion, programa.programa);
  const lado = ladoDeCaja(estado.configuracion.cuantas);
  if (estado.visita === null || programa.programa !== estado.mirado) {
    const empujado = conEmpujones(estado, programa);
    const tras = moverFotograma(disposicion, empujado.memoria, lado);
    return pasar(estado, empujado, tras, RASTRO_VACIO, disposicion.visitas.length - 1);
  }
  let actual = programa;
  for (let visita = estado.visita; visita < disposicion.visitas.length; visita += 1) {
    actual = pasar(estado, actual, visitar(disposicion, actual.memoria, lado, visita), actual.rastro, visita);
  }
  return actual;
}

function mirando(estado: Estado): ProgramaEnMarcha | undefined {
  return estado.programas.find(({ programa }) => programa === estado.mirado);
}

function contarFotograma(estado: Estado): readonly Suceso[] {
  const mirado = mirando(estado);
  const recuento = estado.programas.map(({ programa, rastro }) => ({
    programa,
    lineas: rastro.lineas.length,
  }));
  return [
    {
      tipo: 'fotograma',
      numero: estado.fotograma,
      cuantas: estado.configuracion.cuantas,
      iguales: coinciden(estado, estado.programas),
    },
    {
      tipo: 'recorrido',
      programa: estado.mirado,
      lineas: mirado?.rastro.lineas.length ?? 0,
      fallos: mirado?.rastro.fallos ?? 0,
      bytes: mirado === undefined ? 0 : bytesUsados(mirado.rastro),
      otros: recuento.filter(({ programa }) => programa !== estado.mirado),
    },
  ];
}

function darFotograma(estado: Estado): Transicion<Estado, Suceso> {
  const despues: Estado = {
    ...estado,
    fotograma: estado.fotograma + 1,
    visita: null,
    programas: estado.programas.map((programa) => terminar(estado, programa)),
  };
  return { estado: despues, sucesos: contarFotograma(despues) };
}

const CALIENTES = [
  'x',
  'y',
  'vx',
  'vy',
  'fx',
  'fy',
  'brillo',
] as const satisfies readonly (keyof FichaDeParticula)[];

function darVisita(estado: Estado): Transicion<Estado, Suceso> {
  const mirado = mirando(estado);
  const visita = estado.visita ?? 0;
  const disposicion = disposicionDe(estado.configuracion, estado.mirado);
  const cual = disposicion.visitas[visita];
  const ficha = disposicion.fichas[cual?.particula ?? -1];
  if (mirado === undefined || cual === undefined || ficha === undefined) return darFotograma(estado);
  const lado = ladoDeCaja(estado.configuracion.cuantas);
  const empieza = estado.visita === null;
  const listo = empieza ? conEmpujones(estado, mirado) : mirado;
  const tras = visitar(disposicion, listo.memoria, lado, visita);
  const movido = pasar(estado, listo, tras, empieza ? RASTRO_VACIO : mirado.rastro, visita);
  const { rastro: solo } = seguir(
    RASTRO_VACIO,
    tras.accesos,
    cacheEnMiniatura(estado.configuracion.bytesDeL1),
    mirado.cache,
    visita,
  );
  const deDonde = (origen: 'L2' | 'memoria'): number =>
    solo.lineas.filter(({ desde: de }) => de === origen).length;
  const suceso: Suceso = {
    tipo: 'visita',
    programa: estado.mirado,
    ...cual,
    clase: ficha.clase,
    cambia: CALIENTES.some(
      (campo) =>
        palabraEn(disposicion, tras.memoria, ficha[campo]) !==
        palabraEn(disposicion, mirado.memoria, ficha[campo]),
    ),
    lineas: solo.lineas.length,
    deL2: deDonde('L2'),
    deMemoria: deDonde('memoria'),
  };
  const hecha: Estado = {
    ...estado,
    visita: visita + 1,
    programas: estado.programas.map((uno) => (uno === mirado ? movido : uno)),
  };
  if (visita + 1 < disposicion.visitas.length) return { estado: hecha, sucesos: [suceso] };
  // Era la última: los demás dan su fotograma y se comparan.
  const cerrado = darFotograma(hecha);
  return { estado: cerrado.estado, sucesos: [suceso, ...cerrado.sucesos] };
}

function mirar(estado: Estado, programa: IdPrograma): Transicion<Estado, Suceso> {
  if (programa === estado.mirado) return { estado, sucesos: [{ tipo: 'ya-se-mira', programa }] };
  if (!estado.programas.some((uno) => uno.programa === programa)) {
    return { estado, sucesos: [{ tipo: 'no-esta', programa }] };
  }
  const { estado: quieto, sucesos } = estado.visita === null ? { estado, sucesos: [] } : darFotograma(estado);
  const despues: Estado = { ...quieto, mirado: programa };
  const rastro = mirando(despues)?.rastro ?? RASTRO_VACIO;
  return {
    estado: despues,
    sucesos: [
      ...sucesos,
      {
        tipo: 'mirado',
        programa,
        lineas: rastro.lineas.length,
        bytes: bytesUsados(rastro),
        aMedias: estado.visita !== null,
      },
    ],
  };
}

function poblar(estado: Estado, poblacion: number): Transicion<Estado, Suceso> {
  const { minimo, maximo } = LIMITES.poblacion;
  if (poblacion < minimo || poblacion > maximo) {
    return { estado, sucesos: [{ tipo: 'sin-mas-poblacion', cuantas: estado.poblacion }] };
  }
  const programas = estado.programas.map(({ programa }) => {
    const { lineas } = pisada(programa, { ...estado.configuracion, cuantas: poblacion });
    return { programa, lineas, nivel: nivelQueLaGuarda(lineas) };
  });
  return {
    estado: { ...estado, poblacion, duplicaciones: estado.duplicaciones + 1 },
    sucesos: [{ tipo: 'poblacion', cuantas: poblacion, programas }],
  };
}

export function reducir(estado: Estado, accion: Accion): Transicion<Estado, Suceso> {
  switch (accion.tipo) {
    case 'fotograma':
      return darFotograma(estado);
    case 'visita':
      return darVisita(estado);
    case 'mirar':
      return mirar(estado, accion.programa);
    case 'duplicar':
      return poblar(estado, estado.poblacion * 2);
    case 'reducir':
      return poblar(estado, estado.poblacion / 2);
  }
}

export function siguiente(estado: Estado): Accion | null {
  const { ritmo, pasos } = estado.configuracion;
  if (ritmo === 'duplicar') {
    return estado.duplicaciones < pasos && estado.poblacion < LIMITES.poblacion.maximo
      ? { tipo: 'duplicar' }
      : null;
  }
  return estado.fotograma < pasos ? { tipo: ritmo } : null;
}

/** ¿Siguen como al principio los datos que el paso no necesita? */
const quietosIntactos = ({ configuracion, programas }: Estado): boolean =>
  programas.every(({ programa, memoria }) => {
    const disposicion = disposicionDe(configuracion, programa);
    return disposicion.fichas.every(({ particula, quietos }) =>
      quietos.every(({ campo, direccion }) => {
        const palabra = palabraEn(disposicion, memoria, direccion);
        if (campo === 'id') return palabra === particula;
        return palabra === (campo === 'color' ? colorDe(particula) : 0);
      }),
    );
  });

export const motor: Motor<Configuracion, Estado, Accion, Suceso> = {
  id: 'lab10/arquitecturas',
  iniciar,
  reducir,
  siguiente,
  describir,
  narrar,
  piezas,
  examinar,
  invariantes: [
    {
      nombre: 'al acabar cada fotograma, todos los programas guardan las mismas partículas, bit a bit',
      // Con un fotograma a medias, el programa que se mira va por delante: se comparan los demás.
      seCumple: (estado) =>
        coinciden(
          estado,
          estado.visita === null
            ? estado.programas
            : estado.programas.filter(({ programa }) => programa !== estado.mirado),
        ),
    },
    {
      nombre:
        'mover las partículas no cambia su identificador, su color ni nada de lo que solo usa el dibujo',
      seCumple: quietosIntactos,
    },
  ],
};
