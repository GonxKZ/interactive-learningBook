import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'metodo-use',
  nombre: 'método USE',
  ingles: 'USE method',
  variantes: [],
  necesidad:
    'Cuando una máquina va mal hay decenas de herramientas, y se suele empezar por la que uno conoce. Lo que esa no enseña se queda sin mirar.',
  definicion:
    'Una lista que se hace antes de abrir ninguna herramienta. Para cada recurso de la máquina se apuntan tres cosas, qué parte del tiempo está ocupado, cuánto trabajo tiene esperando y cuántos errores da.',
  frontera:
    'Encuentra el recurso que limita a la máquina, y no la función del programa que lo gasta. Los problemas que no están en ningún recurso, como un cerrojo mal puesto, se le pueden escapar.',
  falsosAmigos: [
    {
      palabra: 'USE',
      idioma: 'es',
      aclaracion: 'Son las iniciales inglesas de uso, saturación y errores.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'perfil-por-muestreo',
      vinculo: 'se-distingue-de',
      explicacion: 'El perfil mira un programa por dentro. Esto mira la máquina entera, y suele ir antes.',
    },
  ],
  citas: [{ recurso: 'gregg-2026-use-method', lugar: '«Summary»' }],
});
