/** Un objeto recibe un mensaje. Se busca quién lo atiende subiendo por la cadena, y se ejecuta lo que se encuentra. */
import type { IdPieza } from '#dominio/compartido/identificadores.ts';
import { haCambiado } from '#dominio/laboratorios/nucleo/motor.ts';
import type { Motor, PiezaViva, Transicion } from '#dominio/laboratorios/nucleo/motor.ts';
import {
  METODOS,
  NOMBRE,
  QUIEN,
  cadenaDe,
  comoTexto,
  cuerpoDe,
  encima,
  metodoEn,
  principio,
} from './mundo.ts';
import type { Cuerpo, Destino, Manera, Mensaje, Metodo, Receptor, Sitio } from './mundo.ts';

export interface Configuracion {
  readonly manera: Manera;
  readonly receptor: Receptor;
  readonly mensaje: Mensaje;
  readonly escritos: readonly Metodo[];
  /** A quién pide la tarifa el método del frigorífico para sumarle 3. */
  readonly pide: Destino;
}

/** Un mensaje que todavía no ha contestado. */
interface Envio {
  readonly mensaje: Mensaje;
  /** Dónde se está buscando. */
  readonly aqui: Sitio;
  readonly metodo: Metodo | null;
}

interface Mirada {
  readonly sitio: Sitio;
  readonly mensaje: Mensaje;
  readonly esta: boolean;
}

export type Resultado =
  | { readonly tipo: 'da'; readonly valor: number | string }
  | { readonly tipo: 'no-lo-entiende'; readonly mensaje: Mensaje }
  | { readonly tipo: 'no-acaba' };

export interface Estado extends Configuracion {
  readonly envios: readonly Envio[];
  readonly miradas: readonly Mirada[];
  /** Lo que acaba de contestar el último envío, si hay otro esperándolo. */
  readonly vuelve: number | string | null;
  readonly resultado: Resultado | null;
}

export type Accion =
  | { readonly tipo: 'sigue' }
  | { readonly tipo: 'manda'; readonly receptor: Receptor; readonly mensaje: Mensaje }
  | { readonly tipo: 'cambia-la-manera'; readonly manera: Manera }
  | { readonly tipo: 'escribe-o-borra'; readonly metodo: Metodo }
  | { readonly tipo: 'cambia-a-quien-pide'; readonly pide: Destino };

interface ConPiezas {
  readonly piezas: readonly IdPieza[];
}

export type Suceso =
  | ({
      readonly tipo: 'mira';
      readonly mensaje: Mensaje;
      readonly donde: string;
      readonly esta: boolean;
      readonly luego: string | null;
    } & ConPiezas)
  | ({ readonly tipo: 'ejecuta'; readonly cuerpo: Cuerpo; readonly empieza: string | null } & ConPiezas)
  | ({ readonly tipo: 'no-acaba' } & ConPiezas)
  | ({ readonly tipo: 'contesta'; readonly mas: number; readonly valor: number | string } & ConPiezas)
  | ({ readonly tipo: 'vuelve-a-empezar' } & ConPiezas)
  | { readonly tipo: 'ya-esta' };

/** Un método que se manda a sí mismo el mismo mensaje no acaba nunca, así que se corta aquí. */
export const MAXIMO = 6;

function empezar({ manera, receptor, mensaje, escritos, pide }: Configuracion): Estado {
  return {
    manera,
    receptor,
    mensaje,
    escritos: METODOS.filter((uno) => escritos.includes(uno)),
    pide,
    envios: [{ mensaje, aqui: principio(receptor, manera), metodo: null }],
    miradas: [],
    vuelve: null,
    resultado: null,
  };
}

const ultimo = ({ envios }: Estado): Envio | null => envios.at(-1) ?? null;

const conElUltimo = (estado: Estado, envio: Envio): Estado => ({
  ...estado,
  envios: [...estado.envios.slice(0, -1), envio],
});

const sitioDe = (metodo: Metodo): Sitio => {
  switch (metodo) {
    case 'object/nombre':
      return 'object';
    case 'vehiculo/tarifa':
    case 'vehiculo/recibo':
      return 'vehiculo';
    case 'camion/tarifa':
      return 'camion';
    case 'frigorifico/tarifa':
      return 'frigorifico';
    case 'propio/tarifa':
      return 'propio';
  }
};

