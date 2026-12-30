import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'sync',
  nombre: 'Sync',
  ingles: 'Sync',
  variantes: ['Sync'],
  necesidad:
    'Una `Cell` se cambia con una referencia compartida, sin avisar a nadie. Con un hilo no pasa nada. Con dos mirando la misma, hay una carrera.',
  definicion:
    'Rasgo de Rust que tienen los tipos que varios hilos pueden mirar a la vez. `T` es `Sync` cuando `&T` es [[send|Send]], es decir, cuando se puede mandar a otro hilo una referencia.',
  frontera:
    'No dice que el tipo tenga un cerrojo. Un `i32` es `Sync` porque a través de una `&` solo se lee.',
  falsosAmigos: [
    {
      palabra: 'sync',
      idioma: 'en',
      aclaracion:
        'La orden `sync` de Unix escribe en el disco lo que estaba pendiente. No tiene nada que ver.',
    },
  ],
  lenguajes: {
    c: { noExiste: 'Nadie lo comprueba. Lo dice, con suerte, la documentación de cada tipo.' },
    cpp: {
      como: 'La biblioteca estándar promete que las funciones `const` se pueden llamar desde varios hilos. En los tipos propios es una costumbre, y no la comprueba nadie.',
    },
    java: { como: 'Se dice que una clase es segura entre hilos, y se escribe en su documentación.' },
    python: { noExiste: 'Nadie lo comprueba. Lo dice, con suerte, la documentación de cada tipo.' },
    rust: {
      como: 'Se escribe como límite. No tiene métodos.',
      codigo: 'static TARIFAS: Mutex<Vec<u32>> = Mutex::new(Vec::new());',
    },
    cuda: { noExiste: 'Nadie lo comprueba. Lo dice, con suerte, la documentación de cada tipo.' },
  },
  vecinos: [
    {
      termino: 'rasgo-automatico',
      vinculo: 'es-un',
      explicacion: 'El compilador lo decide mirando los campos.',
    },
  ],
  citas: [
    { recurso: '10-2026-rust-std-sync', lugar: 'Descripción de `Sync`' },
    { recurso: '10-2014-rfc-0458-send-improvements', lugar: '«Summary»' },
  ],
});
