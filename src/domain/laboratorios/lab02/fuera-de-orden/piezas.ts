/** Las piezas de la mesa `fuera-de-orden`: qué es cada cosa, cuánto vale y de quién depende. */
import type { Cifra } from '../../../anatomia/anatomia.ts';
import type { PiezaViva, RelacionViva } from '../../nucleo/motor.ts';
import { escritor } from '../../../texto/numeros.ts';
import { conjuntosDe } from '../comun/cache.ts';
import type { Registro } from '../comun/riscv/instrucciones.ts';
import { palabraEn } from '../comun/riscv/memoria.ts';
import { aNumero } from '../comun/riscv/semantica.ts';
import { contar, hexadecimal, listar } from '../comun/textos.ts';
import {
  capacidadDelFrente,
  efectoDe,
  estaEnElBufer,
  idDeFisico,
  idDeInstruccion,
  idDeLinea,
  idDePalabra,
  idDelNombre,
  mirarLaCola,
  ocupacionDe,
  pendientesDe,
} from './nucleo.ts';
import { motivoDelAtasco, nombreDeFisico, nombreDeRegistro } from './relato.ts';
import type { Atasco, EnVuelo, EstadoDeNucleo, Fuente, Salida } from './tipos.ts';

const SIN_CACHE = [
  'frente',
  'mapa',
  'fisicos',
  'estaciones',
  'puertos',
  'bufer',
  'cola',
  'memoria',
  'cuentas',
  'salida',
] as const;

/** Las piezas de primer nivel, del principio al final del camino de una instrucción. */
export const raices = ({ cache }: EstadoDeNucleo): readonly string[] =>
  cache === null ? SIN_CACHE : [...SIN_CACHE.slice(0, 7), 'cache', ...SIN_CACHE.slice(7)];

const valorEn = (banco: Registro['banco'], valor: number): string =>
  banco === 'x' ? String(valor) : `${String(aNumero(valor))} (${hexadecimal(valor)})`;

const sencilla = (
  id: string,
  padre: string | null,
  nombre: string,
  valor: string,
  explicacion: string,
): PiezaViva => ({ id, padre, nombre, valor, explicacion, partes: [], relaciones: [] });

// ---------------------------------------------------------------------------------------------------
// Las instrucciones

/** Lo que retiene en las estaciones a una instrucción renombrada, y a quién espera. */
function espera(
  estado: EstadoDeNucleo,
  una: EnVuelo,
): { readonly valor: string; readonly relaciones: readonly RelacionViva[] } {
  const { enVuelo, fisicos, configuracion, ciclo } = estado;
  const pendientes = pendientesDe(una, fisicos);
  if (pendientes.length > 0) {
    const nombres = [...new Set(pendientes.map(({ registro }) => `\`${nombreDeRegistro(registro)}\``))];
    return {
      valor: `${nombres.length === 1 ? 'Le falta' : 'Le faltan'} ${listar(nombres)}`,
      relaciones: [...new Map(pendientes.map((fuente) => [idDeFisico(fuente), fuente])).values()].flatMap(
        (fuente) => {
          const productora = quienCalcula(estado, fuente);
          return productora === null
            ? []
            : [
                {
                  tipo: 'espera' as const,
                  hacia: idDeInstruccion(productora),
                  explicacion: `Necesita \`${nombreDeRegistro(fuente.registro)}\`, que \`${productora.texto}\` dejará en ${nombreDeFisico(fuente)}.`,
                },
              ];
        },
      ),
    };
  }
  const anteriores = enVuelo.filter(({ id }) => id < una.id);
  if (una.clase === 'carga') {
    const efecto = efectoDe(estado, una);
    const cola = efecto.tipo === 'carga' ? mirarLaCola(anteriores, efecto) : null;
    if (cola?.tipo === 'espera') {
      const { quien } = cola;
      const sinDireccion = quien.fase !== 'terminada';
      return {
        valor: 'Espera a un almacenamiento',
        relaciones: [
          {
            tipo: 'espera',
            hacia: idDeInstruccion(quien),
            explicacion: sinDireccion
              ? `\`${quien.texto}\` aún no ha calculado dónde va a escribir, y podría ser justo aquí.`
              : `\`${quien.texto}\` va a escribir solo una parte de lo que se quiere leer. Hay que esperar a que esté en la memoria.`,
          },
        ],
      };
    }
  }
  if (una.renombrada === ciclo) return { valor: 'Acaba de llegar', relaciones: [] };
  const delante = anteriores.find(({ fase }) => fase === 'esperando');
  if (configuracion.enOrden && delante !== undefined)
    return {
      valor: 'Tiene sus datos y espera su turno',
      relaciones: [
        {
          tipo: 'espera',
          hacia: idDeInstruccion(delante),
          explicacion: `En este núcleo nadie empieza antes que una más vieja, y \`${delante.texto}\` no ha empezado.`,
        },
      ],
    };
  return { valor: 'Tiene sus datos y espera un puerto', relaciones: [] };
}

