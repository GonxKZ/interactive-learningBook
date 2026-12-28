import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'funcion-intrinseca-de-cuda',
  nombre: 'función intrínseca de CUDA',
  ingles: 'CUDA intrinsic function',
  variantes: ['función intrínseca', 'funciones intrínsecas', 'intrínseca', 'intrínsecas', 'CUDA intrinsic'],
  necesidad:
    'Una GPU trae un circuito que da senos y exponenciales aproximados. `sinf` corrige el resultado para casi cualquier número, y ese trabajo sobra cuando ya sabes que tus ángulos son pequeños y te vale menos precisión.',
  definicion:
    'Función que empieza por dos guiones bajos y que el compilador traduce a muy pocas instrucciones, a menudo a las del propio circuito. Es más rápida que la del mismo nombre sin guiones, se equivoca más y admite menos números.',
  frontera:
    'La cota de error solo vale en el intervalo que dice la guía. Fuera de él, `__sinf` no avisa ni se niega.',
  falsosAmigos: [
    {
      palabra: 'intrinsic',
      idioma: 'en',
      aclaracion:
        'En C++ para la CPU se llama así a las funciones que dan acceso a una instrucción concreta, como las de SIMD. Aquí algunas son una instrucción y otras son varias.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'ulp',
      vinculo: 'presupone',
      explicacion: 'Es la unidad con la que se da el error de las funciones corrientes.',
    },
  ],
  citas: [{ recurso: '17-2026-nvidia-cuda-programming-guide-13-5', lugar: '§5.6.9.2 y tabla 65' }],
});