const EN_LA_CADENA = {
  clases: 'La clase',
  prototipos: 'El objeto del que se hereda',
} as const;

const SUELTA = { padre: null, partes: [], relaciones: [] };

const comoSeDice = (resultado: Resultado | null): string => {
  if (resultado === null) return 'todavía nada';
  if (resultado.tipo === 'da') return String(resultado.valor);
  return resultado.tipo === 'no-acaba' ? 'no acaba nunca' : `no entiende \`${resultado.mensaje}\``;
};

function examinarSitio(estado: Estado, sitio: Sitio): PiezaViva {
  const { manera, escritos, pide, receptor } = estado;
  const suyos = escritos.filter((uno) => sitioDe(uno) === sitio);
  const miradas = estado.miradas.filter((una) => una.sitio === sitio).length;
  const padre = encima(sitio, receptor);
  const metodos = suyos.map(
    (uno) => `\`${uno.slice(uno.indexOf('/') + 1)}\` da \`${comoTexto(cuerpoDe(uno, pide))}\``,
  );
  return {
    ...SUELTA,
    id: `cadena/${sitio}`,
    padre: 'cadena',
    nombre: sitio === 'propio' ? 'El propio objeto' : `${EN_LA_CADENA[manera]}: ${NOMBRE[manera][sitio]}`,
    valor: `${metodos.length === 0 ? 'ningún método' : metodos.join(', ')}. Se ha mirado ${miradas === 1 ? 'una vez' : `${miradas} veces`}`,
    explicacion:
      sitio === 'object'
        ? 'Es lo último que se mira. Encima no hay nada.'
        : 'Si el mensaje no está aquí, se busca en lo de encima.',
    relaciones:
      padre === null
        ? []
        : [{ tipo: 'precede', hacia: `cadena/${padre}`, explicacion: 'Se mira después, si hace falta.' }],
  };
}