const quienCalcula = ({ enVuelo }: EstadoDeNucleo, fuente: Fuente): EnVuelo | null =>
  enVuelo.find(({ destino }) => destino !== null && idDeFisico(destino) === idDeFisico(fuente)) ?? null;

const partesDeInstruccion = (una: EnVuelo): readonly string[] => {
  const propia = idDeInstruccion(una);
  const [a, b] = una.fuentes;
  return [
    ...(a === null ? [] : [`${propia}/a`]),
    ...(b === null ? [] : [`${propia}/b`]),
    ...(una.destino === null ? [] : [`${propia}/destino`]),
  ];
};

function dondeEsta(estado: EstadoDeNucleo, una: EnVuelo): Pick<PiezaViva, 'padre' | 'valor' | 'relaciones'> {
  switch (una.fase) {
    case 'buscada':
      return { padre: 'frente', valor: `Buscada en el ciclo ${String(una.buscada)}`, relaciones: [] };
    case 'esperando':
      return { padre: 'estaciones', ...espera(estado, una) };
    case 'ejecutando':
      return {
        padre: `puerto-${String(una.puerto)}`,
        valor: `En marcha hasta el ciclo ${String(una.acaba)}`,
        relaciones: [],
      };
    case 'terminada':
      return {
        padre: `rob-${String(una.id)}`,
        valor:
          una.parada === null ? 'Terminada, sin retirar' : 'Ha fallado, y no se sabrá hasta que se retire',
        relaciones: [],
      };
  }
}

const cuando = ({ buscada, renombrada, empieza, acaba }: EnVuelo | Salida, verbo: string): string =>
  [
    `Se buscó en el ciclo ${String(buscada)}`,
    ...(renombrada === null ? [] : [`se renombró en el ${String(renombrada)}`]),
    ...(empieza === null || acaba === null
      ? []
      : [
          empieza === acaba
            ? `${verbo} en el ${String(empieza)}`
            : `${verbo} del ${String(empieza)} al ${String(acaba)}`,
        ]),
  ].join(', ');

function piezaDeInstruccion(estado: EstadoDeNucleo, id: number): PiezaViva | null {
  const una = estado.enVuelo.find((cual) => cual.id === id);
  if (una === undefined) return piezaDeSalida(estado, id);
  return {
    id: idDeInstruccion(una),
    nombre: `Instrucción ${String(id)}, ${una.texto}`,
    ...dondeEsta(estado, una),
    explicacion: `Está en la dirección ${hexadecimal(una.pc)} y fue la número ${String(id)} en entrar. ${cuando(una, 'se ejecuta')}.`,
    partes: partesDeInstruccion(una),
  };
}

function piezaDeSalida({ salidas }: EstadoDeNucleo, id: number): PiezaViva | null {
  const una = salidas.find((cual) => cual.id === id);
  if (una === undefined) return null;
  const { como, sale, texto, renombrada } = una;
  const ciclo = String(sale);
  const nombres =
    renombrada === null ? '' : ', y los nombres de los registros han vuelto a estar como antes de ella';
  const [valor, final] = {
    retirada: [`Retirada en el ciclo ${ciclo}`, `se retiró en el ${ciclo}.`],
    'tirada-por-salto': [
      `Tirada en el ciclo ${ciclo}`,
      `se tiró en el ${ciclo}. Iba por un camino que el programa no siguió${nombres}.`,
    ],
    'tirada-por-fallo': [
      `Tirada en el ciclo ${ciclo}`,
      `se tiró en el ${ciclo}. Iba detrás de la instrucción que detuvo el programa${nombres}.`,
    ],
    detenida: [`Detenida en el ciclo ${ciclo}`, `en el ${ciclo}, al ir a retirarse, detuvo el programa.`],
  }[como];
  return sencilla(
    idDeInstruccion(una),
    'salida',
    `Instrucción ${String(id)}, ${texto}`,
    valor ?? '',
    `${cuando(una, 'se ejecutó')} y ${final ?? ''}`,
  );
}

function piezaDeOperando(estado: EstadoDeNucleo, id: number, parte: string): PiezaViva | null {
  const una = estado.enVuelo.find((cual) => cual.id === id);
  if (una === undefined) return null;
  const propia = `${idDeInstruccion(una)}/${parte}`;
  if (!partesDeInstruccion(una).includes(propia)) return null;
  if (parte === 'destino') return piezaDelDestino(una, propia);
  const fuente = una.fuentes[parte === 'a' ? 0 : 1];
  if (fuente === null) return null;
  const nombre = nombreDeRegistro(fuente.registro);
  const fisico = nombreDeFisico(fuente);
  const { valor, listo } = estado.fisicos[fuente.registro.banco][fuente.fisico] ?? { valor: 0, listo: true };
  return {
    id: propia,
    padre: idDeInstruccion(una),
    nombre: `Operando ${nombre} de la instrucción ${String(id)}`,
    valor: listo ? `${fisico} = ${valorEn(fuente.registro.banco, valor)}` : `${fisico}, sin calcular`,
    explicacion: `Cuando se renombró, \`${nombre}\` era ${fisico}. Aunque después el nombre pase a otro registro, esta instrucción leerá ${fisico}.`,
    partes: [],
    relaciones: [
      { tipo: 'necesita', hacia: idDeFisico(fuente), explicacion: `De ahí saca el valor de \`${nombre}\`.` },
    ],
  };
}

