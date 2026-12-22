/** Lo que se puede señalar en la mesa: el círculo y sus puntos, los servidores y cada copia de cada foto. */
import type { PiezaViva, RelacionViva } from '#dominio/laboratorios/nucleo/motor.ts';
import { recordarJuntoA } from '../comun/memoria.ts';
import { cuantos, enumerar, hexadecimal32, numero, porcentaje } from '../comun/texto.ts';
import {
  buscarServidor,
  cargaDe,
  cargaJusta,
  circuloActual,
  dentro,
  estaPerdida,
  fotosPorPunto,
  lesTocaA,
  nombreDeFoto,
  parteDelCirculo,
  perdidas,
  posicionDeFoto,
} from './estado.ts';
import type { EstadoDeAnillo, Huecos, Servidor } from './estado.ts';
import { NOMBRES, SERVIDORES, VUELTA, anchoDelTramo, nombreDePunto, puntosPara } from './reparto.ts';
import type { Circulo, IdServidor, Punto } from './reparto.ts';

/** Cómo se llaman las copias de una foto según su hueco. */
const SUFIJOS = ['', '-bis', '-ter'] as const;
const ORDINALES = ['', ', segunda copia', ', tercera copia'] as const;

export const idDeServidor = (id: IdServidor): string => `servidor-${id}`;
export const idDePunto = (servidor: IdServidor, cual: number): string =>
  `punto-${nombreDePunto(servidor, cual)}`;
export const idDeCopia = (foto: number, hueco: number): string =>
  `${nombreDeFoto(foto)}${SUFIJOS[hueco] ?? `-copia-${hueco + 1}`}`;

const copiasDe = ({ guarda }: EstadoDeAnillo, id: IdServidor): readonly string[] =>
  guarda.flatMap((huecos, foto) =>
    huecos.flatMap((quien, hueco) => (quien === id ? [idDeCopia(foto, hueco)] : [])),
  );

function examinarCirculo(estado: EstadoDeAnillo): PiezaViva {
  const circulo = circuloActual(estado);
  return {
    id: 'circulo',
    padre: null,
    nombre: 'El círculo',
    ingles: 'hash ring',
    valor: `${cuantos(circulo.length, 'punto')} de ${cuantos(dentro(estado).length, 'servidor', 'servidores')}`,
    explicacion:
      'Las posiciones van de 0 a 2³² − 1 y después de la última viene otra vez la primera. Cada foto la guarda el servidor del primer punto que hay en su posición o después.',
    categoria: 'implementacion',
    termino: 'hashing-consistente',
    capitulo: 'repartir-datos',
    cifras: [{ nombre: 'Posiciones', valor: numero(VUELTA), categoria: 'implementacion' }],
    partes: circulo.map(({ servidor, numero: cual }) => idDePunto(servidor, cual)),
    relaciones: [],
  };
}

function examinarPunto(estado: EstadoDeAnillo, circulo: Circulo, indice: number, punto: Punto): PiezaViva {
  const { servidor, numero: cual, posicion } = punto;
  const siguiente = circulo[(indice + 1) % circulo.length];
  const relaciones: RelacionViva[] = [
    {
      tipo: 'apunta',
      hacia: idDeServidor(servidor),
      explicacion: `Lo que cae en su tramo lo guarda ${NOMBRES[servidor]}.`,
    },
  ];
  if (siguiente !== undefined && circulo.length > 1) {
    relaciones.push({
      tipo: 'precede',
      hacia: idDePunto(siguiente.servidor, siguiente.numero),
      explicacion: 'Es el punto que viene después en el círculo.',
    });
  }
  return {
    id: idDePunto(servidor, cual),
    padre: 'circulo',
    nombre: `Punto ${nombreDePunto(servidor, cual)}`,
    ingles: 'virtual node',
    valor: hexadecimal32(posicion),
    explicacion: `Son los cuatro primeros bytes del MD5 de \`${nombreDePunto(servidor, cual)}\`, leídos del último al primero. Suyo es el tramo que va desde el punto anterior hasta aquí.`,
    categoria: 'implementacion',
    termino: 'nodo-virtual',
    capitulo: 'repartir-datos',
    cifras: [
      {
        nombre: 'Su tramo',
        valor: porcentaje(anchoDelTramo(circulo, indice), VUELTA, 1),
        matiz: 'del círculo',
        categoria: 'implementacion',
      },
      {
        nombre: 'Fotos en su tramo',
        valor: numero(fotosPorPunto(estado)[indice] ?? 0),
        categoria: 'implementacion',
      },
    ],
    partes: [],
    relaciones,
  };
}

