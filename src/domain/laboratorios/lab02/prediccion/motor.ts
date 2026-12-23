/**
 * Motor de la mesa `prediccion`: una tira de saltos y un predictor que apuesta antes de ver cada uno. Los
 * predictores están en `predictores.ts`; la tira, en `tira.ts`; las piezas, en `piezas.ts`, y las palabras,
 * en `relato.ts`.
 */
import { haCambiado } from '../../nucleo/motor.ts';
import type { Invariante, Motor, Transicion } from '../../nucleo/motor.ts';
import { examinar, fallosDe, apostadosDe, idDeLectura, piezasDe } from './piezas.ts';
import { acierta, ajustar, apostar, aprender, empezar } from './predictores.ts';
import { describir, narrar } from './relato.ts';
import { SALTOS_COMO_MUCHO, grabar, saltosDeGolpe } from './tira.ts';
import type {
  AccionDePrediccion,
  Apuesta,
  ConfiguracionDePrediccion,
  EstadoDePrediccion,
  Recuerdos,
  Resuelto,
  Salto,
  Sitio,
  SucesoDePrediccion,
} from './tipos.ts';

type Paso = Transicion<EstadoDePrediccion, SucesoDePrediccion>;

function iniciar(configuracion: ConfiguracionDePrediccion): EstadoDePrediccion {
  const { sitios, tira, errores, cortada } = grabar(configuracion.tira);
  const predictor = ajustar(configuracion.predictor);
  return {
    configuracion,
    predictor,
    errores,
    cortada,
    sitios,
    tira,
    recuerdos: empezar(predictor),
    apuesta: null,
    aprendido: null,
    resueltos: [],
    cuentas: sitios.map(() => ({ veces: 0, tomadas: 0, fallos: 0 })),
  };
}

const esDelLector = ({ configuracion }: EstadoDePrediccion): boolean => configuracion.tira.tipo === 'lector';

const haTerminado = (estado: EstadoDePrediccion): boolean =>
  estado.resueltos.length >= (esDelLector(estado) ? SALTOS_COMO_MUCHO : estado.tira.length);

/** El salto que toca. El del lector va siempre al mismo sitio y aún no tiene resultado. */
function pendiente(estado: EstadoDePrediccion): { readonly sitio: Sitio; readonly salto: Salto } | null {
  const salto = estado.tira[estado.resueltos.length] ?? null;
  const [delLector] = estado.sitios;
  if (esDelLector(estado) && delLector !== undefined)
    return { sitio: delLector, salto: { sitio: 0, tomado: true, destino: delLector.pc - 16 } };
  const sitio = salto === null ? undefined : estado.sitios[salto.sitio];
  return salto === null || sitio === undefined ? null : { sitio, salto };
}

const numeroDe = ({ resueltos }: EstadoDePrediccion): string => `salto-${String(resueltos.length + 1)}`;

const igual = (estado: EstadoDePrediccion, suceso: SucesoDePrediccion): Paso => ({
  estado,
  sucesos: [suceso],
});

/** Anota que ha pasado un salto y añade el aviso del final si era el último. */
function pasar(
  estado: EstadoDePrediccion,
  recuerdos: Recuerdos,
  resuelto: Resuelto | null,
  sucesos: readonly SucesoDePrediccion[],
): Paso {
  const despues: EstadoDePrediccion = {
    ...estado,
    recuerdos,
    apuesta: null,
    resueltos: [...estado.resueltos, resuelto],
  };
  if (!haTerminado(despues)) return { estado: despues, sucesos };
  const fin: SucesoDePrediccion = {
    tipo: 'fin',
    apostados: apostadosDe(despues),
    fallos: fallosDe(despues),
    cortada: estado.cortada,
    piezas: ['cuentas'],
  };
  return { estado: despues, sucesos: [...sucesos, fin] };
}

/** La dirección de vuelta que apila una llamada, y la que se pierde si la pila estaba llena. */
function apilada({ predictor, recuerdos }: EstadoDePrediccion, sitio: Sitio, piezas: readonly string[]) {
  const llena = recuerdos.pila.length === predictor.pila;
  return {
    tipo: 'llamada',
    sitio,
    vuelta: sitio.pc + 4,
    pila: predictor.pila,
    perdida: llena ? (recuerdos.pila[0] ?? null) : null,
    piezas,
  } as const;
}

function llamar(estado: EstadoDePrediccion, sitio: Sitio, salto: Salto): Paso {
  const { predictor, recuerdos } = estado;
  const apuesta = apostar(predictor, recuerdos, sitio, salto.destino);
  const despues = aprender(predictor, recuerdos, sitio, salto, apuesta).recuerdos;
  return pasar({ ...estado, aprendido: null }, despues, null, [
    apilada(estado, sitio, [numeroDe(estado), 'pila']),
  ]);
}