function piezaDelDestino({ destino, id, texto }: EnVuelo, propia: string): PiezaViva | null {
  if (destino === null) return null;
  const nombre = nombreDeRegistro(destino.registro);
  const [nuevo, viejo] = [nombreDeFisico(destino), nombreDeFisico({ ...destino, fisico: destino.anterior })];
  return {
    id: propia,
    padre: `inst-${String(id)}`,
    nombre: `Destino de la instrucción ${String(id)}`,
    valor: `${nuevo} para \`${nombre}\``,
    explicacion: `\`${texto}\` escribe en ${nuevo}. Antes de ella \`${nombre}\` era ${viejo}, que se guarda por si hay que volver atrás y se libera cuando se retire.`,
    partes: [],
    relaciones: [
      { tipo: 'controla', hacia: idDeFisico(destino), explicacion: 'Es la única que escribe en él.' },
    ],
  };
}

// ---------------------------------------------------------------------------------------------------
// La entrada y el mapa

/** La pieza que está llena cuando algo no entra. */
const QUIEN_LO_IMPIDE = {
  bufer: 'bufer',
  estaciones: 'estaciones',
  cargas: 'cola',
  almacenamientos: 'cola',
  fisicos: 'fisicos',
  'nombre-ocupado': 'fisicos',
} as const satisfies Readonly<Record<Atasco, string>>;

function piezaDelFrente(estado: EstadoDeNucleo): PiezaViva {
  const { enVuelo, configuracion, pc, atasco, parada } = estado;
  const dentro = enVuelo.filter(({ fase }) => fase === 'buscada');
  const [cabeza] = enVuelo;
  const caben = capacidadDelFrente(configuracion);
  const sigue =
    parada !== null
      ? 'Ya no busca nada.'
      : pc === null
        ? 'La búsqueda está parada hasta que un salto diga adónde va.'
        : `La siguiente que se busca está en ${hexadecimal(pc)}.`;
  return {
    id: 'frente',
    padre: null,
    nombre: 'La entrada',
    ingles: 'front end',
    valor: `${String(dentro.length)} de ${contar(caben, 'instrucción', 'instrucciones')}`,
    explicacion: `Aquí las instrucciones llegan en el orden del programa, hasta ${String(configuracion.busca ?? configuracion.anchura)} por ciclo. ${sigue}`,
    partes: dentro.map(idDeInstruccion),
    relaciones:
      atasco === null || cabeza === undefined
        ? []
        : [
            {
              tipo: 'espera',
              hacia: QUIEN_LO_IMPIDE[atasco.causa],
              explicacion: `La primera no puede pasar: ${motivoDelAtasco(atasco, cabeza)}.`,
            },
          ],
  };
}

function piezaDelMapa({ registros, configuracion }: EstadoDeNucleo): PiezaViva {
  return {
    id: 'mapa',
    padre: null,
    nombre: 'La tabla de renombrado',
    ingles: 'register alias table',
    termino: 'renombrado-de-registros',
    valor: contar(registros.length, 'nombre', 'nombres'),
    explicacion: configuracion.renombrado
      ? 'Dice en qué registro físico está ahora cada nombre del programa. Cada vez que una instrucción escribe en un nombre, se le da un registro nuevo.'
      : 'En este núcleo un nombre solo puede tener un valor pendiente: quien quiera escribir en él espera a que nadie necesite el anterior.',
    partes: registros.map(idDelNombre),
    relaciones: [
      { tipo: 'apunta', hacia: 'fisicos', explicacion: 'Cada nombre lleva a uno de los registros físicos.' },
    ],
  };
}

function piezaDelNombre(estado: EstadoDeNucleo, id: string): PiezaViva | null {
  const registro = estado.registros.find((cual) => idDelNombre(cual) === id);
  if (registro === undefined) return null;
  const { banco, numero } = registro;
  const [ahora = 0, retirado = 0] = [estado.mapa[banco][numero], estado.mapaRetirado[banco][numero]];
  const fuente = { registro, fisico: ahora };
  const fisico = nombreDeFisico(fuente);
  const nombre = nombreDeRegistro(registro);
  const deVuelta = nombreDeFisico({ registro, fisico: retirado });
  return {
    id,
    padre: 'mapa',
    nombre: `Nombre ${nombre}`,
    valor: fisico,
    termino: 'registro-arquitectonico',
    explicacion:
      ahora === retirado
        ? `Quien lea \`${nombre}\` a partir de ahora leerá ${fisico}. Ninguna de las que ya se han renombrado lo cambia.`
        : `Quien lea \`${nombre}\` a partir de ahora leerá ${fisico}. Para el programa, contando solo lo retirado, \`${nombre}\` sigue siendo ${deVuelta}.`,
    partes: [],
    relaciones: [
      { tipo: 'apunta', hacia: idDeFisico(fuente), explicacion: `\`${nombre}\` es ahora ${fisico}.` },
    ],
  };
}

