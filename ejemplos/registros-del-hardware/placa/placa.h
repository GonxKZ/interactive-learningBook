// Una placa de mentira para Linux en x86-64. Cómo está hecha, en placa.c.
#include <stdint.h>

// Dentro de `ms` milisegundos llega un byte por el puerto serie.
void placa_llega_un_byte_en(int ms, char byte);

// Deja estos avisos anotados en EXTI_PR, como si hubieran cambiado esas patas.
void placa_avisos_pendientes(uint32_t avisos);

// Escribe qué avisos quedan, mirando dentro del periférico y no por el bus.
void placa_ensena_avisos(void);

// Cuando el programa lea ese registro, `otro` se ejecuta en ese mismo instante, una sola vez.
void placa_se_cuela_tras_leer(const volatile uint32_t *registro, void (*otro)(void));

// Escribe una línea en el mismo papel que los accesos.
void placa_dice(const char *texto);