function hacerApuesta(estado: EstadoDePrediccion, sitio: Sitio, salto: Salto): Paso {
  const { predictor, recuerdos } = estado;
  const apuesta = apostar(predictor, recuerdos, sitio, salto.destino);
  return {
    estado: { ...estado, apuesta, aprendido: null },
    sucesos: [
      {
        tipo: 'apuesta',
        sitio,
        apuesta,
        predictor,
        historia: recuerdos.historia,
        piezas: ['apuesta', ...(apuesta.decide === null ? [] : [idDeLectura(apuesta.decide)])],
      },
    ],
  };
}

function resolver(estado: EstadoDePrediccion, sitio: Sitio, salto: Salto, apuesta: Apuesta): Paso {
  const { predictor, configuracion } = estado;
  const { recuerdos, aprendizaje } = aprender(predictor, estado.recuerdos, sitio, salto, apuesta);
  const acierto = acierta(apuesta, sitio, salto);
  const tambienLlama = sitio.clase === 'llamada-indirecta';
  const sucesos: SucesoDePrediccion[] = [
    {
      tipo: 'resultado',
      sitio,
      salto,
      apuesta,
      acierto,
      ciclos: configuracion.ciclosPorFallo,
      aprendido: aprendizaje,
      piezas: [
        numeroDe(estado),
        'apuesta',
        ...(apuesta.decide === null ? [] : [idDeLectura(apuesta.decide)]),
        'historia',
        ...(tambienLlama ? [] : ['pila']),
        'destinos',
        `sitio-${String(salto.sitio)}`,
        'cuentas',
      ],
    },
  ];
  if (tambienLlama) sucesos.push(apilada(estado, sitio, ['pila']));
  const { estrena, sinSitio } = aprendizaje;
  if (estrena !== null)
    sucesos.push({
      tipo: 'estrena',
      entrada: estrena,
      habia: estrena.habia,
      historia: predictor.historias[estrena.tabla - 1] ?? 0,
      piezas: [idDeLectura(estrena), `tabla-${String(estrena.tabla)}`],
    });
  if (sinSitio.length > 0)
    sucesos.push({
      tipo: 'sin-sitio',
      tablas: sinSitio,
      piezas: apuesta.lecturas.filter(({ tabla }) => sinSitio.includes(tabla)).map(idDeLectura),
    });
  const cuentas = estado.cuentas.map((cuenta, orden) =>
    orden === salto.sitio
      ? {
          veces: cuenta.veces + 1,
          tomadas: cuenta.tomadas + Number(salto.tomado),
          fallos: cuenta.fallos + Number(!acierto),
        }
      : cuenta,
  );
  const resuelto = { apostado: apuesta.tomado, acierto, tabla: apuesta.decide?.tabla ?? null };
  return pasar({ ...estado, cuentas, aprendido: aprendizaje }, recuerdos, resuelto, sucesos);
}

/** Pasa un salto entero, desde donde esté: con la apuesta hecha o sin hacer. */
function pasarEntero(estado: EstadoDePrediccion, sitio: Sitio, salto: Salto): Paso {
  if (estado.apuesta !== null) return resolver(estado, sitio, salto, estado.apuesta);
  if (sitio.clase === 'llamada') return llamar(estado, sitio, salto);
  const apostado = hacerApuesta(estado, sitio, salto);
  const [suceso] = apostado.sucesos;
  if (apostado.estado.apuesta === null || suceso === undefined) return apostado;
  const resuelto = resolver(apostado.estado, sitio, salto, apostado.estado.apuesta);
  return { estado: resuelto.estado, sucesos: [suceso, ...resuelto.sucesos] };
}

function pasarVarios(estado: EstadoDePrediccion, cuantos: number): Paso {
  const pedidos = saltosDeGolpe(cuantos);
  let actual = estado;
  let fin: SucesoDePrediccion | undefined;
  for (let vuelta = 0; vuelta < pedidos; vuelta += 1) {
    const toca = pendiente(actual);
    if (toca === null) break;
    const paso = pasarEntero(actual, toca.sitio, toca.salto);
    actual = paso.estado;
    fin = paso.sucesos.find(({ tipo }) => tipo === 'fin');
  }
  const lote: SucesoDePrediccion = {
    tipo: 'lote',
    saltos: actual.resueltos.length - estado.resueltos.length,
    fallos: fallosDe(actual) - fallosDe(estado),
    piezas: [
      'tira',
      ...estado.sitios.map((_, orden) => `sitio-${String(orden)}`),
      'contadores',
      'historia',
      'pila',
      'destinos',
      'cuentas',
    ],
  };
  return { estado: actual, sucesos: fin === undefined ? [lote] : [lote, fin] };
}