// ---------------------------------------------------------------------------------------------------
// Los registros físicos

/** Los que tienen algo que contar: los de los nombres del programa y los que esperan a liberarse. */
function fisicosALaVista(estado: EstadoDeNucleo): readonly Fuente[] {
  const { registros, mapa, mapaRetirado, enVuelo } = estado;
  const todos = [
    ...registros.flatMap((registro) => {
      const { banco, numero } = registro;
      return [mapa[banco][numero], mapaRetirado[banco][numero]].flatMap((fisico) =>
        fisico === undefined ? [] : [{ registro, fisico }],
      );
    }),
    ...enVuelo.flatMap(({ destino }) =>
      destino === null
        ? []
        : [
            { registro: destino.registro, fisico: destino.fisico },
            { registro: destino.registro, fisico: destino.anterior },
          ],
    ),
  ];
  return [...new Map(todos.map((fuente) => [idDeFisico(fuente), fuente])).values()].toSorted((a, b) =>
    a.registro.banco === b.registro.banco ? a.fisico - b.fisico : a.registro.banco === 'x' ? -1 : 1,
  );
}

const bancosUsados = ({ registros }: EstadoDeNucleo): readonly Registro['banco'][] =>
  (['x', 'f'] as const).filter((banco) => registros.some((registro) => registro.banco === banco));

function piezaDeLosFisicos(estado: EstadoDeNucleo): PiezaViva {
  const libres = bancosUsados(estado);
  const vivos = fisicosALaVista(estado);
  return {
    id: 'fisicos',
    padre: null,
    nombre: 'Los registros físicos',
    ingles: 'physical register file',
    termino: 'registro-fisico',
    valor: `${String(vivos.length)} a la vista`,
    explicacion: estado.configuracion.renombrado
      ? 'Aquí están los valores de verdad. Hay más que nombres, para que un mismo nombre pueda tener varios valores a la vez, uno por cada instrucción que lo ha escrito.'
      : 'Aquí están los valores de verdad. En este núcleo un nombre solo tiene un valor en uso. El que tenía antes se guarda por si hay que volver atrás.',
    partes: [...vivos.map(idDeFisico), ...libres.map((banco) => `libres-${banco}`)],
    relaciones: [],
  };
}

/** El nombre que ese registro físico tiene, tuvo o tendrá para las instrucciones que siguen dentro. */
function nombreQueLleva(
  { registros, mapa, mapaRetirado, enVuelo }: EstadoDeNucleo,
  banco: Registro['banco'],
  fisico: number,
): Registro | undefined {
  const esSuyo = (registro: Registro, ...suyos: readonly (number | undefined)[]): boolean =>
    registro.banco === banco && suyos.includes(fisico);
  return (
    registros.find((cual) => esSuyo(cual, mapa[banco][cual.numero], mapaRetirado[banco][cual.numero])) ??
    enVuelo.find(
      ({ destino }) => destino !== null && esSuyo(destino.registro, destino.fisico, destino.anterior),
    )?.destino?.registro
  );
}

function piezaDelFisico(estado: EstadoDeNucleo, banco: Registro['banco'], fisico: number): PiezaViva | null {
  const registro = nombreQueLleva(estado, banco, fisico);
  if (registro === undefined) return null;
  const fuente = { registro, fisico };
  const id = idDeFisico(fuente);
  const { valor, listo } = estado.fisicos[banco][fuente.fisico] ?? { valor: 0, listo: true };
  const nombre = nombreDeRegistro(fuente.registro);
  const productora = quienCalcula(estado, fuente);
  const deNadie = estado.mapa[banco][fuente.registro.numero] !== fuente.fisico;
  const lectoras = estado.enVuelo.filter(
    ({ fase, fuentes }) =>
      (fase === 'buscada' || fase === 'esperando') &&
      fuentes.some((otra) => otra !== null && idDeFisico(otra) === id),
  );
  const papel = deNadie
    ? `Fue \`${nombre}\` y ya no lo es, pero se conserva: todavía puede hacer falta para volver atrás.`
    : `Es \`${nombre}\` para las instrucciones que entren a partir de ahora.`;
  const esperan =
    lectoras.length === 0
      ? ''
      : ` ${contar(lectoras.length, 'instrucción lo tiene que leer', 'instrucciones lo tienen que leer')}.`;
  return {
    id,
    padre: 'fisicos',
    nombre: `Registro ${nombreDeFisico(fuente)}`,
    termino: 'registro-fisico',
    valor: listo ? valorEn(banco, valor) : 'Sin calcular',
    explicacion: `${papel}${esperan}`,
    partes: [],
    relaciones:
      productora === null || listo
        ? []
        : [
            {
              tipo: 'espera',
              hacia: idDeInstruccion(productora),
              explicacion: `\`${productora.texto}\` lo escribirá si llega a terminar.`,
            },
          ],
  };
}

