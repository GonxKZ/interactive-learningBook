/** Cómo se cuenta con palabras lo que hace el programa, antes y después de hacerlo. */
import type { Narracion } from '#dominio/laboratorios/nucleo/motor.ts';
import { loQueToca } from './maquina.ts';
import type { Hecho } from './maquina.ts';
import type { Accion, Estado, Suceso } from './motor.ts';
import type { Expresion, Orden, Programa } from './sintaxis.ts';

const codigo = (texto: string): string => `\`${texto}\``;

const lineaDe = (linea: number): string => `la línea ${String(linea)}`;

/** Un texto impreso, sin el salto de línea del final, que se da por sabido. */
const impreso = (texto: string): string => codigo(texto.replace(/\n$/u, ''));

const COSAS_QUE_HACER: Readonly<Record<'if' | 'while' | 'for', readonly [string, string]>> = {
  if: ['se cumple, así que entra en el bloque', 'no se cumple, así que se salta el bloque'],
  while: ['se cumple y empieza otra vuelta', 'no se cumple, y el bucle acaba'],
  for: ['se cumple y empieza otra vuelta', 'no se cumple, y el bucle acaba'],
};

function contarHecho(hecho: Hecho): string {
  switch (hecho.clase) {
    case 'crea':
      return hecho.valor === null
        ? `Aparece ${codigo(hecho.nombre)}, todavía sin valor.`
        : `Aparece ${codigo(hecho.nombre)} y empieza valiendo ${codigo(hecho.valor)}.`;
    case 'guarda': {
      const donde = hecho.escrito === hecho.nombre ? 'que' : `que es ${codigo(hecho.nombre)} y`;
      const antes = hecho.antes === null ? 'no tenía valor' : `valía ${codigo(hecho.antes)}`;
      return `Guarda ${codigo(hecho.ahora)} en ${codigo(hecho.escrito)}, ${donde} ${antes}.`;
    }
    case 'mira':
      return `${codigo(hecho.condicion)} ${COSAS_QUE_HACER[hecho.palabra][hecho.cierto ? 0 : 1]}.`;
    case 'calcula':
      return `Calcula ${codigo(hecho.escrito)}.`;
    case 'imprime':
      return `Escribe ${impreso(hecho.texto)}.`;
    case 'llama':
      return `Llama a ${codigo(hecho.funcion)} con ${new Intl.ListFormat('es').format(hecho.argumentos.map(codigo))}.`;
    case 'devuelve': {
      const valor = hecho.valor === null ? '' : `, devuelve ${codigo(hecho.valor)}`;
      return `${codigo(hecho.funcion)} acaba${valor} y se vuelve a ${lineaDe(hecho.vuelveA)}.`;
    }
    case 'termina':
      return `${codigo('main')} devuelve ${codigo(String(hecho.codigo))} y el programa termina.`;
    case 'se-para':
      return `La línea ${String(hecho.linea)} ${hecho.motivo}. La norma no dice qué ocurre a partir de ahí, así que esta máquina se para.`;
  }
}

function contar(suceso: Suceso): string {
  switch (suceso.clase) {
    case 'da-la-vuelta':
      return `Da una vuelta al bucle de ${lineaDe(suceso.linea)}.`;
    case 'sale-del-bucle':
      return `El bucle de ${lineaDe(suceso.linea)} acaba: su condición ya no se cumple.`;
    case 'sin-bucle':
      return `La línea ${String(suceso.linea)} no está dentro de ningún bucle.`;
    case 'sin-vuelta':
      return `Nadie ha llamado a ${codigo(suceso.funcion)} desde el programa, así que no hay adónde volver.`;
    case 'ya-terminado':
      return 'El programa ya ha terminado.';
    case 'ya-parado':
      return `El programa se quedó parado en ${lineaDe(suceso.linea)}.`;
    case 'crea':
    case 'guarda':
    case 'mira':
    case 'calcula':
    case 'imprime':
    case 'llama':
    case 'devuelve':
    case 'termina':
    case 'se-para':
      return contarHecho(suceso);
  }
}

export const narrar = (suceso: Suceso): Narracion => ({ texto: contar(suceso) });

/** ¿Usa esta expresión lo que acaba de devolver otra función? Solo puede estar en lo que se guarda. */
function esperaba(expresion: Expresion): boolean {
  return expresion.clase === 'devuelto' || (expresion.clase === 'guarda' && esperaba(expresion.valor));
}

function describirOrden(orden: Orden, { maquina: { llamadas } }: Estado, programa: Programa): string {
  switch (orden.clase) {
    case 'crea':
      return `Crea ${codigo(orden.nombre)}`;
    case 'calcula': {
      if (!esperaba(orden.expresion)) return `Ejecuta ${codigo(orden.expresion.texto)}`;
      const quien = llamadas.at(-1);
      const anterior = programa.funciones[quien?.funcion ?? '']?.ordenes[(quien?.orden ?? 0) - 1];
      const llamada = anterior?.clase === 'llama' ? anterior.llamada.funcion : '';
      return `Ejecuta ${codigo(orden.expresion.texto)} con lo que ha devuelto ${codigo(llamada)}`;
    }
    case 'llama':
      return `Llama a ${codigo(orden.llamada.texto)}`;
    case 'mira':
      return `Mira si se cumple ${codigo(orden.condicion.texto)}`;
    case 'devuelve': {
      const quien = llamadas.at(-2)?.funcion;
      if (orden.expresion === null) return `Vuelve a ${codigo(quien ?? 'main')}`;
      return `Devuelve ${codigo(orden.expresion.texto)}${quien === undefined ? ' y termina' : ''}`;
    }
    case 'salta':
    case 'olvida':
      return 'Sigue';
  }
}

export function describir({ tipo }: Accion, estado: Estado, programa: Programa): string {
  const toca = loQueToca(programa, estado.maquina);
  if (toca === null) return 'El programa ya ha terminado';
  const { orden, llamada } = toca;
  switch (tipo) {
    case 'sentencia':
      return describirOrden(orden, estado, programa);
    case 'vuelta': {
      if (orden.bucle === null) return 'Aquí no hay ningún bucle';
      const linea = programa.funciones[llamada.funcion]?.ordenes[orden.bucle]?.linea ?? orden.linea;
      return `Termina esta vuelta del bucle de ${lineaDe(linea)}`;
    }
    case 'salir':
      return estado.maquina.llamadas.length > 1
        ? `Sigue hasta que ${codigo(llamada.funcion)} acabe`
        : `${codigo(llamada.funcion)} no tiene adónde volver`;
    case 'final':
      return 'Sigue hasta el final';
  }
}
