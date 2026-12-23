/**
 * Una tienda con muchos clientes, simulada por citas: lo previsto se guarda por orden de hora y cada paso
 * hace lo siguiente que toca. El tiempo salta de una cita a otra.
 *
 * Lo que un cliente tarda en llegar y lo que cuesta atender cada intento salen de la semilla y del número de
 * la petición. No dependen de lo que decida la tienda, así que dos historias con la misma semilla reciben
 * exactamente los mismos clientes.
 */
import { crearAzar, tirarReal } from '../../../../azar/azar.ts';
import type {
  AccionDeCarga,
  Cita,
  Clase,
  ConfiguracionDeCarga,
  CuentasDeClase,
  CuentasDeDestino,
  Destino,
  Encargo,
  EstadoDeCarga,
  EstadoDePlomos,
  MotivoDeFallo,
  Peticion,
  Reparto,
  Salud,
  SucesoDeCarga,
  Tramo,
} from './tipos.ts';
import { CLASES, DESTINO_DE, DESTINOS } from './tipos.ts';

export interface TransicionDeCarga {
  readonly estado: EstadoDeCarga;
  readonly sucesos: readonly SucesoDeCarga[];
}

const US_POR_MS = 1000;
const enMicros = (ms: number): number => Math.round(ms * US_POR_MS);

/** Mezcla la semilla con lo que distingue una tirada de otra. Los multiplicadores son los de xxHash. */
const semillaDe = (semilla: number, numero: number, intento: number, uso: number): number =>
  (semilla ^
    Math.imul(numero, 0x9e37_79b1) ^
    Math.imul(intento, 0x85eb_ca77) ^
    Math.imul(uso, 0xc2b2_ae3d)) >>>
  0;

/** Un tiempo con esa media: siempre el mismo, o exponencial. `azar` está entre 0 y 1, sin llegar a 1. */
const tiempo = (mediaMs: number, reparto: Reparto, azar: number): number =>
  Math.max(1, enMicros(reparto === 'fijo' ? mediaMs : -mediaMs * Math.log(1 - azar)));

const SIN_CUENTAS: CuentasDeClase = {
  llegadas: 0,
  servidas: 0,
  fallidas: 0,
  esperaServidas: 0,
  esperaMayor: 0,
};
const SIN_TRABAJO: CuentasDeDestino = {
  hechos: 0,
  llamadas: 0,
  rechazadas: 0,
  trabajo: 0,
  trabajoTirado: 0,
  saltados: 0,
};
const TRAMO_VACIO: Tramo = { llamadas: 0, servidas: 0, fallidas: 0, enPagos: 0 };

type CitaSinOrden = Cita extends infer Una ? (Una extends Cita ? Omit<Una, 'orden'> : never) : never;

const antesQue = (una: Cita, otra: Cita): boolean =>
  una.en < otra.en || (una.en === otra.en && una.orden < otra.orden);

function citar(estado: EstadoDeCarga, cita: CitaSinOrden): EstadoDeCarga {
  const nueva: Cita = { ...cita, orden: estado.citas };
  const lugar = estado.agenda.findIndex((otra) => antesQue(nueva, otra));
  return {
    ...estado,
    citas: estado.citas + 1,
    agenda: lugar === -1 ? [...estado.agenda, nueva] : estado.agenda.toSpliced(lugar, 0, nueva),
  };
}

/** Cita al próximo cliente de una clase, si todavía tiene que venir alguno. */
function citarLlegada(estado: EstadoDeCarga, clase: Clase): EstadoDeCarga {
  const suyas = estado.configuracion.llegadas[clase];
  if (suyas === undefined || estado.cuentas[clase].llegadas >= suyas.cuantas) return estado;
  const { valor, azar } = tirarReal({ estado: estado.azar[clase] });
  return citar(
    { ...estado, azar: { ...estado.azar, [clase]: azar.estado } },
    { tipo: 'llega', clase, en: estado.ahora + tiempo(suyas.cadaMs, suyas.reparto, valor) },
  );
}