function piezaDeLibres(estado: EstadoDeNucleo, id: string): PiezaViva | null {
  const banco = bancosUsados(estado).find((cual) => id === `libres-${cual}`);
  if (banco === undefined) return null;
  const libres = estado.libres[banco];
  const [siguiente] = libres;
  return sencilla(
    id,
    'fisicos',
    banco === 'x' ? 'Los enteros libres' : 'Los de coma flotante libres',
    contar(libres.length, 'registro', 'registros'),
    siguiente === undefined
      ? 'No queda ninguno. La próxima instrucción que escriba un registro tendrá que esperar a que se retire otra.'
      : `El próximo que se dará es ${nombreDeFisico({ registro: { banco, numero: 0 }, fisico: siguiente })}. Un registro vuelve aquí cuando se retira la instrucción que le quitó el nombre.`,
  );
}

// ---------------------------------------------------------------------------------------------------
// Las estaciones, los puertos y el búfer

function piezaDeLasEstaciones({ enVuelo, configuracion }: EstadoDeNucleo): PiezaViva {
  const { estaciones } = ocupacionDe(enVuelo);
  const caben = configuracion.estaciones;
  return {
    id: 'estaciones',
    padre: null,
    nombre: 'Las estaciones de reserva',
    ingles: 'reservation stations',
    termino: 'estacion-de-reserva',
    valor: `${String(estaciones.x + estaciones.f)} de ${String(caben.x + caben.f)}`,
    explicacion: configuracion.enOrden
      ? 'Las instrucciones esperan aquí, y en este núcleo solo puede empezar la más vieja.'
      : 'Las instrucciones esperan aquí a que alguien calcule lo que les falta. En cuanto una lo tiene todo puede empezar, aunque haya otras más viejas esperando.',
    cifras: [
      { nombre: 'Sitios para enteros y memoria', valor: String(caben.x), categoria: 'ilustracion' },
      { nombre: 'Sitios para coma flotante', valor: String(caben.f), categoria: 'ilustracion' },
    ],
    partes: enVuelo.filter(({ fase }) => fase === 'esperando').map(idDeInstruccion),
    relaciones: [],
  };
}

const NOMBRE_DE_CLASE = {
  entera: 'sumas y comparaciones',
  desplazamiento: 'desplazamientos',
  multiplicacion: 'multiplicaciones',
  division: 'divisiones',
  carga: 'cargas',
  almacenamiento: 'almacenamientos',
  bifurcacion: 'saltos condicionales',
  salto: 'saltos',
  'flotante-suma': 'sumas de coma flotante',
  'flotante-producto': 'productos de coma flotante',
  'flotante-division': 'divisiones de coma flotante',
  'flotante-sencilla': 'copias y comparaciones de coma flotante',
} as const;

function piezaDeLosPuertos({ configuracion, enVuelo }: EstadoDeNucleo): PiezaViva {
  const enMarcha = enVuelo.filter(({ fase }) => fase === 'ejecutando').length;
  return {
    id: 'puertos',
    padre: null,
    nombre: 'Los puertos de ejecución',
    ingles: 'execution ports',
    termino: 'puerto-de-ejecucion',
    valor: `${String(enMarcha)} en marcha`,
    explicacion:
      'Por cada puerto puede empezar una instrucción por ciclo. Algunas tardan varios ciclos en acabar y, mientras tanto, por el mismo puerto pueden ir empezando otras.',
    partes: configuracion.puertos.map((_, numero) => `puerto-${String(numero)}`),
    relaciones: [],
  };
}

function piezaDelPuerto(estado: EstadoDeNucleo, numero: number): PiezaViva | null {
  const puerto = estado.configuracion.puertos[numero];
  if (puerto === undefined) return null;
  const dentro = estado.enVuelo.filter((una) => una.fase === 'ejecutando' && una.puerto === numero);
  const cerrada = estado.ocupadas.find((una) => una.puerto === numero && una.hasta > estado.ciclo);
  const sirve = puerto.clases.map(
    (clase) =>
      `${NOMBRE_DE_CLASE[clase]} (${contar(estado.configuracion.latencias[clase], 'ciclo', 'ciclos')})`,
  );
  return {
    id: `puerto-${String(numero)}`,
    padre: 'puertos',
    nombre: `Puerto ${puerto.nombre}`,
    termino: 'puerto-de-ejecucion',
    valor:
      dentro.length === 0 ? 'Libre' : `${contar(dentro.length, 'instrucción', 'instrucciones')} en marcha`,
    explicacion: `Hace ${sirve.join(', ')}.${cerrada === undefined ? '' : ` No admite más ${NOMBRE_DE_CLASE[cerrada.clase]} hasta el ciclo ${String(cerrada.hasta + 1)}.`}`,
    partes: dentro.map(idDeInstruccion),
    relaciones: [],
  };
}

