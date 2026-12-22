/** Lo que se puede señalar en el dibujo y cómo está cada cosa en un instante. */
import type { PiezaViva, RelacionViva } from '#dominio/laboratorios/nucleo/motor.ts';
import { BYTES_DEL_PROGRAMA, DEL_NUCLEO, DEL_TEXTO, REGISTROS, codigoDe } from './maquina.ts';
import type { Estado, Registro } from './maquina.ts';
import { describirPaso, enHexadecimal, enTexto } from './textos.ts';

export const PRIMER_NIVEL = ['programa', 'procesador', 'nucleo', 'memoria', 'pantalla'] as const;

const idDe = (registro: Registro): string => `registro-${registro}`;

/** Unos bytes como se leen en la página: el salto de línea se ve, y los ceros del final se cuentan. */
function mostrar(bytes: string): string {
  const texto = bytes.replace(/\0+$/u, '');
  const ceros = bytes.length - texto.length;
  const escrito = texto === '' ? '' : `\`${texto.replaceAll('\n', '⏎')}\``;
  const cola = ceros === 0 ? '' : `${ceros} ${ceros === 1 ? 'cero' : 'ceros'}`;
  return [escrito, cola].filter((parte) => parte !== '').join(' y ');
}

function decirPrograma(estado: Estado): string {
  const { terminado, estrellado, resultado, errno, tarea, configuracion, linea } = estado;
  if (estrellado) return 'parado con todo lo demás';
  if (resultado !== null) {
    return errno === null
      ? `ha recibido ${enTexto(resultado)}`
      : `ha recibido ${enTexto(resultado)}, y \`errno\` vale ${errno}`;
  }
  if (terminado) return 'terminado';
  if (tarea !== null) return 'espera la respuesta';
  const instruccion = codigoDe(configuracion)[linea];
  return instruccion === undefined ? 'mira la respuesta' : `va por \`${instruccion.texto}\``;
}

const QUE_LLEVA: Readonly<Record<Registro, { nombre: string; explicacion: string }>> = {
  rax: {
    nombre: 'Registro `rax`',
    explicacion: 'Lleva el número de la petición a la ida y la respuesta a la vuelta.',
  },
  rdi: { nombre: 'Registro `rdi`', explicacion: 'Lleva el primer argumento. En `write`, el descriptor.' },
  rsi: {
    nombre: 'Registro `rsi`',
    explicacion: 'Lleva el segundo argumento. En `write`, la dirección del primer byte.',
  },
  rdx: { nombre: 'Registro `rdx`', explicacion: 'Lleva el tercer argumento. En `write`, cuántos bytes.' },
  rcx: {
    nombre: 'Registro `rcx`',
    explicacion: 'No lo toca el programa. `syscall` guarda aquí a dónde hay que volver.',
  },
  r11: {
    nombre: 'Registro `r11`',
    explicacion:
      'No lo toca el programa. `syscall` guarda aquí las banderas, entre ellas la de las interrupciones.',
  },
};

function relacionesDe({ registros, respuesta }: Estado, registro: Registro): readonly RelacionViva[] {
  const valor = registros[registro];
  if (valor === 0) return [];
  switch (registro) {
    case 'rax':
      return respuesta === null
        ? [{ tipo: 'apunta', hacia: 'nucleo/tabla', explicacion: 'Es el número de una fila de esa tabla.' }]
        : [];
    case 'rdi':
      return [
        {
          tipo: 'apunta',
          hacia: 'nucleo/descriptores',
          explicacion: 'Es un número de esa lista. El programa no sabe qué hay detrás.',
        },
      ];
    case 'rsi':
      if (valor === DEL_TEXTO)
        return [{ tipo: 'apunta', hacia: 'memoria', explicacion: 'Es la dirección del primer byte.' }];
      return valor === DEL_NUCLEO
        ? [{ tipo: 'apunta', hacia: 'nucleo', explicacion: 'Es una dirección de la memoria del núcleo.' }]
        : [];
    case 'rdx':
      return [
        { tipo: 'describe', hacia: 'memoria', explicacion: 'Dice cuántos bytes hay que coger de allí.' },
      ];
    case 'rcx':
      return [
        { tipo: 'apunta', hacia: 'programa', explicacion: 'Es la instrucción que va detrás de `syscall`.' },
      ];
    case 'r11':
      return [];
  }
}

function examinarRegistro(estado: Estado, registro: Registro): PiezaViva {
  const valor = estado.registros[registro];
  const enHexa = valor !== 0 && (registro === 'rsi' || registro === 'rcx' || registro === 'r11');
  return {
    id: idDe(registro),
    padre: 'procesador',
    ...QUE_LLEVA[registro],
    valor: enHexa ? enHexadecimal(valor) : enTexto(valor),
    partes: [],
    relaciones: relacionesDe(estado, registro),
  };
}