function examinar(estado: Estado, id: string): PiezaViva | null {
  const { manera, receptor, mensaje, envios, miradas, resultado, vuelve } = estado;
  const cadena = cadenaDe(receptor, manera);
  const sitio = cadena.find((uno) => id === `cadena/${uno}`);
  if (sitio !== undefined) return examinarSitio(estado, sitio);
  switch (id) {
    case 'receptor':
      return {
        ...SUELTA,
        id,
        nombre: 'Quien recibe el mensaje',
        ingles: 'receiver',
        valor: `${QUIEN[receptor]}, y le ha llegado \`${mensaje}\``,
        explicacion:
          manera === 'clases'
            ? 'Guarda sus datos y sabe cuál es su clase. Los métodos no están en él.'
            : 'Guarda sus datos, puede tener métodos propios y sabe de qué objeto hereda.',
        relaciones: [
          {
            tipo: 'apunta',
            hacia: `cadena/${principio(receptor, manera)}`,
            explicacion: 'Aquí empieza la búsqueda.',
          },
        ],
      };
    case 'cadena':
      return {
        ...SUELTA,
        id,
        nombre: 'La cadena en la que se busca',
        valor: `${cadena.length} sitios`,
        explicacion: 'Se recorre de abajo arriba, y se para en el primero que tenga el método.',
        partes: cadena.map((uno) => `cadena/${uno}`),
      };
    case 'envios':
      return {
        ...SUELTA,
        id,
        nombre: 'Los mensajes sin contestar',
        valor:
          envios.length === 0
            ? 'ninguno'
            : `${envios.map((uno) => `\`${uno.mensaje}\``).join(', ')}${vuelve === null ? '' : `. Ha vuelto ${vuelve}`}`,
        explicacion:
          'Un método puede mandar otro mensaje, y espera a que le contesten. El último es el que toca.',
      };
    case 'miradas':
      return {
        ...SUELTA,
        id,
        nombre: 'Los sitios que se han mirado',
        valor: String(miradas.length),
        explicacion: 'Es lo que cuesta encontrar los métodos. Se repite en cada mensaje.',
      };
    case 'resultado':
      return {
        ...SUELTA,
        id,
        nombre: 'Lo que contesta',
        valor: comoSeDice(resultado),
        explicacion: 'Quien ha mandado el mensaje solo ve esto.',
      };
    default:
      return null;
  }
}

const RAICES = ['receptor', 'cadena', 'envios', 'miradas', 'resultado'] as const;

const cambiadas = (antes: Estado, ahora: Estado): readonly IdPieza[] =>
  RAICES.flatMap((id): readonly IdPieza[] => [id, ...(examinar(ahora, id)?.partes ?? [])]).filter((id) =>
    haCambiado(examinar(antes, id), examinar(ahora, id)),
  );

function mirar(estado: Estado, envio: Envio): Transicion<Estado, Suceso> {
  const { mensaje, aqui } = envio;
  const { escritos, manera, receptor } = estado;
  const metodo = metodoEn(aqui, mensaje, escritos);
  const arriba = encima(aqui, receptor);
  const mirado = { ...estado, miradas: [...estado.miradas, { sitio: aqui, mensaje, esta: metodo !== null }] };
  const siguiente: Estado =
    metodo !== null
      ? conElUltimo(mirado, { ...envio, metodo })
      : arriba === null
        ? { ...mirado, envios: [], resultado: { tipo: 'no-lo-entiende', mensaje } }
        : conElUltimo(mirado, { ...envio, aqui: arriba });
  return {
    estado: siguiente,
    sucesos: [
      {
        tipo: 'mira',
        mensaje,
        donde: NOMBRE[manera][aqui],
        esta: metodo !== null,
        luego: metodo === null && arriba !== null ? NOMBRE[manera][arriba] : null,
        piezas: cambiadas(estado, siguiente),
      },
    ],
  };
}

function contestar(estado: Estado, valor: number | string): Estado {
  const envios = estado.envios.slice(0, -1);
  return envios.length === 0
    ? { ...estado, envios, vuelve: null, resultado: { tipo: 'da', valor } }
    : { ...estado, envios, vuelve: valor };
}

function ejecutar(estado: Estado, metodo: Metodo): Transicion<Estado, Suceso> {
  const { receptor, manera, pide } = estado;
  const cuerpo = cuerpoDe(metodo, pide);
  if (cuerpo.tipo === 'da') {
    const siguiente = contestar(estado, cuerpo.valor);
    return {
      estado: siguiente,
      sucesos: [{ tipo: 'ejecuta', cuerpo, empieza: null, piezas: cambiadas(estado, siguiente) }],
    };
  }
  if (estado.envios.length >= MAXIMO) {
    const siguiente: Estado = { ...estado, envios: [], resultado: { tipo: 'no-acaba' } };
    return { estado: siguiente, sucesos: [{ tipo: 'no-acaba', piezas: cambiadas(estado, siguiente) }] };
  }
  const deArriba = encima(sitioDe(metodo), receptor);
  const aqui = cuerpo.a === 'super' && deArriba !== null ? deArriba : principio(receptor, manera);
  const siguiente = {
    ...estado,
    envios: [...estado.envios, { mensaje: cuerpo.mensaje, aqui, metodo: null }],
  };
  return {
    estado: siguiente,
    sucesos: [
      { tipo: 'ejecuta', cuerpo, empieza: NOMBRE[manera][aqui], piezas: cambiadas(estado, siguiente) },
    ],
  };
}

function seguir(estado: Estado): Transicion<Estado, Suceso> {
  const envio = ultimo(estado);
  if (envio === null) return { estado, sucesos: [{ tipo: 'ya-esta' }] };
  if (envio.metodo === null) return mirar(estado, envio);
  if (estado.vuelve === null) return ejecutar(estado, envio.metodo);
  const cuerpo = cuerpoDe(envio.metodo, estado.pide);
  const mas = cuerpo.tipo === 'pide' ? cuerpo.mas : 0;
  const valor = typeof estado.vuelve === 'number' ? estado.vuelve + mas : estado.vuelve;
  const siguiente = contestar(estado, valor);
  return {
    estado: siguiente,
    sucesos: [{ tipo: 'contesta', mas, valor, piezas: cambiadas(estado, siguiente) }],
  };
}

function volverAEmpezar(estado: Estado, nueva: Partial<Configuracion>): Transicion<Estado, Suceso> {
  const siguiente = empezar({ ...estado, ...nueva });
  return {
    estado: siguiente,
    sucesos: [{ tipo: 'vuelve-a-empezar', piezas: cambiadas(estado, siguiente) }],
  };
}

export const motor: Motor<Configuracion, Estado, Accion, Suceso> = {
  id: 'ins-mensaje-y-busqueda-de-metodo',
  iniciar: empezar,
  reducir: (estado, accion) => {
    switch (accion.tipo) {
      case 'sigue':
        return seguir(estado);
      case 'manda':
        return volverAEmpezar(estado, { receptor: accion.receptor, mensaje: accion.mensaje });
      case 'cambia-la-manera':
        return volverAEmpezar(estado, { manera: accion.manera });
      case 'cambia-a-quien-pide':
        return volverAEmpezar(estado, { pide: accion.pide });
      case 'escribe-o-borra':
        return volverAEmpezar(estado, {
          escritos: estado.escritos.includes(accion.metodo)
            ? estado.escritos.filter((uno) => uno !== accion.metodo)
            : [...estado.escritos, accion.metodo],
        });
    }
  },
  siguiente: (estado) => (estado.resultado === null ? { tipo: 'sigue' } : null),
  describir: (accion, estado) => {
    switch (accion.tipo) {
      case 'manda':
        return `Manda \`${accion.mensaje}\` a ${QUIEN[accion.receptor]}`;
      case 'cambia-la-manera':
        return accion.manera === 'clases' ? 'Busca en las clases' : 'Busca en los propios objetos';
      case 'cambia-a-quien-pide':
        return `El frigorífico pide la tarifa a \`${accion.pide}\``;
      case 'escribe-o-borra':
        return `${estado.escritos.includes(accion.metodo) ? 'Borra' : 'Escribe'} \`${accion.metodo.slice(accion.metodo.indexOf('/') + 1)}\` en ${NOMBRE[estado.manera][sitioDe(accion.metodo)]}`;
      case 'sigue': {
        const envio = ultimo(estado);
        if (envio === null) return 'El mensaje ya está contestado';
        if (envio.metodo === null)
          return `Mira si está \`${envio.mensaje}\` en ${NOMBRE[estado.manera][envio.aqui]}`;
        return estado.vuelve === null ? `Ejecuta \`${envio.mensaje}\`` : `Acaba \`${envio.mensaje}\``;
      }
    }
  },
  narrar: (suceso) => {
    switch (suceso.tipo) {
      case 'mira': {
        const { mensaje, donde, esta, luego, piezas } = suceso;
        return {
          texto: esta
            ? `\`${mensaje}\` está en ${donde}.`
            : luego === null
              ? `\`${mensaje}\` tampoco está en ${donde}, y encima no hay nada. El mensaje no se entiende.`
              : `\`${mensaje}\` no está en ${donde}. Se mira en ${luego}.`,
          piezas,
        };
      }
      case 'ejecuta': {
        const { cuerpo, empieza, piezas } = suceso;
        return {
          texto:
            cuerpo.tipo === 'da'
              ? `El método da ${cuerpo.valor}.`
              : `El método pide \`${cuerpo.mensaje}\` a \`${cuerpo.a}\`. ${
                  cuerpo.a === 'self'
                    ? `Es el mismo objeto, y la búsqueda empieza otra vez en ${empieza ?? ''}.`
                    : `También es el mismo objeto, pero se empieza a buscar en ${empieza ?? ''}, encima de donde está escrito esto.`
                }`,
          piezas,
        };
      }
      case 'no-acaba':
        return {
          texto: `Van ${MAXIMO} mensajes sin contestar, todos iguales. El método se llama a sí mismo y no acabará nunca.`,
          piezas: suceso.piezas,
        };
      case 'contesta':
        return {
          texto:
            suceso.mas === 0
              ? `Contesta lo que le ha llegado, ${suceso.valor}.`
              : `Le suma ${suceso.mas} a lo que le ha llegado y contesta ${suceso.valor}.`,
          piezas: suceso.piezas,
        };
      case 'vuelve-a-empezar':
        return { texto: 'El mensaje se manda otra vez.', piezas: suceso.piezas };
      case 'ya-esta':
        return { texto: 'El mensaje ya está contestado.' };
    }
  },
  piezas: () => RAICES,
  examinar,
  invariantes: [
    {
      nombre: 'se ejecuta el primer método de la cadena que atiende el mensaje',
      seCumple: ({ envios, escritos }) =>
        envios.every(
          ({ metodo, aqui, mensaje }) => metodo === null || metodo === metodoEn(aqui, mensaje, escritos),
        ),
    },
    {
      nombre: 'mientras no hay resultado queda algún mensaje sin contestar',
      seCumple: ({ envios, resultado }) => (resultado === null) === envios.length > 0,
    },
  ],
};