function piezaDelBufer({ enVuelo, configuracion }: EstadoDeNucleo): PiezaViva {
  const dentro = enVuelo.filter(estaEnElBufer);
  const [cabeza] = dentro;
  return {
    id: 'bufer',
    padre: null,
    nombre: 'El búfer de reordenación',
    ingles: 'reorder buffer',
    termino: 'bufer-de-reordenacion',
    valor: `${String(dentro.length)} de ${String(configuracion.bufer)}`,
    explicacion:
      cabeza === undefined
        ? 'Guarda las instrucciones en el orden del programa desde que se renombran hasta que se retiran. Ahora está vacío.'
        : `Guarda las instrucciones en el orden del programa. La primera en salir será \`${cabeza.texto}\`; aunque otras hayan terminado antes, tienen que esperarla.`,
    partes: dentro.map(({ id }) => `rob-${String(id)}`),
    relaciones: [],
  };
}

/** Lo que va a pasar con la más vieja, que es quien abre el paso a las demás. */
function queLeToca({ fase, parada }: EnVuelo): string {
  if (fase !== 'terminada') return 'Hasta que termine no se retira nadie.';
  return parada === null
    ? 'Se retirará en el próximo ciclo.'
    : 'En el próximo ciclo, al ir a retirarse, detendrá el programa.';
}

function piezaDelSitio({ enVuelo }: EstadoDeNucleo, id: number): PiezaViva | null {
  const dentro = enVuelo.filter(estaEnElBufer);
  const posicion = dentro.findIndex((cual) => cual.id === id);
  const una = dentro[posicion];
  if (una === undefined) return null;
  const { fase, texto } = una;
  const terminada = fase === 'terminada';
  const anterior = dentro.slice(0, posicion).find((otra) => otra.fase !== 'terminada');
  return {
    id: `rob-${String(id)}`,
    padre: 'bufer',
    nombre: `Sitio de la instrucción ${String(id)}`,
    valor: terminada ? 'Terminada' : fase === 'ejecutando' ? 'En marcha' : 'Esperando',
    explicacion:
      posicion === 0
        ? `\`${texto}\` es la más vieja. ${queLeToca(una)}`
        : `\`${texto}\` tiene ${contar(posicion, 'instrucción', 'instrucciones')} delante.`,
    partes: terminada ? [idDeInstruccion(una)] : [],
    relaciones:
      terminada && anterior !== undefined
        ? [
            {
              tipo: 'espera',
              hacia: `rob-${String(anterior.id)}`,
              explicacion: `No se puede retirar antes que \`${anterior.texto}\`.`,
            },
          ]
        : terminada
          ? []
          : [{ tipo: 'describe', hacia: idDeInstruccion(una), explicacion: 'Le guarda el turno.' }],
  };
}

// ---------------------------------------------------------------------------------------------------
// La memoria

const enLaCola = ({ enVuelo }: EstadoDeNucleo): readonly EnVuelo[] =>
  enVuelo.filter((una) => estaEnElBufer(una) && (una.clase === 'carga' || una.clase === 'almacenamiento'));

function piezaDeLaCola(estado: EstadoDeNucleo): PiezaViva {
  const { cargas, almacenamientos } = ocupacionDe(estado.enVuelo);
  const { configuracion } = estado;
  return {
    id: 'cola',
    padre: null,
    nombre: 'La cola de cargas y almacenamientos',
    ingles: 'load/store queue',
    termino: 'desambiguacion-de-memoria',
    valor: `${contar(cargas, 'carga', 'cargas')} y ${contar(almacenamientos, 'almacenamiento', 'almacenamientos')}`,
    explicacion:
      'Los accesos a la memoria se apuntan aquí en orden. Un almacenamiento guarda su valor hasta que se retira, y una carga mira primero si alguno de los anteriores tiene lo que busca.',
    cifras: [
      { nombre: 'Cargas que caben', valor: String(configuracion.cargas), categoria: 'ilustracion' },
      {
        nombre: 'Almacenamientos que caben',
        valor: String(configuracion.almacenamientos),
        categoria: 'ilustracion',
      },
    ],
    partes: enLaCola(estado).map(({ id }) => `cola-${String(id)}`),
    relaciones: [
      { tipo: 'protege', hacia: 'memoria', explicacion: 'Nada se escribe en ella hasta que es definitivo.' },
    ],
  };
}

