import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'generador-basado-en-contador',
  nombre: 'generador basado en un contador',
  ingles: 'counter-based random number generator',
  variantes: ['generadores basados en un contador', 'generador por contador', 'counter-based RNG', 'Philox'],
  necesidad:
    'En un generador corriente, cada número sale del anterior. Con cien mil hilos, o van en fila o cada uno guarda su propio estado, y hay que asegurarse de que sus secuencias no se solapan.',
  definicion:
    'Función que recibe un número de turno y una semilla y devuelve unos bits que parecen al azar. Los del turno mil se calculan sin haber calculado los anteriores, y con los mismos dos datos salen iguales en cualquier máquina.',
  frontera:
    'No tiene estado, así que evitar repeticiones es cosa de quien la llama. Dos hilos con el mismo turno y la misma semilla sacan los mismos números. Tampoco sirve para claves ni contraseñas.',
  falsosAmigos: [
    {
      palabra: 'counter',
      idioma: 'en',
      aclaracion:
        'El contador es la entrada de la función. Lo lleva quien la llama, y puede ir en cualquier orden.',
    },
  ],
  lenguajes: {
    c: { noExiste: 'La biblioteca estándar solo trae `rand`, que guarda un estado.' },
    cpp: {
      como: 'Desde C++26 está en `<random>`.',
      codigo: 'std::philox4x32 g(1234);\ng.set_counter({0, 0, 0, turno});',
    },
    java: {
      noExiste:
        'No trae ninguno con este nombre. `SplittableRandom` resuelve el mismo problema dando un generador distinto a cada hilo.',
    },
    python: {
      noExiste:
        'El módulo `random` usa Mersenne Twister, que tiene estado. NumPy sí trae `np.random.Philox`.',
    },
    rust: { noExiste: 'La biblioteca estándar no trae números al azar. Hay paquetes que sí.' },
    cuda: {
      como: 'cuRAND trae Philox, para llenar un array desde fuera o para llamarlo dentro de un kernel.',
      codigo: 'uint4 r = curand_Philox4x32_10(turno, semilla);',
    },
  },
  vecinos: [
    {
      termino: 'funcion-pura',
      vinculo: 'es-un',
      explicacion: 'Lo que devuelve solo depende de lo que recibe.',
    },
  ],
  citas: [
    { recurso: '17-2026-nvidia-curand-13-5', lugar: '§2.1 y §3.1.3' },
    { recurso: '07-spec-2026-wg21-cpp26-n5050', lugar: '[rand.eng.philox]' },
  ],
});
