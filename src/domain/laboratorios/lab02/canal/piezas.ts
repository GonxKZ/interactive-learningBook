/** Las piezas de la mesa `canal`: qué es cada cosa que se puede señalar, cuánto vale y de quién depende. */
import type { Cifra } from '../../../anatomia/anatomia.ts';
import type { PiezaViva, RelacionViva } from '../../nucleo/motor.ts';
import { escritor } from '../../../texto/numeros.ts';
import { bancosDe, claseDe, destinoDe } from '../comun/riscv/instrucciones.ts';
import type { Registro } from '../comun/riscv/instrucciones.ts';
import { aNumero } from '../comun/riscv/semantica.ts';
import { palabraEn } from '../comun/riscv/memoria.ts';
import { codigoDe, enLaEtapa, idDePalabra, idDeRegistro, rotuloDe } from './cauce.ts';
import { contar, hexadecimal } from '../comun/textos.ts';
import { NOMBRE_DE_CAUSA, SIGLA, SITIO_DEL_ATAJO, contarParada } from './relato.ts';
import { CAUSAS, ETAPAS } from './tipos.ts';
import type {
  Burbuja,
  ConfiguracionDeCanal,
  Entrada,
  EstadoDeCanal,
  Etapa,
  Fila,
  InstruccionEnVuelo,
} from './tipos.ts';

const conDosDecimales = escritor({ maximumFractionDigits: 2 });

export const PIEZAS = ['cauce', 'banco', 'memoria', 'burbujas', 'cuentas', 'salida'] as const;

const NOMBRE_DE_ETAPA: Readonly<Record<Etapa, readonly [string, string]>> = {
  if: ['IF, buscar la instrucción', 'instruction fetch'],
  id: ['ID, descodificar y leer registros', 'instruction decode'],
  ex: ['EX, operar', 'execute'],
  mem: ['MEM, leer o escribir la memoria', 'memory access'],
  wb: ['WB, escribir el registro', 'write back'],
};

const QUE_HACE: Readonly<Record<Exclude<Etapa, 'id' | 'mem'>, string>> = {
  if: 'Lee de la memoria la instrucción que dice el contador de programa y le suma 4 para la siguiente.',
  ex: 'La ALU suma, compara o calcula la dirección de una carga con los valores que le llegan.',
  wb: 'Escribe el resultado en su registro. Es el último sitio por el que pasa una instrucción.',
};

function queHace(etapa: Etapa, { detectaRiesgos, resolucionDeSalto }: ConfiguracionDeCanal): string {
  switch (etapa) {
    case 'id': {
      const lee = detectaRiesgos
        ? 'Averigua qué instrucción es, lee sus registros en el banco y comprueba si alguno está pendiente.'
        : 'Averigua qué instrucción es y lee sus registros en el banco. Nadie comprueba si alguno está pendiente.';
      return resolucionDeSalto === 'id' ? `${lee} Los saltos se deciden aquí.` : lee;
    }
    case 'mem': {
      const accede = 'Las cargas leen aquí su dato y los almacenamientos lo escriben.';
      const saltos = resolucionDeSalto === 'mem' ? ' Los saltos cambian aquí el contador de programa.' : '';
      return `${accede}${saltos} Las demás instrucciones pasan sin hacer nada.`;
    }
    default:
      return QUE_HACE[etapa];
  }
}

/** Los cuatro registros que separan las etapas, con la etapa que leen y lo que guardan. */
const ENTRE = [
  { id: 'entre-if-id', de: 'if', a: 'id', nombre: 'Registro IF/ID' },
  { id: 'entre-id-ex', de: 'id', a: 'ex', nombre: 'Registro ID/EX' },
  { id: 'entre-ex-mem', de: 'ex', a: 'mem', nombre: 'Registro EX/MEM' },
  { id: 'entre-mem-wb', de: 'mem', a: 'wb', nombre: 'Registro MEM/WB' },
] as const;

const valorDe = ({ banco }: Registro, valor: number): string =>
  banco === 'x' ? String(valor) : `${String(aNumero(valor))} (${hexadecimal(valor)})`;