function piezaDeAcceso(estado: EstadoDeNucleo, id: number): PiezaViva | null {
  const una = enLaCola(estado).find((cual) => cual.id === id);
  if (una === undefined) return null;
  const { efecto, clase, texto, traida, parada } = una;
  const esCarga = clase === 'carga';
  const relaciones: RelacionViva[] = [
    { tipo: 'describe', hacia: idDeInstruccion(una), explicacion: 'Guarda su dirección y su dato.' },
  ];
  const del = traida?.almacenamiento ?? null;
  if (del !== null && estado.enVuelo.some((otra) => otra.id === del))
    relaciones.push({
      tipo: 'copia',
      hacia: `cola-${String(del)}`,
      explicacion: 'Su dato ha salido de este almacenamiento, sin pasar por la memoria.',
    });
  return {
    id: `cola-${String(id)}`,
    padre: 'cola',
    nombre: `${esCarga ? 'Carga' : 'Almacenamiento'} de la instrucción ${String(id)}`,
    valor:
      efecto?.tipo === 'carga'
        ? `Lee ${hexadecimal(efecto.direccion)}`
        : efecto?.tipo === 'almacenamiento'
          ? `Escribirá ${String(efecto.valor)} en ${hexadecimal(efecto.direccion)}`
          : 'Sin dirección',
    explicacion:
      parada !== null
        ? `\`${texto}\` ha fallado. El programa se detendrá si le llega el turno de retirarse.`
        : efecto === null
          ? `\`${texto}\` aún no ha calculado su dirección.${esCarga ? '' : ' Las cargas que vienen detrás tienen que esperar a que lo haga.'}`
          : esCarga
            ? `\`${texto}\` ya ha pedido su dato.`
            : `\`${texto}\` ya tiene dirección y valor, pero no escribe en la memoria hasta que se retire.`,
    partes: [],
    relaciones,
  };
}

function lineasDelPrimerNivel({ cache, configuracion }: EstadoDeNucleo): readonly number[] {
  if (cache === null || configuracion.cache === null) return [];
  const conjuntos = conjuntosDe(configuracion.cache.niveles[0]);
  return cache.niveles[0].conjuntos
    .flatMap(({ vias }, conjunto) =>
      vias.flatMap((via) => (via === null ? [] : [via.etiqueta * conjuntos + conjunto])),
    )
    .toSorted((a, b) => a - b);
}

function piezaDeLaCache(estado: EstadoDeNucleo): PiezaViva | null {
  if (estado.cache === null || estado.configuracion.cache === null) return null;
  const [{ nombre, bytesPorLinea }] = estado.configuracion.cache.niveles;
  const lineas = lineasDelPrimerNivel(estado);
  return {
    id: 'cache',
    padre: null,
    nombre: 'La caché',
    valor: `${contar(lineas.length, 'línea', 'líneas')} en ${nombre}`,
    explicacion: `Copias de trozos de ${String(bytesPorLinea)} bytes de la memoria. Las cargas la cambian en cuanto se ejecutan, aunque luego se tiren.`,
    partes: lineas.map(idDeLinea),
    relaciones: [{ tipo: 'copia', hacia: 'memoria', explicacion: 'Cada línea es una copia de sus bytes.' }],
  };
}

function piezaDeLinea(estado: EstadoDeNucleo, id: string): PiezaViva | null {
  const linea = lineasDelPrimerNivel(estado).find((cual) => idDeLinea(cual) === id);
  const nivel = estado.configuracion.cache?.niveles[0];
  if (linea === undefined || nivel === undefined) return null;
  const inicio = linea * nivel.bytesPorLinea;
  const pedida = estado.pedidas.find((cual) => cual.linea === linea);
  const huella = estado.huellas.includes(linea);
  return sencilla(
    id,
    'cache',
    `Línea de ${hexadecimal(inicio)}`,
    pedida !== undefined && pedida.llega > estado.ciclo
      ? `De camino, llega en el ciclo ${String(pedida.llega)}`
      : huella
        ? 'La trajo una instrucción tirada'
        : 'Guardada',
    huella
      ? `Tiene los bytes de ${hexadecimal(inicio)} a ${hexadecimal(inicio + nivel.bytesPorLinea - 1)}. La pidió una instrucción que después se tiró. En los registros no queda nada de ella, y aquí sí: quien mida cuánto tarda en leer esta dirección notará que ya está.`
      : `Tiene los bytes de ${hexadecimal(inicio)} a ${hexadecimal(inicio + nivel.bytesPorLinea - 1)}.`,
  );
}

function piezaDeLaMemoria({ memoria, palabras }: EstadoDeNucleo): PiezaViva {
  return {
    id: 'memoria',
    padre: null,
    nombre: 'La memoria de datos',
    valor: `${String(memoria.bytes)} bytes desde 0x2000`,
    explicacion: 'Solo la cambian los almacenamientos que se retiran, y en el orden del programa.',
    partes: palabras.map(idDePalabra),
    relaciones: [],
  };
}

