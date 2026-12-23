import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'inicializacion-constante',
  nombre: 'inicialización constante',
  ingles: 'constant initialization',
  variantes: ['constinit', 'inicialización estática'],
  necesidad:
    'Dos archivos tienen una variable global cada uno, y la segunda se calcula con la primera. Si la primera todavía no tiene su valor cuando le toca a la segunda, el programa empieza con un cero donde debía haber un tres.',
  definicion:
    'La de una variable global o `static` cuyo primer valor ya está en el ejecutable. No hay que ejecutar nada para ponérselo, y lo tiene antes que cualquier código del programa.',
  frontera: 'La variable puede cambiar después. `constinit` obliga a que nazca así y no la hace constante.',
  falsosAmigos: [
    {
      palabra: 'constante',
      idioma: 'es',
      aclaracion: 'Aquí habla del valor con el que nace, y no de que no cambie.',
    },
  ],
  lenguajes: {
    c: {
      como: 'Es la única que hay para las variables globales. `int n = leer();` fuera de una función no compila.',
      codigo: 'int vidas = 3;',
    },
    cpp: {
      como: 'La hace si puede. Con `constinit` se exige.',
      codigo: 'constinit int vidas = calcular_vidas();',
    },
    java: {
      como: 'Solo la tienen las constantes de números y textos. Lo demás se rellena al cargar la clase.',
    },
    python: {
      noExiste: 'Un módulo se ejecuta de arriba abajo al importarlo, y entonces se da valor a todo.',
    },
    rust: {
      como: 'Una `static` la tiene que tener siempre. Lo que se calcula más tarde se escribe con `LazyLock`.',
      codigo: 'static VIDAS: i32 = calcular_vidas();',
    },
    cuda: { como: 'Una variable `__device__` o `__constant__` tiene que nacer así.' },
  },
  vecinos: [
    {
      termino: 'expresion-constante',
      vinculo: 'presupone',
      explicacion: 'El valor con el que nace tiene que salir de una.',
    },
  ],
  citas: [{ recurso: '07-spec-2023-wg21-cpp23-n4950', lugar: '§6.9.3.2, párr. 2, y §9.2.7' }],
});