const igual = ({ registro, leido }: Entrada): string => `${rotuloDe(registro)} = ${valorDe(registro, leido)}`;

/** Lo que guarda un registro del cauce: lo que está usando ahora la etapa que tiene detrás. */
function guardadoPara(estado: EstadoDeCanal, etapa: 'id' | 'ex' | 'mem' | 'wb'): string {
  const ocupante = estado.etapas[etapa];
  if (ocupante === null) return 'Nada todavía';
  if (ocupante.tipo === 'burbuja') return `La burbuja ${String(ocupante.numero)}`;
  const { indice, pc, entradas, efecto, resultado } = ocupante;
  const palabra = estado.programa.instrucciones[indice]?.palabra ?? 0;
  switch (etapa) {
    case 'id':
      return `${hexadecimal(palabra)}, de la dirección ${hexadecimal(pc)}`;
    case 'ex': {
      const leidas = entradas.filter((entrada) => entrada !== null).map(igual);
      return leidas.length === 0 ? 'Ningún registro que leer' : leidas.join(', ');
    }
    case 'mem':
      if (efecto?.tipo === 'carga') return `La dirección ${hexadecimal(efecto.direccion)}`;
      if (efecto?.tipo === 'almacenamiento')
        return `La dirección ${hexadecimal(efecto.direccion)} y el valor ${String(efecto.valor)}`;
      return resultado === null ? 'Nada que escribir' : `El resultado, ${String(resultado)}`;
    case 'wb':
      return resultado === null ? 'Nada que escribir' : `El valor ${String(resultado)}`;
  }
}

function piezaDelCauce(estado: EstadoDeCanal): PiezaViva {
  const dentro = ETAPAS.filter((etapa) => enLaEtapa(estado.etapas, etapa) !== null).length;
  const { segmentado } = estado.configuracion;
  return {
    id: 'cauce',
    padre: null,
    nombre: 'El cauce',
    ingles: 'pipeline',
    termino: 'segmentacion-de-instrucciones',
    valor:
      estado.parada === null
        ? `${contar(dentro, 'instrucción', 'instrucciones')} dentro`
        : contarParada(estado.parada),
    explicacion: segmentado
      ? 'Cinco etapas que trabajan a la vez, cada una con una instrucción distinta. En cada ciclo avanzan un sitio, salvo las que tienen que esperar.'
      : 'Las cinco etapas están, pero solo se deja entrar una instrucción cuando ha salido la anterior.',
    partes: ['etapa-if', ...ENTRE.flatMap(({ id, a }) => [id, `etapa-${a}`]), 'adelantamiento'],
    relaciones: [
      { tipo: 'necesita', hacia: 'banco', explicacion: 'ID lee los registros y WB los escribe.' },
      { tipo: 'necesita', hacia: 'memoria', explicacion: 'MEM lee y escribe los datos.' },
    ],
  };
}

function piezaDeEtapa(estado: EstadoDeCanal, etapa: Etapa): PiezaViva {
  const ocupante = estado.etapas[etapa];
  const detras = ENTRE.find(({ de }) => de === etapa);
  const [nombre, ingles] = NOMBRE_DE_ETAPA[etapa];
  const relaciones: RelacionViva[] = [];
  if (detras !== undefined)
    relaciones.push({
      tipo: 'alimenta',
      hacia: detras.id,
      explicacion: `Al acabar el ciclo deja lo que ha hecho en el ${detras.nombre.toLowerCase().replace(/[a-z]+\/[a-z]+$/u, (siglas) => siglas.toUpperCase())}.`,
    });
  if (etapa === 'if')
    relaciones.push({
      tipo: 'apunta',
      hacia: 'cauce',
      explicacion: `El contador de programa dice que la siguiente está en ${hexadecimal(estado.pc)}.`,
    });
  return {
    id: `etapa-${etapa}`,
    padre: 'cauce',
    nombre,
    ingles,
    valor:
      ocupante === null
        ? 'Vacía'
        : ocupante.tipo === 'burbuja'
          ? `La burbuja ${String(ocupante.numero)}`
          : `\`${ocupante.texto}\``,
    explicacion: queHace(etapa, estado.configuracion),
    partes:
      ocupante === null
        ? []
        : [
            ocupante.tipo === 'burbuja'
              ? `burbuja-${String(ocupante.numero)}`
              : `inst-${String(ocupante.id)}`,
          ],
    relaciones,
  };
}