export function iniciarCarga(configuracion: ConfiguracionDeCarga): EstadoDeCarga {
  const { semilla, averias, tramoMs } = configuracion;
  const vacio: EstadoDeCarga = {
    modo: 'carga',
    configuracion,
    ahora: 0,
    agenda: [],
    citas: 0,
    numeradas: 0,
    azar: {
      compra: crearAzar(semillaDe(semilla, 0, 0, 1)).estado,
      consulta: crearAzar(semillaDe(semilla, 0, 0, 2)).estado,
    },
    peticiones: [],
    destinos: {
      pagos: { salud: 'bien', encargos: [] },
      catalogo: { salud: 'bien', encargos: [] },
    },
    plomos: { fallos: 0, ultimoFallo: 0, prueba: null },
    cuentas: { compra: SIN_CUENTAS, consulta: SIN_CUENTAS },
    trabajos: { pagos: SIN_TRABAJO, catalogo: SIN_TRABAJO },
    cortadas: 0,
    area: 0,
    estancias: 0,
    tramos: tramoMs === null ? [] : [TRAMO_VACIO],
  };
  const conAverias = averias.reduce(
    (estado, { destino, enMs, salud }) =>
      citar(estado, { tipo: 'averia', destino, salud, en: enMicros(enMs) }),
    vacio,
  );
  return CLASES.reduce(citarLlegada, conAverias);
}

/** El tiempo pasa sin que ocurra nada: solo crecen la espera de todos y la gráfica. */
function esperarHasta(estado: EstadoDeCarga, en: number): EstadoDeCarga {
  const { tramoMs } = estado.configuracion;
  const area = estado.area + estado.peticiones.length * (en - estado.ahora);
  if (tramoMs === null) return { ...estado, ahora: en, area };
  const hacenFalta = Math.floor(en / enMicros(tramoMs)) + 1 - estado.tramos.length;
  const { enPagos } = estado.tramos.at(-1) ?? TRAMO_VACIO;
  const nuevos = Array.from({ length: Math.max(0, hacenFalta) }, () => ({ ...TRAMO_VACIO, enPagos }));
  return {
    ...estado,
    ahora: en,
    area,
    tramos: nuevos.length === 0 ? estado.tramos : [...estado.tramos, ...nuevos],
  };
}

/** Suma al tramo de ahora mismo. */
function dibujar(estado: EstadoDeCarga, mas: Partial<Tramo>): EstadoDeCarga {
  const ultimo = estado.tramos.at(-1);
  if (ultimo === undefined) return estado;
  return {
    ...estado,
    tramos: estado.tramos.with(-1, {
      llamadas: ultimo.llamadas + (mas.llamadas ?? 0),
      servidas: ultimo.servidas + (mas.servidas ?? 0),
      fallidas: ultimo.fallidas + (mas.fallidas ?? 0),
      enPagos: mas.enPagos ?? ultimo.enPagos,
    }),
  };
}

/** Lo que lleva hecho una transición, para ir añadiéndole cosas. */
interface EnMarcha {
  readonly estado: EstadoDeCarga;
  readonly sucesos: readonly SucesoDeCarga[];
}

const contar = ({ estado, sucesos }: EnMarcha, ...mas: readonly SucesoDeCarga[]): EnMarcha => ({
  estado,
  sucesos: [...sucesos, ...mas],
});
const con = ({ estado, sucesos }: EnMarcha, cambiar: (estado: EstadoDeCarga) => EstadoDeCarga): EnMarcha => ({
  estado: cambiar(estado),
  sucesos,
});

const enClase = (estado: EstadoDeCarga, clase: Clase, cambios: Partial<CuentasDeClase>): EstadoDeCarga => ({
  ...estado,
  cuentas: { ...estado.cuentas, [clase]: { ...estado.cuentas[clase], ...cambios } },
});
const enTrabajos = (
  estado: EstadoDeCarga,
  destino: Destino,
  cambios: Partial<CuentasDeDestino>,
): EstadoDeCarga => ({
  ...estado,
  trabajos: { ...estado.trabajos, [destino]: { ...estado.trabajos[destino], ...cambios } },
});