function piezaDePalabra({ palabras, memoria }: EstadoDeNucleo, id: string): PiezaViva | null {
  const direccion = palabras.find((cual) => idDePalabra(cual) === id);
  if (direccion === undefined) return null;
  const valor = palabraEn(memoria, direccion);
  return sencilla(
    id,
    'memoria',
    `Palabra ${hexadecimal(direccion)}`,
    String(valor),
    `Cuatro bytes desde la dirección ${hexadecimal(direccion)}. En hexadecimal, ${hexadecimal(valor)}.`,
  );
}

// ---------------------------------------------------------------------------------------------------
// Las cuentas y las que han salido

const conDosDecimales = escritor({ maximumFractionDigits: 2 });

function piezaDeCuentas({ ciclo, cuentas, configuracion }: EstadoDeNucleo): PiezaViva {
  const { retiradas, tiradas, fallos, adelantos, reenvios, fallosDeCache, masEnVuelo } = cuentas;
  const cifra = (nombre: string, valor: number): Cifra => ({
    nombre,
    valor: String(valor),
    categoria: 'ilustracion',
  });
  return {
    id: 'cuentas',
    padre: null,
    nombre: 'Las cuentas',
    termino: 'ipc',
    valor:
      ciclo === 0
        ? 'Sin empezar'
        : `${contar(retiradas, 'instrucción', 'instrucciones')} en ${contar(ciclo, 'ciclo', 'ciclos')}: ${conDosDecimales(retiradas / ciclo)} por ciclo`,
    explicacion: `Este núcleo puede renombrar hasta ${String(configuracion.anchura)} por ciclo. Lo que falta para llegar se ha perdido esperando${tiradas === 0 ? '' : ' o en instrucciones que se han tirado'}.`,
    cifras: [
      cifra('Instrucciones retiradas', retiradas),
      cifra('Las que han empezado antes que otra más vieja', adelantos),
      cifra('El búfer de reordenación más lleno', masEnVuelo),
      cifra('Saltos mal previstos', fallos),
      cifra('Instrucciones tiradas', tiradas),
      cifra('Cargas servidas desde la cola', reenvios),
      cifra('Cargas que no estaban en la caché', fallosDeCache),
    ],
    partes: [],
    relaciones: [],
  };
}

function piezaDeLaSalida({ salidas }: EstadoDeNucleo): PiezaViva {
  return {
    id: 'salida',
    padre: null,
    nombre: 'Las que ya han salido',
    termino: 'retiro',
    valor: contar(salidas.length, 'instrucción', 'instrucciones'),
    explicacion:
      'Las últimas que se han retirado o se han tirado, con los ciclos en los que hicieron cada cosa.',
    partes: salidas.map(idDeInstruccion),
    relaciones: [],
  };
}

/** Las que hay de cada clase, que se distinguen por su número, su registro o su dirección. */
function piezaPorSuNombre(estado: EstadoDeNucleo, id: string): PiezaViva | null {
  const fisico = /^fis-(x|f)-(0|[1-9]\d*)$/u.exec(id);
  if (fisico !== null) return piezaDelFisico(estado, fisico[1] === 'x' ? 'x' : 'f', Number(fisico[2]));
  const numerada = /^(inst|rob|cola|puerto)-(0|[1-9]\d*)(?:\/(a|b|destino))?$/u.exec(id);
  if (numerada === null)
    return (
      piezaDelNombre(estado, id) ??
      piezaDeLibres(estado, id) ??
      piezaDeLinea(estado, id) ??
      piezaDePalabra(estado, id)
    );
  const [, tipo, cifras, parte] = numerada;
  const numero = Number(cifras);
  if (tipo === 'inst')
    return parte === undefined ? piezaDeInstruccion(estado, numero) : piezaDeOperando(estado, numero, parte);
  if (parte !== undefined) return null;
  if (tipo === 'rob') return piezaDelSitio(estado, numero);
  return tipo === 'cola' ? piezaDeAcceso(estado, numero) : piezaDelPuerto(estado, numero);
}

export function examinar(estado: EstadoDeNucleo, id: string): PiezaViva | null {
  switch (id) {
    case 'frente':
      return piezaDelFrente(estado);
    case 'mapa':
      return piezaDelMapa(estado);
    case 'fisicos':
      return piezaDeLosFisicos(estado);
    case 'estaciones':
      return piezaDeLasEstaciones(estado);
    case 'puertos':
      return piezaDeLosPuertos(estado);
    case 'bufer':
      return piezaDelBufer(estado);
    case 'cola':
      return piezaDeLaCola(estado);
    case 'cache':
      return piezaDeLaCache(estado);
    case 'memoria':
      return piezaDeLaMemoria(estado);
    case 'cuentas':
      return piezaDeCuentas(estado);
    case 'salida':
      return piezaDeLaSalida(estado);
    default:
      return piezaPorSuNombre(estado, id);
  }
}