function piezaEntreEtapas(estado: EstadoDeCanal, id: string): PiezaViva | null {
  const cual = ENTRE.find((entre) => entre.id === id);
  if (cual === undefined) return null;
  return {
    id,
    padre: 'cauce',
    nombre: cual.nombre,
    ingles: 'pipeline register',
    valor: guardadoPara(estado, cual.a),
    explicacion: `Guarda lo último que ${SIGLA[cual.de]} le ha pasado a ${SIGLA[cual.a]}. Así ${SIGLA[cual.a]} trabaja con ello mientras ${SIGLA[cual.de]} ya está con otra instrucción.`,
    partes: [],
    relaciones: [
      {
        tipo: 'alimenta',
        hacia: `etapa-${cual.a}`,
        explicacion: `${SIGLA[cual.a]} trabaja con lo que hay aquí.`,
      },
    ],
  };
}

/** Las entradas que en este ciclo llegan por un atajo, con la instrucción que las recibe. */
function atajosDelCiclo({ etapas }: EstadoDeCanal): readonly (readonly [InstruccionEnVuelo, Entrada])[] {
  return (['id', 'ex'] as const).flatMap((etapa) => {
    const instruccion = enLaEtapa(etapas, etapa);
    if (instruccion === null || instruccion.efecto === null) return [];
    return instruccion.entradas
      .filter((entrada) => entrada !== null)
      .filter(({ origen }) => origen !== 'banco')
      .map((entrada) => [instruccion, entrada] as const);
  });
}

function piezaDelAdelantamiento(estado: EstadoDeCanal): PiezaViva {
  const activo = estado.configuracion.adelantamiento;
  const ahora = atajosDelCiclo(estado);
  return {
    id: 'adelantamiento',
    padre: 'cauce',
    nombre: 'Los atajos',
    ingles: 'forwarding',
    termino: 'adelantamiento',
    valor: !activo
      ? 'Desconectados'
      : ahora.length === 0
        ? 'Sin usar en este ciclo'
        : ahora
            .map(([, { registro, usado }]) => `${rotuloDe(registro)} = ${valorDe(registro, usado)}`)
            .join(', '),
    explicacion: activo
      ? 'Unos cables llevan el resultado recién calculado a la entrada de la ALU, sin esperar a que se escriba en el banco de registros.'
      : 'Los cables están cortados. Quien necesita un resultado espera a que se escriba en el banco de registros.',
    partes: [],
    relaciones: ahora.map(([instruccion, { origen, registro }]) => ({
      tipo: 'alimenta' as const,
      hacia: `inst-${String(instruccion.id)}`,
      explicacion: `Le da \`${rotuloDe(registro)}\`, que sale ${origen === 'banco' ? 'del banco' : SITIO_DEL_ATAJO[origen]}.`,
    })),
  };
}