function ponerEncargos(estado: EstadoDeCarga, destino: Destino, encargos: readonly Encargo[]): EstadoDeCarga {
  const despues = {
    ...estado,
    destinos: { ...estado.destinos, [destino]: { ...estado.destinos[destino], encargos } },
  };
  return destino === 'pagos' ? dibujar(despues, { enPagos: encargos.length }) : despues;
}

const cambiarPeticion = (
  estado: EstadoDeCarga,
  numero: number,
  cambios: Partial<Peticion>,
): EstadoDeCarga => ({
  ...estado,
  peticiones: estado.peticiones.map((una) => (una.numero === numero ? { ...una, ...cambios } : una)),
});

const sinCita = (estado: EstadoDeCarga, sobra: (cita: Cita) => boolean): EstadoDeCarga => ({
  ...estado,
  agenda: estado.agenda.filter((cita) => !sobra(cita)),
});

/** En qué estado están los plomos. No se guarda: se calcula con el contador y la hora, como en Fowler. */
export function estadoDePlomos({ configuracion, plomos, ahora }: EstadoDeCarga): EstadoDePlomos {
  const suyos = configuracion.plomos;
  if (suyos === null || plomos.fallos < suyos.umbral) return 'cerrado';
  return ahora - plomos.ultimoFallo > enMicros(suyos.descansoMs) ? 'probando' : 'abierto';
}

/** Si la tienda sigue esperando la respuesta de este intento. */
const loEsperan = ({ peticiones }: EstadoDeCarga, { numero, intento }: Encargo): boolean =>
  peticiones.some(
    (una) => una.numero === numero && una.intento === intento && una.fase === 'espera-respuesta',
  );

/** Por qué intento va la tienda con esa petición, contando el que está a punto de hacer; `null` si ya se fue. */
function porCualVa({ peticiones }: EstadoDeCarga, numero: number): number | null {
  const suya = peticiones.find((una) => una.numero === numero);
  if (suya === undefined) return null;
  return suya.fase === 'entre-intentos' ? suya.intento + 1 : suya.intento;
}

const conHilo = ({ fase }: Peticion): boolean => fase !== 'sin-hilo';

/** Hilos que puede coger ahora una petición de esa clase. */
export function hilosLibres({ configuracion, peticiones }: EstadoDeCarga, clase: Clase): number {
  const { hilos, compartimentos } = configuracion;
  const ocupados = peticiones.filter(conHilo);
  if (compartimentos !== null) {
    return compartimentos[clase] - ocupados.filter((una) => una.clase === clase).length;
  }
  return hilos === null ? Number.POSITIVE_INFINITY : hilos - ocupados.length;
}

/** El encargo se pone en un puesto, y ya se sabe cuándo acabará. */
function empezar(marcha: EnMarcha, destino: Destino, encargo: Encargo, puesto: number): EnMarcha {
  const { estado } = marcha;
  const { semilla, destinos, lentitud } = estado.configuracion;
  const { mediaMs, reparto } = destinos[destino];
  const { numero, intento, clase } = encargo;
  const { valor } = tirarReal(crearAzar(semillaDe(semilla, numero, intento, 3)));
  const veces = estado.destinos[destino].salud === 'lento' ? lentitud : 1;
  const acaba = estado.ahora + tiempo(mediaMs * veces, reparto, valor);
  const encargos = estado.destinos[destino].encargos.map((otro) =>
    otro === encargo ? { ...encargo, puesto, empezo: estado.ahora } : otro,
  );
  return contar(
    con(marcha, (actual) =>
      citar(ponerEncargos(actual, destino, encargos), { tipo: 'acaba', destino, numero, intento, en: acaba }),
    ),
    { tipo: 'empieza', numero, clase, destino, intento, puesto },
  );
}

