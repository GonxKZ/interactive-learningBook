import { describe, expect, it } from 'vitest';
import { faltasDeTexto } from './texto.ts';

describe('faltas evidentes de un texto', () => {
  it.each([
    ['frase', 'El hilo 1 entra en la sección crítica.'],
    ['frase', '`malloc` devuelve un bloque de 32 bytes.'],
    ['frase', '¿Quién llega antes? Nadie lo sabe.'],
    ['frase', 'Lee «x» y obtiene 0, como dice la norma (§6.7.3).'],
    ['frase', 'Lo invalida: ahora solo la tiene el núcleo 1:'],
    ['frase', 'El contador vale 0,1 tras la suma; el [[semaforo|semáforo]] sigue a 1.'],
    ['frase', 'Ejecuta `if (a != b) x = a ? 1 : 2;` sin esperar.'],
    ['frase', '*Nadie* espera… y el hilo 2 pasa.'],
    ['frase', 'Ejecuta `echo a — b` tal como está escrito.'],
    ['rotulo', 'El hilo 1 ejecuta `x = 1`'],
    ['rotulo', '¿Quién gana?'],
    ['rotulo', '3 accesos seguidos'],
    ['rotulo', 'x86-TSO, con su búfer'],
    ['rotulo', 'x86-64 frente a AArch64'],
    ['frase', 'vLLM reparte la memoria en páginas.'],
    ['pregunta', '¿Cuántas veces entrará el hilo 2?'],
    ['pregunta', '¿Pueden leer cero los dos «hilos»?'],
    ['nombre', 'un solo escritor o muchos lectores'],
    ['nombre', 'ciclo 40'],
    ['valor', 'M'],
    ['valor', '0x7fff_ffff'],
    ['valor', 'I I'],
  ] as const)('una %s bien escrita no tiene faltas: %s', (forma, texto) => {
    expect(faltasDeTexto(texto, forma)).toEqual([]);
  });

  it.each([
    ['frase', '', 'no tiene texto'],
    ['valor', '   ', 'no tiene texto'],
    ['frase', ' El hilo espera.', 'empieza o acaba con espacios'],
    ['valor', 'M ', 'empieza o acaba con espacios'],
    ['frase', 'El hilo  espera.', 'tiene dos espacios seguidos'],
    ['frase', 'El hilo espera — y nada más.', 'usa la raya (—), que el libro no usa'],
    ['frase', 'El hilo usa `x.', 'tiene mal el marcado: falta un acento grave para cerrar el código'],
    ['frase', 'El hilo «espera.', 'abre «, pero no lo cierra'],
    ['frase', 'El hilo espera».', 'cierra », pero no lo abre'],
    ['frase', 'El hilo (el 2 espera.', 'abre (, pero no lo cierra'],
    ['frase', 'Quién llega antes?', 'cierra ?, pero no lo abre'],
    ['frase', '¡El hilo espera.', 'abre ¡, pero no lo cierra'],
    ['frase', 'El hilo espera , y el otro no.', 'tiene un espacio antes de «,»'],
    ['frase', 'El hilo espera,y el otro no.', 'no deja espacio después de «,»'],
    ['frase', 'El hilo espera la la señal.', 'repite «la la»'],
    ['frase', 'La transicion acaba bien.', 'escribe «transicion» sin tilde'],
    ['frase', 'Tambien espera el hilo 2.', 'escribe «Tambien» sin tilde'],
    ['frase', 'el hilo espera.', 'empieza en minúscula'],
    ['frase', 'El hilo espera', 'no acaba en punto'],
    ['frase', 'El hilo ejecuta `x = 1`', 'no acaba en punto'],
    ['rotulo', 'el hilo 1 avanza', 'empieza en minúscula'],
    ['rotulo', 'El hilo 1 avanza.', 'acaba en punto, y un rótulo no lo lleva'],
    ['nombre', 'un solo escritor.', 'acaba en punto, y un nombre no lo lleva'],
    ['pregunta', 'Cuántas veces entrará?', 'no va entre «¿» y «?»'],
    ['pregunta', '¿cuántas veces entrará?', 'empieza en minúscula'],
    ['rotulo', '«ñandú» y el hilo 2', 'empieza en minúscula'],
    ['rotulo', 'e', 'empieza en minúscula'],
  ] as const)('una %s «%s» tiene la falta «%s»', (forma, texto, falta) => {
    expect(faltasDeTexto(texto, forma)).toContain(falta);
  });

  it('no busca faltas dentro del código ni en los nombres de los términos', () => {
    expect(faltasDeTexto('Llama a `transicion  la la ,x` y sigue.', 'frase')).toEqual([]);
    expect(faltasDeTexto('Mira el [[linea-de-cache]] de al lado.', 'frase')).toEqual([]);
  });

  it('lo que se cita entre comillas es de otro, y sus signos no son de la frase', () => {
    for (const signo of ['?', '¿', '!', '¡', '(', ')', ',', ';', '—', '«', '»']) {
      expect(faltasDeTexto(`Se lee el signo «${signo}», que es el primero.`, 'frase')).toEqual([]);
      expect(faltasDeTexto(`Y al final queda «a${signo}b».`, 'frase')).toEqual([]);
    }
    expect(faltasDeTexto('El texto es «el agua  de la la casa».', 'frase')).toEqual([]);
    expect(faltasDeTexto('Dice «se lee «?» y nada más», y sigue.', 'frase')).toEqual([]);
    expect(faltasDeTexto('Se lee «ñ», y falta algo?', 'frase')).toEqual(['cierra ?, pero no lo abre']);
    expect(faltasDeTexto('Se lee «ñ» —o eso parece.', 'frase')).toEqual([
      'usa la raya (—), que el libro no usa',
    ]);
    expect(faltasDeTexto('El valor es «undefined».', 'frase')).toEqual(['deja «undefined» a la vista']);
  });

  it('en lo citado sí se notan una tilde que falta y una comilla sin cerrar', () => {
    expect(faltasDeTexto('Es «un nucleo que no espera».', 'frase')).toEqual(['escribe «nucleo» sin tilde']);
    expect(faltasDeTexto('Se lee «a y luego «b».', 'frase')).toEqual(['abre «, pero no lo cierra']);
    expect(faltasDeTexto('Se lee «a» y luego b».', 'frase')).toEqual(['cierra », pero no lo abre']);
  });

  it('las tildes se exigen en palabras que nunca se escriben sin ella', () => {
    for (const correcta of [
      'La posición cambia.',
      'Las posiciones cambian.',
      'Así pasa.',
      'Mas no llega.',
      'Un ion de sodio.',
      'La sesión de `session` acaba.',
    ]) {
      expect(faltasDeTexto(correcta, 'frase')).toEqual([]);
    }
    for (const mal of [
      'Ademas sigue.',
      'Ahi esta.',
      'Alli sigue.',
      'Aqui sigue.',
      'El arbol crece.',
      'Asi pasa.',
      'Vuelve atras.',
      'El codigo corre.',
      'Los codigos corren.',
      'Pasa despues.',
      'Va detras.',
      'Es dificil.',
      'Es facil.',
      'Memoria fisica.',
      'Bloque fisico.',
      'No ocurre jamas.',
      'Una linea entera.',
      'Dos lineas enteras.',
      'Puerta logica.',
      'Bloque logico.',
      'Un metodo limpio.',
      'Dos metodos limpios.',
      'El nucleo 0.',
      'Dos nucleos.',
      'Quiza vuelva.',
      'Quizas vuelva.',
      'Cache rapida.',
      'Acceso rapido.',
      'El semaforo espera.',
      'Dos semaforos.',
      'Segun la norma.',
      'Tambien espera.',
      'A traves del bus.',
      'Una unica copia.',
      'Un unico escritor.',
      'Es util.',
      'La version 2.',
      'Una accion.',
      'La conexion.',
    ]) {
      expect(faltasDeTexto(mal, 'frase')).toHaveLength(1);
    }
  });

  it('cubre bordes de forma, repeticiones con dos espacios y preguntas sin cierre', () => {
    expect(faltasDeTexto('libre', 'valor')).toEqual([]);
    expect(faltasDeTexto('El hilo espera la  la señal.', 'frase')).toContain('repite «la  la»');
    expect(faltasDeTexto('¿Cuántas veces entrará', 'pregunta')).toContain('no va entre «¿» y «?»');
    expect(faltasDeTexto('El hilo espera. ', 'frase')).toEqual(['empieza o acaba con espacios']);
  });

  it('señala huecos de plantilla como undefined, NaN, Infinity y [object Object] fuera del código', () => {
    expect(faltasDeTexto('El hilo undefined suma uno y la cuenta pasa a NaN.', 'frase')).toEqual([
      'deja «undefined» a la vista',
      'deja «NaN» a la vista',
    ]);
    expect(faltasDeTexto('NaN', 'valor')).toEqual(['deja «NaN» a la vista']);
    expect(faltasDeTexto('undefined ns', 'valor')).toEqual(['deja «undefined» a la vista']);
    expect(faltasDeTexto('Infinity ns', 'nombre')).toEqual(['deja «Infinity» a la vista']);
    expect(faltasDeTexto('-Infinity', 'valor')).toEqual(['deja «Infinity» a la vista']);
    expect(faltasDeTexto('El valor es \\[object Object\\].', 'frase')).toContain(
      'deja «[object Object]» a la vista',
    );
    expect(faltasDeTexto('El valor es \\[object Map\\].', 'frase')).toEqual([
      'deja «[object Map]» a la vista',
    ]);
    expect(faltasDeTexto('[object Object]', 'valor')).toContain('deja «[object Object]» a la vista');
    expect(faltasDeTexto('El hilo undefined tiene valor undefined.', 'frase')).toEqual([
      'deja «undefined» a la vista',
    ]);
  });

  it('admite esos nombres dentro de código y no confunde palabras normales', () => {
    for (const [forma, texto] of [
      ['frase', '`malloc` devuelve un puntero.'],
      ['frase', '0x7fff es la última dirección.'],
      ['nombre', 'ciclo 40'],
      ['frase', 'La caché L1 entrega el dato al núcleo.'],
      ['frase', 'Si falta un valor sale `undefined`, `NaN`, `Infinity` o `[object Object]`.'],
      ['valor', '`NaN`'],
      ['frase', 'Tarda 10 nanosegundos.'],
      ['frase', 'El valor NaN1, 1NaN, xundefined o undefined_dato no se confunde.'],
    ] as const) {
      expect(faltasDeTexto(texto, forma)).toEqual([]);
    }
  });
});