function examinarParteDelNucleo(estado: Estado, id: string): PiezaViva | null {
  const { guardados, bufer, configuracion } = estado;
  const comun = { id, padre: 'nucleo', partes: [], relaciones: [] };
  switch (id) {
    case 'nucleo/tabla':
      return {
        ...comun,
        nombre: 'Tabla de peticiones',
        valor: '1, 39 y 60',
        explicacion:
          'Una función del núcleo por cada número. Linux tiene unos cientos, y aquí están `write`, `getpid` y `exit`.',
      };
    case 'nucleo/descriptores':
      return {
        ...comun,
        nombre: 'Descriptores del programa',
        valor: '1 y 2',
        explicacion: 'La lista de lo que este programa tiene abierto. Cada programa tiene la suya.',
        relaciones: [{ tipo: 'apunta', hacia: 'pantalla', explicacion: 'Los dos llevan al mismo sitio.' }],
      };
    case 'nucleo/guardados':
      return guardados === null
        ? null
        : {
            ...comun,
            nombre: 'Registros guardados',
            valor: `\`rax\` = ${enTexto(guardados.rax)}`,
            explicacion:
              'La copia que ha hecho el núcleo en su pila. La respuesta se escribe aquí, y llega al programa cuando se restauran.',
            relaciones: [
              {
                tipo: 'copia',
                hacia: 'procesador',
                explicacion: 'Son los registros tal como estaban al entrar.',
              },
            ],
          };
    case 'nucleo/bufer':
      return bufer === ''
        ? null
        : {
            ...comun,
            nombre: 'Copia del texto',
            valor: mostrar(bufer),
            explicacion:
              'Los bytes que se van a escribir. El núcleo trabaja con su copia y no con la del programa.',
            relaciones: [
              configuracion.direccion === 'nucleo'
                ? {
                    tipo: 'copia',
                    hacia: 'nucleo',
                    explicacion: 'Han salido de la memoria del propio núcleo.',
                  }
                : { tipo: 'copia', hacia: 'memoria', explicacion: 'Han salido de la memoria del programa.' },
            ],
          };
    default:
      return null;
  }
}

const PARTES_DEL_NUCLEO = ['nucleo/tabla', 'nucleo/descriptores', 'nucleo/guardados', 'nucleo/bufer'];

function examinarDePrimerNivel(estado: Estado, id: string): PiezaViva | null {
  const { nivel, tarea, terminado, estrellado, pantalla } = estado;
  const comun = { id, padre: null, partes: [], relaciones: [] };
  switch (id) {
    case 'programa':
      return {
        ...comun,
        nombre: 'Programa',
        valor: decirPrograma(estado),
        explicacion:
          'Prepara los registros, cruza y espera. La respuesta la mira la función de la biblioteca.',
        relaciones:
          tarea === null
            ? []
            : [{ tipo: 'espera', hacia: 'nucleo', explicacion: 'No avanza hasta que el núcleo vuelva.' }],
      };
    case 'procesador':
      return {
        ...comun,
        nombre: 'Procesador',
        valor: terminado ? 'parado' : `ejecuta el ${nivel === 0 ? 'núcleo' : 'programa'}`,
        explicacion: 'Los registros son los mismos para el programa y para el núcleo. No hay otro juego.',
        partes: ['procesador/nivel', ...REGISTROS.map(idDe)],
      };
    case 'nucleo':
      return {
        ...comun,
        nombre: 'Núcleo',
        valor: estrellado
          ? 'estrellado'
          : tarea === null
            ? 'parado'
            : describirPaso(estado).replace(/^El/u, 'el'),
        explicacion: 'Recibe unos números en los registros y no se fía de ninguno.',
        partes: PARTES_DEL_NUCLEO.filter((parte) => examinarParteDelNucleo(estado, parte) !== null),
      };
    case 'memoria':
      return {
        ...comun,
        nombre: 'Memoria del programa',
        valor: `${BYTES_DEL_PROGRAMA.length} bytes con algo escrito`,
        explicacion: `A partir de ${enHexadecimal(DEL_TEXTO)} hay ${mostrar(BYTES_DEL_PROGRAMA)}. Son dos textos seguidos, y nada marca dónde acaba el primero. El resto de la página son ceros.`,
      };
    case 'pantalla':
      return {
        ...comun,
        nombre: 'Pantalla',
        valor: pantalla === '' ? 'vacía' : mostrar(pantalla),
        explicacion: 'Lo que ha salido. Los ceros no se ven en una terminal, pero también se han mandado.',
      };
    default:
      return null;
  }
}

export function examinar(estado: Estado, id: string): PiezaViva | null {
  if (id === 'procesador/nivel') {
    return {
      id,
      padre: 'procesador',
      nombre: 'Nivel',
      valor: estado.nivel === 0 ? '0, el del núcleo' : '3, el de los programas',
      explicacion:
        'Con qué permiso trabaja el procesador. Cambia dentro de `syscall` y de `sysret`, a la vez que el salto.',
      partes: [],
      relaciones: [],
    };
  }
  const registro = REGISTROS.find((candidato) => idDe(candidato) === id);
  if (registro !== undefined) return examinarRegistro(estado, registro);
  return examinarDePrimerNivel(estado, id) ?? examinarParteDelNucleo(estado, id);
}

/** Todas las piezas que puede haber, existan o no en este instante. */
export const TODAS: readonly string[] = [
  ...PRIMER_NIVEL,
  'procesador/nivel',
  ...REGISTROS.map(idDe),
  ...PARTES_DEL_NUCLEO,
];
