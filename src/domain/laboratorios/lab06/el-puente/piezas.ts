/** Las piezas de la mesa: el código escrito, las clases compiladas, el objeto y las líneas que lo usan. */
import type { Cifra } from '../../../anatomia/anatomia.ts';
import type { IdPieza } from '../../../compartido/identificadores.ts';
import type { PiezaViva, RelacionViva } from '../../nucleo/motor.ts';
import { contar } from '../comun/frases.ts';
import { escribirTipo } from '../comun/genericos-java.ts';
import type { ClaseGenerica, MetodoCompilado, Puente } from '../comun/genericos-java.ts';
import { compilarLinea } from './compilar.ts';
import { claseDe, clasesDelObjeto, pasosDe } from './estado.ts';
import type { EnMarcha, Estado, Resultado } from './estado.ts';
import {
  borrarMetodo,
  cabeceraDe,
  declaracionDe,
  enId,
  escribirMetodo,
  metodoDelDescriptor,
} from './nombres.ts';
import { CODIGO, programaDe, VALORES } from './programas.ts';
import type { Valor } from './programas.ts';

const compilada = (nombre: string, valor: string): Cifra => ({ nombre, valor, categoria: 'implementacion' });
const cuenta = (nombre: string, valor: string): Cifra => ({ nombre, valor, categoria: 'ilustracion' });

export const piezas = (): readonly IdPieza[] => ['codigo', 'clases', 'objeto', 'lineas'];

const escritas = ({ configuracion }: Estado): readonly ClaseGenerica[] =>
  programaDe(configuracion.programa).clases.filter(({ nombre }) => CODIGO[nombre] !== undefined);

/** Los métodos y los puentes de una clase que `javac` ya ha escrito. */
const compiladosDe = (estado: Estado, clase: ClaseGenerica) =>
  pasosDe(estado)
    .slice(0, estado.compilados)
    .filter((paso) => paso.clase === clase);

const idDePuente = (puente: Puente): string => `puente-${enId(puente.nombre)}`;

const examinarCodigo = (estado: Estado): PiezaViva => ({
  id: 'codigo',
  padre: null,
  nombre: 'Lo que escribes',
  valor: contar(escritas(estado).length, 'clase', 'clases'),
  explicacion: 'El código con sus tipos genéricos. Aquí `javac` sabe de qué es cada cosa y puede avisarte.',
  partes: escritas(estado).map(({ nombre }) => `codigo/${enId(nombre)}`),
  relaciones: [],
});

const examinarEscrita = (clase: ClaseGenerica): PiezaViva => ({
  id: `codigo/${enId(clase.nombre)}`,
  padre: 'codigo',
  nombre: `\`${clase.nombre}\`, como la escribes`,
  valor: `\`${cabeceraDe(clase)}\``,
  explicacion:
    clase.variables.length === 0
      ? 'Ya no es genérica: dice qué se echa en su buzón. Al sobrescribir `echa` puede pedir justo ese tipo.'
      : clase.interfaces.length === 0
        ? '`T` puede ser cualquier cosa. Quien use la clase dirá qué es.'
        : '`T` puede ser cualquier tipo que sepa compararse consigo mismo. La clase también se compara: con otras cajas iguales que ella.',
  cifras: [cuenta('Lo demás', `\`${CODIGO[clase.nombre]?.campos.join(' ') ?? ''}\``)],
  partes: clase.metodos.map(({ nombre }) => `codigo/${enId(clase.nombre)}/${enId(nombre)}`),
  relaciones: [],
});

function examinarMetodoEscrito(estado: Estado, clase: ClaseGenerica, id: string): PiezaViva | null {
  const metodo = clase.metodos.find(({ nombre }) => enId(nombre) === id);
  if (metodo === undefined) return null;
  const hecho = compiladosDe(estado, clase).some(
    (paso) => paso.que === 'metodo' && paso.metodo.metodo === metodo,
  );
  return {
    id: `codigo/${enId(clase.nombre)}/${id}`,
    padre: `codigo/${enId(clase.nombre)}`,
    nombre: `\`${escribirMetodo(metodo)}\`, como lo escribes`,
    valor: `\`${CODIGO[clase.nombre]?.metodos[metodo.nombre] ?? ''}\``,
    explicacion: hecho ? 'Ya está compilado.' : '`javac` todavía no ha llegado aquí.',
    partes: [],
    relaciones: hecho
      ? [
          {
            tipo: 'transforma',
            hacia: `clases/${enId(clase.nombre)}/${id}`,
            explicacion: 'Así queda después de borrar los tipos.',
          },
        ]
      : [],
  };
}

