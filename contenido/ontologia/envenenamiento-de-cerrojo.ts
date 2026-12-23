import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'envenenamiento-de-cerrojo',
  nombre: 'envenenamiento',
  ingles: 'lock poisoning',
  variantes: ['envenenamiento de cerrojo', 'cerrojo envenenado', 'lock poisoning', 'poisoned lock'],
  necesidad:
    'Un hilo quita dinero de una cuenta y, antes de ponerlo en la otra, algo falla. El cerrojo se suelta solo, y el siguiente que entra encuentra las cuentas mal sin saberlo.',
  definicion:
    'Marca que se queda puesta en un `Mutex` de Rust cuando un hilo entra en pánico mientras lo tenía. A partir de ahí, `lock` devuelve un error, con los datos dentro por si alguien sabe arreglarlos.',
  frontera:
    'No quiere decir que los datos estén mal. Quiere decir que quien los estaba cambiando no terminó.',
  falsosAmigos: [
    {
      palabra: 'envenenar',
      idioma: 'es',
      aclaracion:
        'Envenenar una caché o un DNS es meter datos falsos a propósito. Aquí no hay nadie con mala idea.',
    },
  ],
  lenguajes: {
    c: { como: 'Los cerrojos `robust` de POSIX avisan con `EOWNERDEAD` si el hilo que los tenía murió.' },
    cpp: { noExiste: '`std::mutex` se suelta al salir con una excepción y no avisa al siguiente.' },
    java: {
      noExiste: '`synchronized` suelta el cerrojo al salir con una excepción y no avisa al siguiente.',
    },
    python: { noExiste: '`with cerrojo` lo suelta al salir con una excepción y no avisa al siguiente.' },
    rust: {
      como: '`lock` devuelve un `Result`. Casi todos los programas hacen `unwrap`, y el pánico pasa de un hilo a otro.',
      codigo: 'let dentro = cuentas.lock().unwrap();',
    },
    cuda: { noExiste: 'No hay pánicos ni excepciones.' },
  },
  vecinos: [{ termino: 'cerrojo', vinculo: 'presupone', explicacion: 'Es algo que le pasa a un cerrojo.' }],
  citas: [{ recurso: '10-2023-bos-basics', lugar: '«Lock Poisoning»' }],
});