/** Los puestos libres cogen lo primero de la cola. */
function ocuparPuestos(marcha: EnMarcha, destino: Destino): EnMarcha {
  const { puestos, miraElPlazo } = marcha.estado.configuracion.destinos[destino];
  let actual = marcha;
  for (;;) {
    const { encargos } = actual.estado.destinos[destino];
    const ocupados = new Set(encargos.map(({ puesto }) => puesto));
    const libre = Array.from({ length: puestos }, (_, i) => i + 1).find((puesto) => !ocupados.has(puesto));
    const primero = encargos.find(({ puesto }) => puesto === null);
    if (libre === undefined || primero === undefined) return actual;
    if (miraElPlazo && !loEsperan(actual.estado, primero)) {
      const { numero, clase, intento } = primero;
      actual = contar(
        con(actual, (estado) =>
          enTrabajos(
            ponerEncargos(
              estado,
              destino,
              encargos.filter((otro) => otro !== primero),
            ),
            destino,
            { saltados: estado.trabajos[destino].saltados + 1 },
          ),
        ),
        { tipo: 'salta', numero, clase, destino, intento, vaPor: porCualVa(actual.estado, numero) },
      );
    } else {
      actual = empezar(actual, destino, primero, libre);
    }
  }
}

/** La petición se va, con respuesta o sin ella, y suelta su hilo. */
function despedir(marcha: EnMarcha, { numero, clase, llego }: Peticion, servida: boolean): EnMarcha {
  const tardo = marcha.estado.ahora - llego;
  return con(marcha, (estado) => {
    const suyas = estado.cuentas[clase];
    const sinElla = sinCita(
      {
        ...estado,
        peticiones: estado.peticiones.filter((una) => una.numero !== numero),
        estancias: estado.estancias + tardo,
      },
      (cita) => cita.tipo === 'vence' && cita.numero === numero,
    );
    return servida
      ? dibujar(
          enClase(sinElla, clase, {
            servidas: suyas.servidas + 1,
            esperaServidas: suyas.esperaServidas + tardo,
            esperaMayor: Math.max(suyas.esperaMayor, tardo),
          }),
          { servidas: 1 },
        )
      : dibujar(enClase(sinElla, clase, { fallidas: suyas.fallidas + 1 }), { fallidas: 1 });
  });
}

/** Lo que hay que esperar antes de volver a llamar, después de `intento` intentos fallidos. */
function esperaDeReintento({ configuracion }: EstadoDeCarga, numero: number, intento: number): number {
  const { esperaMs, crece, topeMs, alAzar } = configuracion.reintentos;
  const entera = crece ? Math.min(topeMs, esperaMs * 2 ** (intento - 1)) : esperaMs;
  if (!alAzar) return enMicros(entera);
  const { valor } = tirarReal(crearAzar(semillaDe(configuracion.semilla, numero, intento, 4)));
  return Math.floor(enMicros(entera) * valor);
}

/**
 * Un fallo más de pagos en la cuenta de los plomos. Si llega al umbral, o si era la prueba, saltan. El
 * descanso se cuenta desde el último fallo, como en el código de Fowler: si ya habían saltado y falla una
 * llamada que salió antes, vuelve a empezar.
 */
function apuntarFallo(marcha: EnMarcha, { numero, clase }: Peticion): EnMarcha {
  const { configuracion, plomos, ahora } = marcha.estado;
  if (configuracion.plomos === null) return marcha;
  const { umbral, descansoMs } = configuracion.plomos;
  const fallos = plomos.fallos + 1;
  const eraLaPrueba = plomos.prueba === numero;
  const apuntado = con(marcha, (estado) => ({
    ...estado,
    plomos: { fallos, ultimoFallo: ahora, prueba: eraLaPrueba ? null : plomos.prueba },
  }));
  const descanso = enMicros(descansoMs);
  if (fallos < umbral) return apuntado;
  return fallos === umbral || eraLaPrueba
    ? contar(apuntado, { tipo: 'saltan-los-plomos', fallos, descanso })
    : contar(apuntado, { tipo: 'descansa-de-nuevo', numero, clase, descanso });
}