function examinarClases(estado: Estado): PiezaViva {
  const total = pasosDe(estado).length;
  return {
    id: 'clases',
    padre: null,
    nombre: 'Lo que escribe `javac`',
    valor:
      estado.compilados === total
        ? 'Clases compiladas'
        : `${estado.compilados} de ${contar(total, 'método', 'métodos')}`,
    explicacion:
      'Los archivos `.class`. La máquina virtual solo ve esto: nombres, descriptores e instrucciones.',
    partes: escritas(estado)
      .filter((clase) => compiladosDe(estado, clase).length > 0)
      .map(({ nombre }) => `clases/${enId(nombre)}`),
    relaciones: [],
  };
}

function examinarClase(estado: Estado, clase: ClaseGenerica): PiezaViva | null {
  const pasos = compiladosDe(estado, clase);
  if (pasos.length === 0) return null;
  const puentes = pasos.flatMap((paso) => (paso.que === 'puente' ? [paso.puente] : []));
  const id = `clases/${enId(clase.nombre)}`;
  return {
    id,
    padre: 'clases',
    nombre: `\`${clase.nombre}.class\``,
    valor: contar(pasos.length, 'método', 'métodos'),
    explicacion:
      puentes.length === 0
        ? 'Los métodos con los tipos ya borrados.'
        : 'Tiene un método que nadie ha escrito: lo ha puesto `javac` para que sobrescribir siga funcionando.',
    cifras: [compilada('Puentes', String(puentes.length))],
    partes: pasos.map((paso) =>
      paso.que === 'metodo' ? `${id}/${enId(paso.metodo.metodo.nombre)}` : `${id}/${idDePuente(paso.puente)}`,
    ),
    relaciones: [],
  };
}

function examinarMetodo(clase: ClaseGenerica, { metodo, descriptor, firma }: MetodoCompilado): PiezaViva {
  const borrado = escribirMetodo(borrarMetodo(metodo, clase.variables));
  return {
    id: `clases/${enId(clase.nombre)}/${enId(metodo.nombre)}`,
    padre: `clases/${enId(clase.nombre)}`,
    nombre: `\`${borrado}\`, compilado`,
    valor: `\`${metodo.nombre}:${descriptor}\``,
    explicacion:
      firma === null
        ? 'No usaba ningún genérico: el compilado dice lo mismo que el escrito.'
        : 'La máquina virtual lo busca por este nombre y este descriptor. Los tipos genéricos quedan apuntados aparte, en `Signature`, para el compilador y la reflexión; al ejecutar no se miran.',
    cifras: [
      compilada('Descriptor', `\`${descriptor}\``),
      compilada('`Signature`', firma === null ? 'No lleva' : `\`${firma}\``),
      compilada('Banderas', '`ACC_PUBLIC`'),
    ],
    partes: [],
    relaciones: [],
  };
}

function bytecodeDelPuente({ nombre, llama, conversiones }: Puente): string {
  const argumentos = conversiones.flatMap((una, cual) => [
    `aload_${cual + 1}`,
    ...(una === null ? [] : [`checkcast ${una}`]),
  ]);
  const vuelta = llama.descriptor.endsWith(')V') ? 'return' : 'ireturn';
  return ['aload_0', ...argumentos, `invokevirtual ${nombre}:${llama.descriptor}`, vuelta].join('; ');
}

function examinarPuente(clase: ClaseGenerica, puente: Puente): PiezaViva {
  const { nombre, descriptor, por, llama } = puente;
  return {
    id: `clases/${enId(clase.nombre)}/${idDePuente(puente)}`,
    padre: `clases/${enId(clase.nombre)}`,
    nombre: `El puente \`${metodoDelDescriptor(nombre, descriptor)}\``,
    valor: `\`${nombre}:${descriptor}\``,
    explicacion: `Tiene el descriptor que usa quien llama a través de \`${por}\`. Comprueba el argumento y llama al método que escribiste. En el código fuente no aparece, y a través de \`${clase.nombre}\` \`javac\` no te deja llamarlo.`,
    cifras: [
      compilada('Descriptor', `\`${descriptor}\``),
      compilada('Banderas', '`ACC_PUBLIC`, `ACC_BRIDGE`, `ACC_SYNTHETIC`'),
      compilada('Bytecode', `\`${bytecodeDelPuente(puente)}\``),
    ],
    partes: [],
    relaciones: [
      {
        tipo: 'apunta',
        hacia: `clases/${enId(llama.clase)}/${enId(nombre)}`,
        explicacion: 'Llama a este.',
      },
    ],
  };
}