const COMO_ESTA: Readonly<Record<Servidor['situacion'], string>> = {
  dentro: 'Está en el grupo y contesta por las fotos que le tocan.',
  retirandose: 'Ya no recibe fotos nuevas. Se apagará cuando haya entregado las que tiene.',
  fuera: 'Se retiró después de entregar todo lo que cabía en los demás.',
  caido: 'Se cayó y no contesta. Lo que tenía dentro no se puede leer.',
};

function valorDeServidor({ situacion }: Servidor, carga: number, copias: number): string {
  if (situacion === 'fuera') return 'apagado';
  if (situacion === 'caido') return 'caído';
  return cuantos(carga, copias === 1 ? 'foto' : 'copia');
}

function examinarServidor(estado: EstadoDeAnillo, servidor: Servidor): PiezaViva {
  const { id, situacion, colocados, puntos } = servidor;
  const carga = cargaDe(estado, id);
  const justa = cargaJusta(estado, id);
  const deberia = {
    nombre: 'Le tocarían',
    valor: numero(justa, 1),
    matiz: 'si el reparto fuera perfecto',
    categoria: 'ilustracion',
  } as const;
  const enElCirculo = [
    {
      nombre: 'Puntos en el círculo',
      valor: colocados === puntos ? numero(puntos) : `${colocados} de ${puntos}`,
      categoria: 'implementacion',
    },
    {
      nombre: 'Parte del círculo',
      valor: porcentaje(parteDelCirculo(circuloActual(estado), id), 1, 1),
      categoria: 'implementacion',
    },
  ] as const;
  return {
    id: idDeServidor(id),
    padre: null,
    nombre: NOMBRES[id],
    valor: valorDeServidor(servidor, carga, estado.copias),
    explicacion: COMO_ESTA[situacion],
    categoria: 'ilustracion',
    cifras: situacion === 'dentro' ? [deberia, ...(estado.reparto === 'circulo' ? enElCirculo : [])] : [],
    partes: copiasDe(estado, id),
    relaciones: [],
  };
}

function porQueEstaAhi(estado: EstadoDeAnillo, foto: number, quien: IdServidor): string {
  const lesToca = lesTocaA(estado, foto);
  if (!lesToca.includes(quien)) {
    return `Está en ${NOMBRES[quien]}, pero ya no le toca: falta moverla.`;
  }
  const posicion = posicionDeFoto(foto);
  if (estado.reparto === 'resto') {
    const lista = dentro(estado).map(({ id }) => id);
    const resto = posicion % lista.length;
    const primero = lista[resto] ?? quien;
    const suya =
      primero === quien ? '' : ` Esta copia va en ${NOMBRES[quien]}, que viene después en la lista.`;
    return `El MD5 de \`${nombreDeFoto(foto)}\` da ${numero(posicion)}. Al dividirlo entre ${lista.length} queda un resto de ${resto}. Los servidores se cuentan desde cero, ${enumerar(lista.map((id) => NOMBRES[id]))}, y el ${resto} es ${NOMBRES[primero]}.${suya}`;
  }
  return `Los cuatro primeros bytes del MD5 de \`${nombreDeFoto(foto)}\`, leídos del último al primero, la ponen en ${hexadecimal32(posicion)}. Avanzando desde ahí se llega a un punto de ${NOMBRES[quien]}.`;
}