function fallar(marcha: EnMarcha, peticion: Peticion, motivo: MotivoDeFallo): EnMarcha {
  const { numero, clase, intento, llego } = peticion;
  const destino = DESTINO_DE[clase];
  const sigueAlli = marcha.estado.destinos[destino].encargos.some(
    (encargo) => encargo.numero === numero && encargo.intento === intento,
  );
  const avisado = contar(
    con(marcha, (estado) =>
      sinCita(estado, (cita) => cita.tipo === 'vence' && cita.numero === numero && cita.intento === intento),
    ),
    { tipo: 'falla-el-intento', numero, clase, destino, intento, motivo, sigueAlli },
  );
  const apuntado = destino === 'pagos' && motivo !== 'plomos' ? apuntarFallo(avisado, peticion) : avisado;
  if (motivo !== 'plomos' && intento <= marcha.estado.configuracion.reintentos.maximo) {
    const espera = esperaDeReintento(marcha.estado, numero, intento);
    return contar(
      con(apuntado, (estado) =>
        citar(cambiarPeticion(estado, numero, { fase: 'entre-intentos' }), {
          tipo: 'reintenta',
          numero,
          en: estado.ahora + espera,
        }),
      ),
      { tipo: 'volvera', numero, clase, intento: intento + 1, espera },
    );
  }
  return contar(despedir(apuntado, peticion, false), {
    tipo: 'se-rinde',
    numero,
    clase,
    tardo: marcha.estado.ahora - llego,
  });
}

/** La tienda llama al servicio que necesita la petición, si los plomos la dejan. */
function llamar(marcha: EnMarcha, anterior: Peticion): EnMarcha {
  const peticion: Peticion = { ...anterior, fase: 'espera-respuesta' };
  const { numero, clase, intento } = peticion;
  const destino = DESTINO_DE[clase];
  let actual = con(marcha, (estado) => cambiarPeticion(estado, numero, peticion));

  if (destino === 'pagos') {
    const suyos = estadoDePlomos(actual.estado);
    if (suyos === 'abierto' || (suyos === 'probando' && actual.estado.plomos.prueba !== null)) {
      return fallar(
        con(actual, (estado) => ({ ...estado, cortadas: estado.cortadas + 1 })),
        peticion,
        'plomos',
      );
    }
    if (suyos === 'probando') {
      actual = contar(
        con(actual, (estado) => ({ ...estado, plomos: { ...estado.plomos, prueba: numero } })),
        { tipo: 'prueba-suerte', numero, clase },
      );
    }
  }

  const { plazoMs, destinos } = actual.estado.configuracion;
  const { cola, puestos } = destinos[destino];
  const { salud, encargos } = actual.estado.destinos[destino];
  const apagado = salud === 'apagado';
  const esperando = encargos.filter(({ puesto }) => puesto === null).length;
  const hayPuesto = encargos.length - esperando < puestos;
  const cabe = cola === null || esperando < cola;
  const encuentra = apagado ? 'nadie' : hayPuesto ? 'puesto' : cabe ? 'cola' : 'cola-llena';
  actual = contar(
    con(actual, (estado) => {
      const llamado = dibujar(
        enTrabajos(estado, destino, { llamadas: estado.trabajos[destino].llamadas + 1 }),
        destino === 'pagos' ? { llamadas: 1 } : {},
      );
      return plazoMs === null
        ? llamado
        : citar(llamado, { tipo: 'vence', numero, intento, en: estado.ahora + enMicros(plazoMs) });
    }),
    { tipo: 'llama', numero, clase, destino, intento, encuentra, delante: esperando },
  );
  // A un servicio apagado se le llama igual: la tienda no sabe que nadie va a contestar.
  if (encuentra === 'nadie') return actual;
  if (encuentra === 'cola-llena') {
    return fallar(
      con(actual, (estado) =>
        enTrabajos(estado, destino, { rechazadas: estado.trabajos[destino].rechazadas + 1 }),
      ),
      peticion,
      'cola-llena',
    );
  }
  const encargo: Encargo = { numero, intento, clase, llego: actual.estado.ahora, puesto: null, empezo: null };
  return ocuparPuestos(
    con(actual, (estado) => ponerEncargos(estado, destino, [...encargos, encargo])),
    destino,
  );
}

/** Los hilos libres atienden a quien esperaba uno, por orden de llegada. */
function repartirHilos(marcha: EnMarcha): EnMarcha {
  let actual = marcha;
  for (;;) {
    const { estado } = actual;
    const siguiente = estado.peticiones.find((una) => !conHilo(una) && hilosLibres(estado, una.clase) > 0);
    if (siguiente === undefined) return actual;
    actual = llamar(actual, siguiente);
  }
}