function piezaDeInstruccion(estado: EstadoDeCanal, id: number): PiezaViva | null {
  const etapa = ETAPAS.find((cual) => enLaEtapa(estado.etapas, cual)?.id === id);
  const instruccion = etapa === undefined ? null : enLaEtapa(estado.etapas, etapa);
  if (etapa === undefined || instruccion === null) {
    const fila = estado.filas.find((cual) => cual.id === id);
    return fila === undefined ? null : piezaDeFila(estado, fila);
  }
  const { texto, pc, entradas, efecto, indice } = instruccion;
  const propia = `inst-${String(id)}`;
  const espera = estado.burbujas.find(
    ({ afectada, ciclo, causa }) => afectada === id && ciclo === estado.ciclo && causa !== 'control',
  );
  const causante = espera?.causante ?? null;
  const sigueDentro = ETAPAS.some((cual) => enLaEtapa(estado.etapas, cual)?.id === causante);
  const relaciones: readonly RelacionViva[] =
    espera === undefined || !sigueDentro
      ? []
      : [{ tipo: 'espera', hacia: `inst-${String(causante)}`, explicacion: espera.motivo }];
  const [bancoDeDestino] = bancosDe(codigoDe(estado, indice).operacion);
  const detenida = estado.filas.some((fila) => fila.id === id && fila.salida === 'detenida');
  return {
    id: propia,
    padre: `etapa-${etapa}`,
    nombre: `Instrucción ${String(id)}, ${texto}`,
    valor: `En ${SIGLA[etapa]}${detenida ? ', detenida' : espera === undefined ? '' : ', esperando'}`,
    explicacion: `Está en la dirección ${hexadecimal(pc)} y fue la número ${String(id)} en entrar.`,
    partes: [
      ...entradas.flatMap((entrada, posicion) =>
        entrada === null || efecto === null ? [] : [`${propia}/${posicion === 0 ? 'a' : 'b'}`],
      ),
      ...(efecto === null || (bancoDeDestino === null && efecto.tipo !== 'bifurcacion')
        ? []
        : [`${propia}/resultado`]),
    ],
    relaciones,
  };
}

function piezaDeFila(estado: EstadoDeCanal, { id, texto, pc, entro, etapas, salida }: Fila): PiezaViva {
  const ultimo = entro + etapas.length - 1;
  const tirada = salida === 'anulada-por-salto' || salida === 'anulada-por-fallo';
  return {
    id: `inst-${String(id)}`,
    padre: 'salida',
    nombre: `Instrucción ${String(id)}, ${texto}`,
    valor: tirada ? `Tirada en el ciclo ${String(ultimo + 1)}` : `Terminada en el ciclo ${String(ultimo)}`,
    explicacion: tirada
      ? `Entró en el ciclo ${String(entro)} detrás de ${salida === 'anulada-por-salto' ? 'un salto, no tocaba ejecutarla' : 'una instrucción que ha fallado'} y no ha escrito nada.`
      : `Está en la dirección ${hexadecimal(pc)}. Entró en el ciclo ${String(entro)} y ha pasado ${contar(estado.configuracion.segmentado ? etapas.length : 5, 'ciclo', 'ciclos')} dentro.`,
    partes: [],
    relaciones: [],
  };
}

function piezaDeOperando(estado: EstadoDeCanal, id: number, parte: string): PiezaViva | null {
  const etapa = ETAPAS.find((cual) => enLaEtapa(estado.etapas, cual)?.id === id);
  const instruccion = etapa === undefined ? null : enLaEtapa(estado.etapas, etapa);
  if (instruccion === null || instruccion.efecto === null) return null;
  const padre = `inst-${String(id)}`;
  if (!piezaDeInstruccion(estado, id)?.partes.includes(`${padre}/${parte}`)) return null;
  if (parte === 'resultado') return piezaDeResultado(estado, instruccion);
  const entrada = instruccion.entradas[parte === 'a' ? 0 : 1];
  if (entrada === null) return null;
  const { registro, leido, usado, origen, productor } = entrada;
  const nombre = rotuloDe(registro);
  const relaciones: RelacionViva[] = [];
  if (origen === 'banco')
    relaciones.push({
      tipo: 'copia',
      hacia: idDeRegistro(registro),
      explicacion: `Se leyó de \`${nombre}\` en el banco de registros.`,
    });
  else
    relaciones.push({
      tipo: 'necesita',
      hacia: 'adelantamiento',
      explicacion: `El valor llegó por un atajo ${SITIO_DEL_ATAJO[origen]}, y lo calculó la instrucción ${String(productor)}.`,
    });
  return {
    id: `${padre}/${parte}`,
    padre,
    nombre: `Operando ${nombre} de la instrucción ${String(id)}`,
    valor: valorDe(registro, usado),
    explicacion:
      origen === 'banco'
        ? `Al pasar por ID, en \`${nombre}\` ponía ${valorDe(registro, leido)}, y con eso ha operado.`
        : `Al pasar por ID, en \`${nombre}\` ponía ${valorDe(registro, leido)}. Ha operado con ${valorDe(registro, usado)}, que llegó por un atajo.`,
    partes: [],
    relaciones,
  };
}