function decidir(estado: EstadoDePrediccion, sitio: Sitio, salto: Salto): Paso {
  const conSalto = { ...estado, tira: [...estado.tira, salto] };
  return pasarEntero(conSalto, sitio, salto);
}

function actuar(estado: EstadoDePrediccion, accion: AccionDePrediccion): Paso {
  const [error] = estado.errores;
  if (error !== undefined) return igual(estado, { tipo: 'con-errores', ...error, piezas: [] });
  const toca = pendiente(estado);
  if (toca === null || haTerminado(estado)) return igual(estado, { tipo: 'ya-termino', piezas: [] });
  const { sitio, salto } = toca;
  if (accion.tipo === 'apostar') {
    if (estado.apuesta !== null) return igual(estado, { tipo: 'ya-esta-la-apuesta', piezas: [] });
    return sitio.clase === 'llamada' ? llamar(estado, sitio, salto) : hacerApuesta(estado, sitio, salto);
  }
  if (accion.tipo === 'decidir')
    return esDelLector(estado)
      ? decidir(estado, sitio, { ...salto, tomado: accion.tomado })
      : igual(estado, { tipo: 'no-decides', piezas: [] });
  if (esDelLector(estado)) return igual(estado, { tipo: 'decides-tu', piezas: [] });
  return accion.tipo === 'varios' ? pasarVarios(estado, accion.cuantos) : pasarEntero(estado, sitio, salto);
}

/** Deja en cada suceso solo las piezas que han cambiado: las demás no tienen nada que contar. */
function reducir(antes: EstadoDePrediccion, accion: AccionDePrediccion): Paso {
  const { estado, sucesos } = actuar(antes, accion);
  const cambia = (pieza: string): boolean => haCambiado(examinar(antes, pieza), examinar(estado, pieza));
  return {
    estado,
    sucesos: sucesos.map((suceso) => ({ ...suceso, piezas: suceso.piezas.filter(cambia) })),
  };
}

/** El piloto. En la tira del lector hace de salto rebelde: lleva la contraria a cada apuesta. */
function siguiente(estado: EstadoDePrediccion): AccionDePrediccion | null {
  if (haTerminado(estado)) return null;
  if (estado.apuesta === null)
    return {
      tipo: estado.configuracion.deSaltoEnSalto === true && !esDelLector(estado) ? 'salto' : 'apostar',
    };
  return esDelLector(estado) ? { tipo: 'decidir', tomado: !estado.apuesta.tomado } : { tipo: 'resolver' };
}

function alternativas(estado: EstadoDePrediccion): readonly AccionDePrediccion[] {
  const una = siguiente(estado);
  if (una === null) return [];
  return una.tipo === 'decidir' ? [una, { tipo: 'decidir', tomado: !una.tomado }] : [una];
}

/** Lo que recordaría el predictor si volviera a ver desde cero los saltos que ya han pasado. */
function repetir({ predictor, sitios, tira, resueltos }: EstadoDePrediccion): Recuerdos {
  let recuerdos = empezar(predictor);
  for (const salto of tira.slice(0, resueltos.length)) {
    const sitio = sitios[salto.sitio];
    if (sitio === undefined) continue;
    const apuesta = apostar(predictor, recuerdos, sitio, salto.destino);
    ({ recuerdos } = aprender(predictor, recuerdos, sitio, salto, apuesta));
  }
  return recuerdos;
}

const mismos = (unos: unknown, otros: unknown): boolean => JSON.stringify(unos) === JSON.stringify(otros);

const invariantes: readonly Invariante<EstadoDePrediccion>[] = [
  {
    nombre: 'cada apuesta se cuenta una vez, como acierto o como fallo',
    seCumple: (estado) => {
      const hechas = estado.resueltos.filter((resuelto) => resuelto !== null);
      return (
        apostadosDe(estado) === hechas.length &&
        fallosDe(estado) === hechas.filter(({ acierto }) => !acierto).length
      );
    },
  },
  {
    nombre: 'el predictor solo recuerda saltos que ya han pasado',
    seCumple: (estado) => mismos(estado.recuerdos, repetir(estado)),
  },
  {
    nombre: 'la apuesta sale de lo que recuerda el predictor, sin mirar el resultado',
    seCumple: (estado) => {
      const toca = pendiente(estado);
      if (estado.apuesta === null) return true;
      return (
        toca !== null &&
        mismos(estado.apuesta, apostar(estado.predictor, estado.recuerdos, toca.sitio, toca.salto.destino))
      );
    },
  },
];

export const motorDePrediccion: Motor<
  ConfiguracionDePrediccion,
  EstadoDePrediccion,
  AccionDePrediccion,
  SucesoDePrediccion
> = {
  id: 'lab02/prediccion',
  iniciar,
  reducir,
  siguiente,
  alternativas,
  describir,
  narrar,
  piezas: piezasDe,
  examinar,
  invariantes,
};