function llegar(marcha: EnMarcha, clase: Clase): EnMarcha {
  const { estado } = marcha;
  const numero = estado.numeradas + 1;
  const nueva: Peticion = { numero, clase, llego: estado.ahora, intento: 1, fase: 'sin-hilo' };
  // Con compartimentos, las de la otra clase esperan otros hilos: no están delante.
  const esperaLoMismo = (una: Peticion): boolean =>
    !conHilo(una) && (estado.configuracion.compartimentos === null || una.clase === clase);
  const delante = estado.peticiones.filter(esperaLoMismo).length;
  const libre = hilosLibres(estado, clase) > 0;
  const llegada = contar(
    con(marcha, (actual) =>
      citarLlegada(
        {
          ...enClase(actual, clase, { llegadas: actual.cuentas[clase].llegadas + 1 }),
          numeradas: numero,
          peticiones: [...actual.peticiones, nueva],
        },
        clase,
      ),
    ),
    { tipo: 'llega', numero, clase },
  );
  return libre ? llamar(llegada, nueva) : contar(llegada, { tipo: 'sin-hilo', numero, clase, delante });
}

/** Un puesto termina. Si la tienda todavía lo esperaba, contesta al cliente. */
function acabar(marcha: EnMarcha, { destino, numero, intento }: Extract<Cita, { tipo: 'acaba' }>): EnMarcha {
  const { encargos } = marcha.estado.destinos[destino];
  const suyo = encargos.find((otro) => otro.numero === numero && otro.intento === intento);
  if (suyo === undefined) return marcha;
  const { clase, empezo } = suyo;
  const gastado = marcha.estado.ahora - (empezo ?? marcha.estado.ahora);
  const esperada = loEsperan(marcha.estado, suyo);
  const peticion = marcha.estado.peticiones.find((una) => una.numero === numero);
  let actual = con(marcha, (estado) =>
    enTrabajos(
      ponerEncargos(
        estado,
        destino,
        encargos.filter((otro) => otro !== suyo),
      ),
      destino,
      {
        hechos: estado.trabajos[destino].hechos + 1,
        trabajo: estado.trabajos[destino].trabajo + gastado,
        trabajoTirado: estado.trabajos[destino].trabajoTirado + (esperada ? 0 : gastado),
      },
    ),
  );
  if (esperada && peticion !== undefined) {
    actual = contar(despedir(actual, peticion, true), {
      tipo: 'servida',
      numero,
      clase,
      destino,
      intento,
      tardo: actual.estado.ahora - peticion.llego,
    });
    if (destino === 'pagos') actual = arreglar(actual, numero);
  } else {
    const vaPor = porCualVa(actual.estado, numero);
    actual = contar(actual, { tipo: 'para-nadie', numero, clase, destino, intento, gastado, vaPor });
  }
  return repartirHilos(ocuparPuestos(actual, destino));
}

/** Una respuesta buena pone a cero la cuenta de fallos, aunque no sea la de la llamada de prueba. */
function arreglar(marcha: EnMarcha, numero: number): EnMarcha {
  const { configuracion, plomos } = marcha.estado;
  if (configuracion.plomos === null || plomos.fallos === 0) return marcha;
  const arreglado = con(marcha, (estado) => ({
    ...estado,
    plomos: { fallos: 0, ultimoFallo: plomos.ultimoFallo, prueba: null },
  }));
  return plomos.fallos >= configuracion.plomos.umbral
    ? contar(arreglado, { tipo: 'vuelve-la-luz', eraLaPrueba: plomos.prueba === numero })
    : arreglado;
}

function cambiarSalud(marcha: EnMarcha, destino: Destino, salud: Salud): EnMarcha {
  const { encargos } = marcha.estado.destinos[destino];
  const perdidos = salud === 'apagado' ? encargos.length : 0;
  const cambiado = con(marcha, (estado) => {
    const conSalud = {
      ...estado,
      destinos: { ...estado.destinos, [destino]: { ...estado.destinos[destino], salud } },
    };
    return salud === 'apagado'
      ? sinCita(
          ponerEncargos(conSalud, destino, []),
          (cita) => cita.tipo === 'acaba' && cita.destino === destino,
        )
      : conSalud;
  });
  return contar(cambiado, { tipo: 'cambia', destino, salud, perdidos });
}