function piezaDeResultado(estado: EstadoDeCanal, instruccion: InstruccionEnVuelo): PiezaViva {
  const { id, efecto, resultado, indice } = instruccion;
  const padre = `inst-${String(id)}`;
  const codigo = codigoDe(estado, indice);
  const destino = destinoDe(codigo);
  const pendiente = claseDe(codigo.operacion) === 'carga' && resultado === null;
  const valor =
    efecto?.tipo === 'bifurcacion'
      ? efecto.tomada
        ? `Salta a ${hexadecimal(efecto.destino)}`
        : 'No salta'
      : pendiente
        ? 'Aún en la memoria'
        : String(resultado ?? 0);
  return {
    id: `${padre}/resultado`,
    padre,
    nombre: `Resultado de la instrucción ${String(id)}`,
    valor,
    explicacion:
      efecto?.tipo === 'bifurcacion'
        ? 'La comparación ya está hecha. Si salta, lo que ha entrado detrás se tira.'
        : pendiente
          ? 'La dirección ya está calculada. El dato llega cuando la carga pasa por MEM.'
          : destino === null
            ? 'El valor existe, pero se escribe en `zero`, que siempre vale 0.'
            : `El valor existe desde que se calculó, pero no se escribe en \`${rotuloDe(destino)}\` hasta que la instrucción pasa por WB.`,
    partes: [],
    relaciones:
      destino === null
        ? []
        : [
            {
              tipo: 'copia',
              hacia: idDeRegistro(destino),
              explicacion: `Su sitio definitivo es \`${rotuloDe(destino)}\`.`,
            },
          ],
  };
}

const idsDeBurbujas = (burbujas: readonly Burbuja[]): readonly string[] =>
  burbujas.map(({ numero }) => `burbuja-${String(numero)}`);

function piezaDeBurbuja(estado: EstadoDeCanal, numero: number): PiezaViva | null {
  const burbuja = estado.burbujas.find((cual) => cual.numero === numero);
  if (burbuja === undefined) return null;
  const { causa, ciclo, etapa, motivo, causante, situacion } = burbuja;
  const donde = ETAPAS.find((cual) => {
    const ocupante = estado.etapas[cual];
    return ocupante?.tipo === 'burbuja' && ocupante.numero === numero;
  });
  const existe = estado.filas.some(({ id }) => id === causante);
  return {
    id: `burbuja-${String(numero)}`,
    padre: donde === undefined ? 'burbujas' : `etapa-${donde}`,
    nombre: `Burbuja ${String(numero)}`,
    ingles: 'bubble',
    termino: 'burbuja',
    valor:
      donde === undefined
        ? situacion === 'tapada'
          ? 'No llegó a avanzar y no costó nada'
          : NOMBRE_DE_CAUSA[causa]
        : `${NOMBRE_DE_CAUSA[causa]}, ahora en ${SIGLA[donde]}`,
    explicacion: `Nació en ${SIGLA[etapa]} en el ciclo ${String(ciclo)}. ${motivo}`,
    partes: [],
    relaciones:
      causante === null || !existe
        ? []
        : [
            {
              tipo: 'necesita',
              hacia: `inst-${String(causante)}`,
              explicacion: 'Es la instrucción por la que se abrió este hueco.',
            },
          ],
  };
}

function piezaDelBanco(estado: EstadoDeCanal): PiezaViva {
  return {
    id: 'banco',
    padre: null,
    nombre: 'El banco de registros',
    ingles: 'register file',
    valor: contar(estado.registros.length, 'registro en uso', 'registros en uso'),
    explicacion: estado.configuracion.bancoEnDosMitades
      ? 'Aquí solo hay valores escritos por instrucciones que ya han llegado a WB. En cada ciclo primero se escribe y luego se lee.'
      : 'Aquí solo hay valores escritos por instrucciones que ya han llegado a WB. Lo que se escribe en un ciclo no se puede leer hasta el siguiente.',
    partes: estado.registros.map(idDeRegistro),
    relaciones: [],
  };
}