function relacionesDeCopia(
  estado: EstadoDeAnillo,
  foto: number,
  hueco: number,
  quien: IdServidor,
): readonly RelacionViva[] {
  const relaciones: RelacionViva[] = [];
  if (estado.reparto === 'resto') {
    relaciones.push({
      tipo: 'necesita',
      hacia: 'division',
      explicacion: 'El resto de la división dice en qué servidor está.',
    });
  } else {
    const suyo = puntosPara(
      circuloActual(estado),
      posicionDeFoto(foto),
      estado.copias,
      estado.saltarRepetidos,
    ).find(({ servidor }) => servidor === quien);
    if (suyo !== undefined) {
      relaciones.push({
        tipo: 'apunta',
        hacia: idDePunto(suyo.servidor, suyo.numero),
        explicacion: 'Es el punto que decide quién la guarda.',
      });
    }
  }
  estado.guarda[foto]?.forEach((otro, cual) => {
    if (otro === null || cual === hueco) return;
    relaciones.push({
      tipo: 'equivale',
      hacia: idDeCopia(foto, cual),
      explicacion: `Es la misma foto, guardada en ${NOMBRES[otro]}.`,
    });
  });
  return relaciones;
}

function examinarCopia(
  estado: EstadoDeAnillo,
  foto: number,
  hueco: number,
  huecos: Huecos,
): PiezaViva | null {
  const quien = huecos[hueco] ?? null;
  const perdida = hueco === 0 && estaPerdida(huecos);
  if (quien === null && !perdida) return null;
  return {
    id: idDeCopia(foto, hueco),
    padre: quien === null ? 'perdidas' : idDeServidor(quien),
    nombre: `Foto ${foto + 1}${ORDINALES[hueco] ?? `, copia ${hueco + 1}`}`,
    valor: hexadecimal32(posicionDeFoto(foto)),
    explicacion:
      quien === null
        ? 'Todas las máquinas que la guardaban se cayeron antes de que otra la copiara.'
        : porQueEstaAhi(estado, foto, quien),
    categoria: 'implementacion',
    partes: [],
    relaciones: quien === null ? [] : relacionesDeCopia(estado, foto, hueco, quien),
  };
}

function examinarDivision(estado: EstadoDeAnillo): PiezaViva {
  const total = dentro(estado).length;
  return {
    id: 'division',
    padre: null,
    nombre: 'La división',
    valor: `entre ${total}`,
    explicacion:
      'La posición de cada foto se divide entre el número de servidores, y el resto dice cuál la guarda. Si cambia el número de servidores, cambian casi todos los restos.',
    categoria: 'implementacion',
    capitulo: 'repartir-datos',
    partes: [],
    relaciones: [],
  };
}

function examinarMudanza(estado: EstadoDeAnillo): PiezaViva | null {
  const { mudanza } = estado;
  if (mudanza === null) return null;
  const servidor = buscarServidor(estado, mudanza.servidor);
  const faltan = servidor === undefined ? 0 : servidor.puntos - servidor.colocados;
  const porPuntos = mudanza.causa === 'entrar' && mudanza.turnos.length === 0;
  const caidos = mudanza.caidas.map((caida) => caida.servidor);
  const quePasa = [
    ...(mudanza.causa === 'caer'
      ? []
      : [`${NOMBRES[mudanza.servidor]} ${mudanza.causa === 'entrar' ? 'entra' : 'se retira'}`]),
    ...(caidos.length === 0
      ? []
      : [
          `${enumerar(caidos.map((id) => NOMBRES[id]))} ${caidos.length === 1 ? 'se ha caído' : 'se han caído'}`,
        ]),
  ];
  return {
    id: 'mudanza',
    padre: null,
    nombre: 'La mudanza en marcha',
    valor: `${enumerar(quePasa)}. ${porPuntos ? `Por colocar: ${cuantos(faltan, 'punto')}` : `Por mover lo suyo: ${cuantos(mudanza.turnos.length, 'servidor', 'servidores')}`}`,
    explicacion: 'Mientras dura, algunas fotos siguen donde estaban aunque ya les toque otro servidor.',
    categoria: 'ilustracion',
    partes: [],
    relaciones: [...new Set([mudanza.servidor, ...caidos])].map((id) => ({
      tipo: 'espera',
      hacia: idDeServidor(id),
      explicacion: 'Es un servidor que ha obligado a mover fotos.',
    })),
  };
}