/** Hace la primera cita de la agenda. */
function cumplir(estado: EstadoDeCarga, cita: Cita): EnMarcha {
  const marcha: EnMarcha = {
    estado: { ...esperarHasta(estado, cita.en), agenda: estado.agenda.slice(1) },
    sucesos: [],
  };
  switch (cita.tipo) {
    case 'llega':
      return llegar(marcha, cita.clase);
    case 'acaba':
      return acabar(marcha, cita);
    case 'vence': {
      const peticion = marcha.estado.peticiones.find(({ numero }) => numero === cita.numero);
      return peticion === undefined ? marcha : repartirHilos(fallar(marcha, peticion, 'plazo'));
    }
    case 'reintenta': {
      const peticion = marcha.estado.peticiones.find(({ numero }) => numero === cita.numero);
      return peticion === undefined
        ? marcha
        : repartirHilos(llamar(marcha, { ...peticion, intento: peticion.intento + 1 }));
    }
    case 'averia': {
      const { destino, salud } = cita;
      return estado.destinos[destino].salud === salud
        ? contar(marcha, { tipo: 'ya-estaba', destino, salud })
        : cambiarSalud(marcha, destino, salud);
    }
  }
}

const nada = (estado: EstadoDeCarga, porque: string): TransicionDeCarga => ({
  estado,
  sucesos: [{ tipo: 'no-procede', porque }],
});

export const siguienteDeCarga = ({ agenda }: EstadoDeCarga): AccionDeCarga | null =>
  agenda.length === 0 ? null : { tipo: 'sigue' };

const total = ({ cuentas }: EstadoDeCarga, cual: 'servidas' | 'fallidas'): number =>
  CLASES.reduce((suma, clase) => suma + cuentas[clase][cual], 0);

/** Lo más que se puede avanzar de una vez: un minuto. */
const MAXIMO_DE_AVANCE_MS = 60_000;

function adelantar(estado: EstadoDeCarga, ms: number): TransicionDeCarga {
  if (!Number.isFinite(ms) || ms <= 0) {
    return nada(estado, 'Para adelantar hace falta un número de milisegundos mayor que cero.');
  }
  if (estado.agenda.length === 0) return nada(estado, 'Ya no queda nada previsto.');
  const hasta = estado.ahora + enMicros(Math.min(ms, MAXIMO_DE_AVANCE_MS));
  let actual = estado;
  for (let [cita] = actual.agenda; cita !== undefined && cita.en <= hasta; [cita] = actual.agenda) {
    actual = cumplir(actual, cita).estado;
  }
  return {
    estado: esperarHasta(actual, hasta),
    sucesos: [
      {
        tipo: 'pasa-el-tiempo',
        desde: estado.ahora,
        hasta,
        servidas: total(actual, 'servidas') - total(estado, 'servidas'),
        fallidas: total(actual, 'fallidas') - total(estado, 'fallidas'),
      },
    ],
  };
}

export function avanzarCarga(estado: EstadoDeCarga, accion: AccionDeCarga): TransicionDeCarga {
  switch (accion.tipo) {
    case 'sigue': {
      const [cita] = estado.agenda;
      return cita === undefined ? nada(estado, 'Ya no queda nada previsto.') : cumplir(estado, cita);
    }
    case 'adelanta':
      return adelantar(estado, accion.ms);
    case 'cambia': {
      const { destino, salud } = accion;
      if (!destinosEnUso(estado.configuracion).includes(destino)) {
        return nada(estado, 'Aquí nadie llama a ese servicio.');
      }
      return estado.destinos[destino].salud === salud
        ? nada(estado, 'Ese servicio ya está así.')
        : cambiarSalud({ estado, sucesos: [] }, destino, salud);
    }
  }
}

/** Los destinos que alguien usa en esta configuración. */
export const destinosEnUso = ({ llegadas }: ConfiguracionDeCarga): readonly Destino[] =>
  DESTINOS.filter((destino) =>
    CLASES.some((clase) => DESTINO_DE[clase] === destino && llegadas[clase] !== undefined),
  );