function piezaDeRegistro(estado: EstadoDeCanal, id: string): PiezaViva | null {
  const registro = estado.registros.find((cual) => idDeRegistro(cual) === id);
  if (registro === undefined) return null;
  const nombre = rotuloDe(registro);
  const valor = estado[registro.banco][registro.numero] ?? 0;
  const pendientes = (['if', 'id', 'ex', 'mem'] as const)
    .map((etapa) => enLaEtapa(estado.etapas, etapa))
    .filter((instruccion) => instruccion !== null)
    .filter(({ indice }) => {
      const destino = destinoDe(codigoDe(estado, indice));
      return destino !== null && idDeRegistro(destino) === id;
    });
  return {
    id,
    padre: 'banco',
    nombre: `Registro ${nombre}`,
    valor: valorDe(registro, valor),
    explicacion:
      pendientes.length === 0
        ? `En hexadecimal, ${hexadecimal(valor)}. Ninguna instrucción de las que están dentro lo va a cambiar.`
        : `En hexadecimal, ${hexadecimal(valor)}. ${pendientes.length === 1 ? 'Hay una instrucción dentro del cauce que lo escribirá si llega a WB.' : `Hay ${String(pendientes.length)} instrucciones dentro del cauce que lo escribirán si llegan a WB.`}`,
    partes: [],
    relaciones: pendientes.map((instruccion) => ({
      tipo: 'espera' as const,
      hacia: `inst-${String(instruccion.id)}`,
      explicacion: `\`${instruccion.texto}\` lo escribirá si llega a WB.`,
    })),
  };
}

function piezaDeLaMemoria(estado: EstadoDeCanal): PiezaViva {
  const uno = estado.configuracion.puertoUnicoDeMemoria;
  return {
    id: 'memoria',
    padre: null,
    nombre: 'La memoria de datos',
    valor: `${String(estado.memoria.bytes)} bytes desde 0x2000`,
    explicacion: uno
      ? 'Las instrucciones están en la misma memoria, que solo atiende una petición por ciclo. Si MEM la usa, IF se queda sin buscar.'
      : 'Las instrucciones están en otra memoria, así que IF y MEM pueden trabajar en el mismo ciclo.',
    partes: estado.palabras.map(idDePalabra),
    relaciones: uno
      ? [{ tipo: 'compite', hacia: 'etapa-if', explicacion: 'IF y MEM se disputan el único puerto.' }]
      : [],
  };
}

function piezaDePalabra(estado: EstadoDeCanal, id: string): PiezaViva | null {
  const direccion = estado.palabras.find((cual) => idDePalabra(cual) === id);
  if (direccion === undefined) return null;
  const valor = palabraEn(estado.memoria, direccion);
  return {
    id,
    padre: 'memoria',
    nombre: `Palabra ${hexadecimal(direccion)}`,
    valor: String(valor),
    explicacion: `Cuatro bytes desde la dirección ${hexadecimal(direccion)}. En hexadecimal, ${hexadecimal(valor)}.`,
    partes: [],
    relaciones: [],
  };
}