function examinarViajes({ copiadas, copiadasSinMotivo, guarda, reparto }: EstadoDeAnillo): PiezaViva {
  return {
    id: 'viajes',
    padre: null,
    nombre: 'Copias que han viajado',
    valor: numero(copiadas),
    explicacion: `Cada viaje es una foto entera que cruza la red. Hay ${cuantos(guarda.length, 'foto')} en total.`,
    categoria: 'ilustracion',
    cifras:
      reparto === 'resto'
        ? [
            {
              nombre: 'Entre servidores que ya estaban',
              valor: numero(copiadasSinMotivo),
              categoria: 'ilustracion',
            },
          ]
        : [],
    partes: [],
    relaciones: [],
  };
}

function examinarPerdidas(estado: EstadoDeAnillo): PiezaViva | null {
  const cuantas = perdidas(estado);
  if (cuantas === 0) return null;
  return {
    id: 'perdidas',
    padre: null,
    nombre: 'Fotos perdidas',
    valor: cuantos(cuantas, 'foto'),
    explicacion: 'Ninguna máquina en pie tiene copia de ellas.',
    categoria: 'ilustracion',
    partes: estado.guarda.flatMap((huecos, foto) => (estaPerdida(huecos) ? [idDeCopia(foto, 0)] : [])),
    relaciones: [],
  };
}

export function piezasDeAnillo(estado: EstadoDeAnillo): readonly string[] {
  return [
    estado.reparto === 'circulo' ? 'circulo' : 'division',
    ...estado.servidores.map(({ id }) => idDeServidor(id)),
    ...(estado.mudanza === null ? [] : ['mudanza']),
    'viajes',
    ...(perdidas(estado) === 0 ? [] : ['perdidas']),
  ];
}

const PATRON_DE_COPIA = /^foto-([1-9]\d*)(-bis|-ter|-copia-([4-9]))?$/u;

/** En qué lugar del círculo está cada punto, por su identificador. */
const lugares: (circulo: Circulo) => ReadonlyMap<string, number> = recordarJuntoA(
  (circulo: Circulo) =>
    new Map(circulo.map(({ servidor, numero: cual }, indice) => [idDePunto(servidor, cual), indice])),
);

const comoServidor = (texto: string | undefined): IdServidor | undefined =>
  SERVIDORES.find((id) => id === texto);

export function examinarPieza(estado: EstadoDeAnillo, id: string): PiezaViva | null {
  switch (id) {
    case 'circulo':
      return estado.reparto === 'circulo' ? examinarCirculo(estado) : null;
    case 'division':
      return estado.reparto === 'resto' ? examinarDivision(estado) : null;
    case 'mudanza':
      return examinarMudanza(estado);
    case 'viajes':
      return examinarViajes(estado);
    case 'perdidas':
      return examinarPerdidas(estado);
    default:
      break;
  }
  const copia = PATRON_DE_COPIA.exec(id);
  if (copia !== null) {
    const foto = Number(copia[1]) - 1;
    const hueco =
      copia[3] === undefined
        ? SUFIJOS.findIndex((sufijo) => sufijo === (copia[2] ?? ''))
        : Number(copia[3]) - 1;
    const huecos = estado.guarda[foto];
    return huecos === undefined ? null : examinarCopia(estado, foto, hueco, huecos);
  }
  const circulo = circuloActual(estado);
  const indice = lugares(circulo).get(id);
  const punto = indice === undefined ? undefined : circulo[indice];
  if (indice !== undefined && punto !== undefined) return examinarPunto(estado, circulo, indice, punto);
  const servidor = comoServidor(/^servidor-([a-z]+)$/u.exec(id)?.[1]);
  const suyo = servidor === undefined ? undefined : buscarServidor(estado, servidor);
  return suyo === undefined ? null : examinarServidor(estado, suyo);
}