const escribirValor = (valor: Valor | null): string =>
  valor === null ? '`null`' : `\`${VALORES[valor].escrito}\``;

function examinarObjeto(estado: Estado): PiezaViva {
  const { crea, cuenta: campo } = programaDe(estado.configuracion.programa);
  const [propia] = clasesDelObjeto(estado);
  return {
    id: 'objeto',
    padre: null,
    nombre: 'El objeto',
    valor: `\`new ${escribirTipo(crea)}()\``.replace('Caja<Integer>()', 'Caja<Integer>(42)'),
    explicacion:
      propia === undefined || propia.variables.length > 0
        ? `En la memoria solo consta su clase. Que se creara como \`${escribirTipo(crea)}\` no lo sabe: con otro tipo entre \`<\` y \`>\`, el objeto sería de la misma clase.`
        : `En la memoria consta su clase, y ella ya dice de qué es: \`${cabeceraDe(propia)}\`.`,
    cifras: [compilada('Clase en la cabecera', `\`${propia?.nombre ?? ''}\``)],
    partes: ['objeto/dentro', ...(campo === null ? [] : ['objeto/cuenta'])],
    relaciones: [],
  };
}

function examinarDentro(estado: Estado): PiezaViva {
  const { dentro, configuracion } = estado;
  const { promete } = programaDe(configuracion.programa);
  const cumple = dentro === null || dentro === promete;
  return {
    id: 'objeto/dentro',
    padre: 'objeto',
    nombre: 'El campo `valor`',
    valor: escribirValor(dentro),
    explicacion: cumple
      ? `Está declarado como \`T\`, y al borrar queda su límite. Que sea un \`${claseDe(promete)}\` lo garantiza el compilador, no el campo.`
      : `Aquí tenía que haber un \`${claseDe(promete)}\`. El campo admite cualquier cosa y no se ha quejado.`,
    cifras: [compilada('Clase', dentro === null ? 'Ninguna' : `\`${claseDe(dentro)}\``)],
    partes: [],
    relaciones: [],
  };
}

function examinarCuenta(estado: Estado): PiezaViva | null {
  const { cuenta: campo } = programaDe(estado.configuracion.programa);
  if (campo === null) return null;
  return {
    id: 'objeto/cuenta',
    padre: 'objeto',
    nombre: `El campo \`${campo}\``,
    valor: String(estado.cuenta),
    explicacion: 'Solo lo mueve el `echa` de la clase hija. Si no cambia, es que se ha ejecutado otro.',
    partes: [],
    relaciones: [],
  };
}

const examinarLineas = ({ configuracion, resultados }: Estado): PiezaViva => ({
  id: 'lineas',
  padre: null,
  nombre: 'Las líneas que lo usan',
  valor: `${resultados.length} de ${contar(configuracion.lineas.length, 'línea', 'líneas')}`,
  explicacion:
    'Cada una se compila mirando el tipo de la variable y se ejecuta en su propio `try`: si falla, sigue la de abajo.',
  partes: configuracion.lineas.map((_, posicion) => `lineas/linea-${posicion + 1}`),
  relaciones: [],
});

const DONDE_FALLA = {
  puente:
    'Ha fallado dentro del puente. En la traza sale como un método más de la clase, y con la línea en la que empieza la clase: el puente no está escrito en ninguna.',
  linea: 'Ha fallado aquí, al comprobar lo que volvía.',
  busqueda: 'No se ha encontrado ningún método con ese descriptor.',
} as const;

function comoVa(resultado: Resultado | undefined, enMarcha: EnMarcha | null): [string, string] {
  switch (resultado?.acaba) {
    case undefined:
      return enMarcha === null
        ? ['Sin ejecutar', 'Todavía no le ha tocado.']
        : ['En marcha', 'Se está ejecutando.'];
    case 'bien':
      return [
        resultado.da === null ? 'Hecha' : `Da \`${resultado.da}\``,
        `Ha ejecutado el método de \`${resultado.ejecuta}\`.`,
      ];
    case 'sin-compilar':
      return ['No compila', `\`javac\` dice \`${resultado.error}\`.`];
    case 'mal':
      return [`\`${resultado.excepcion}\``, DONDE_FALLA[resultado.donde]];
  }
}