function piezaDeCuentas({ ciclo, cuentas }: EstadoDeCanal): PiezaViva {
  const { retiradas, arranque, perdidos, atajos, anuladas } = cuentas;
  const cifra = (nombre: string, valor: number): Cifra => ({
    nombre,
    valor: String(valor),
    categoria: 'ilustracion',
  });
  return {
    id: 'cuentas',
    padre: null,
    nombre: 'Las cuentas',
    valor:
      retiradas === 0
        ? `${contar(ciclo, 'ciclo', 'ciclos')}, ninguna instrucción terminada`
        : `${contar(ciclo, 'ciclo', 'ciclos')} entre ${contar(retiradas, 'instrucción', 'instrucciones')}: ${conDosDecimales(ciclo / retiradas)} por instrucción`,
    explicacion: `En cada ciclo, por WB sale una instrucción o pasa un hueco. Los ciclos que faltan se explican con las burbujas.${anuladas === 0 ? '' : ' Un valor que llegó por un atajo se cuenta aunque la instrucción se tirase después.'}`,
    cifras: [
      cifra('Instrucciones terminadas', retiradas),
      cifra('Ciclos hasta que llegó la primera a WB', arranque),
      ...CAUSAS.filter((causa) => perdidos[causa] > 0).map((causa) =>
        cifra(`Ciclos perdidos: ${NOMBRE_DE_CAUSA[causa].toLowerCase()}`, perdidos[causa]),
      ),
      cifra('Valores que llegaron por un atajo', atajos),
      cifra('Instrucciones tiradas', anuladas),
    ],
    partes: [],
    relaciones: [],
  };
}

function listaDeFuera(estado: EstadoDeCanal): readonly string[] {
  return estado.filas
    .filter(({ id }) => !ETAPAS.some((etapa) => enLaEtapa(estado.etapas, etapa)?.id === id))
    .map(({ id }) => `inst-${String(id)}`);
}

function burbujasDeFuera(estado: EstadoDeCanal): readonly string[] {
  const dentro = new Set(
    ETAPAS.map((etapa) => estado.etapas[etapa]).flatMap((ocupante) =>
      ocupante?.tipo === 'burbuja' ? [ocupante.numero] : [],
    ),
  );
  return idsDeBurbujas(estado.burbujas.filter(({ numero }) => !dentro.has(numero)));
}

export function examinar(estado: EstadoDeCanal, id: string): PiezaViva | null {
  switch (id) {
    case 'cauce':
      return piezaDelCauce(estado);
    case 'banco':
      return piezaDelBanco(estado);
    case 'memoria':
      return piezaDeLaMemoria(estado);
    case 'cuentas':
      return piezaDeCuentas(estado);
    case 'adelantamiento':
      return piezaDelAdelantamiento(estado);
    case 'burbujas':
      return {
        id,
        padre: null,
        nombre: 'Las burbujas que ya han salido',
        ingles: 'bubbles',
        valor: contar(estado.cuentas.burbujas, 'burbuja abierta', 'burbujas abiertas'),
        explicacion: 'Cada una guarda por qué se abrió. Las que siguen dentro están en su etapa.',
        partes: burbujasDeFuera(estado),
        relaciones: [],
      };
    case 'salida':
      return {
        id,
        padre: null,
        nombre: 'Las instrucciones que ya han salido',
        valor: `${contar(estado.cuentas.retiradas, 'terminada', 'terminadas')} y ${contar(estado.cuentas.anuladas, 'tirada', 'tiradas')}`,
        explicacion:
          'Las que terminaron por WB y las que se tiraron porque iban detrás de un salto o de un fallo.',
        partes: listaDeFuera(estado),
        relaciones: [],
      };
    default:
      return examinarParte(estado, id);
  }
}

/** Las piezas que se numeran o que dependen del programa: etapas, instrucciones, burbujas, registros… */
function examinarParte(estado: EstadoDeCanal, id: string): PiezaViva | null {
  const etapa = ETAPAS.find((cual) => id === `etapa-${cual}`);
  if (etapa !== undefined) return piezaDeEtapa(estado, etapa);
  const numerada = /^(inst|burbuja)-([1-9]\d*)(?:\/(a|b|resultado))?$/u.exec(id);
  if (numerada !== null) {
    const numero = Number(numerada[2]);
    const parte = numerada[3];
    if (numerada[1] === 'burbuja') return parte === undefined ? piezaDeBurbuja(estado, numero) : null;
    return parte === undefined ? piezaDeInstruccion(estado, numero) : piezaDeOperando(estado, numero, parte);
  }
  return piezaEntreEtapas(estado, id) ?? piezaDeRegistro(estado, id) ?? piezaDePalabra(estado, id);
}