const EN_LA_FASE: Readonly<Record<EnMarcha['fase'], string>> = {
  busca: 'Buscar el método',
  convierte: 'Cruzar el puente',
  ejecuta: 'Ejecutar el método',
  comprueba: 'Comprobar lo que vuelve',
};

function examinarLinea(estado: Estado, numero: number): PiezaViva | null {
  const { configuracion, resultados } = estado;
  const linea = configuracion.lineas[numero - 1];
  const hecha = linea === undefined ? null : compilarLinea(configuracion.programa, linea);
  if (linea === undefined || hecha === null) return null;
  const resultado = resultados[numero - 1];
  const enMarcha = numero === resultados.length + 1 ? estado.enMarcha : null;
  const llamada = hecha.compila && (enMarcha !== null || resultado !== undefined) ? hecha.llamada : null;
  const [valor, explicacion] = comoVa(resultado, enMarcha);
  const relaciones: readonly RelacionViva[] =
    resultado?.acaba === 'bien'
      ? [
          {
            tipo: 'apunta',
            hacia: `clases/${enId(resultado.ejecuta)}/${enId(linea.metodo)}`,
            explicacion: 'Ha acabado ejecutando este método.',
          },
        ]
      : [];
  return {
    id: `lineas/linea-${numero}`,
    padre: 'lineas',
    nombre: `Línea ${numero}: \`${hecha.compila ? hecha.llamada.escrita : hecha.escrita}\``,
    valor,
    explicacion,
    cifras: [
      cuenta('La variable', `\`${declaracionDe(configuracion.programa, linea)}\``),
      ...(llamada === null
        ? []
        : [
            compilada(
              'Bytecode',
              `\`${[
                llamada.instruccion,
                ...(llamada.alVolver === null ? [] : [`checkcast ${llamada.alVolver}`]),
              ].join('; ')}\``,
            ),
          ]),
      ...(enMarcha === null ? [] : [cuenta('Ahora toca', EN_LA_FASE[enMarcha.fase])]),
      ...(resultado?.acaba === 'mal' ? [compilada('Mensaje', resultado.mensaje)] : []),
    ],
    partes: [],
    relaciones,
  };
}

function examinarCompilado(estado: Estado, clase: ClaseGenerica, id: string): PiezaViva | null {
  for (const paso of compiladosDe(estado, clase)) {
    if (paso.que === 'metodo' && enId(paso.metodo.metodo.nombre) === id) {
      return examinarMetodo(clase, paso.metodo);
    }
    if (paso.que === 'puente' && idDePuente(paso.puente) === id) return examinarPuente(clase, paso.puente);
  }
  return null;
}

export function examinar(estado: Estado, id: IdPieza): PiezaViva | null {
  const [grupo, segundo, tercero, sobra] = id.split('/');
  if (sobra !== undefined) return null;
  if (grupo === 'codigo' || grupo === 'clases') {
    if (segundo === undefined) return grupo === 'codigo' ? examinarCodigo(estado) : examinarClases(estado);
    const clase = escritas(estado).find(({ nombre }) => enId(nombre) === segundo);
    if (clase === undefined) return null;
    if (tercero === undefined) {
      return grupo === 'codigo' ? examinarEscrita(clase) : examinarClase(estado, clase);
    }
    return grupo === 'codigo'
      ? examinarMetodoEscrito(estado, clase, tercero)
      : examinarCompilado(estado, clase, tercero);
  }
  if (tercero !== undefined) return null;
  if (grupo === 'objeto') {
    if (segundo === undefined) return examinarObjeto(estado);
    if (segundo === 'dentro') return examinarDentro(estado);
    return segundo === 'cuenta' ? examinarCuenta(estado) : null;
  }
  if (grupo !== 'lineas') return null;
  if (segundo === undefined) return examinarLineas(estado);
  const [, numero] = /^linea-([1-9]\d*)$/u.exec(segundo) ?? [];
  return numero === undefined ? null : examinarLinea(estado, Number(numero));
}
