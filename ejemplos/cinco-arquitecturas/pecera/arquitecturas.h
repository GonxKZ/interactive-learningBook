/*
 * Lo que tienen en común los programas que mueven la pecera: qué es una partícula cuando todavía no
 * está en ninguno, y qué se le puede pedir a cada uno. Vale para C23 y para C++23.
 *
 * Cada programa se crea con las mismas partículas. En cada fotograma da sus posiciones, recibe lo que
 * empujan a cada partícula sus vecinas y las mueve. Las cabeceras (dónde empieza cada array y cuántos
 * hay) están en memoria estática, así que en la dinámica solo hay partículas.
 */
#ifndef ARQUITECTURAS_H
#define ARQUITECTURAS_H

#include <stddef.h>
#include <stdint.h>

/* Bytes que solo lee el dibujo, además del color y la edad: el campo que estorba. */
#ifndef BYTES_FRIOS
#define BYTES_FRIOS 0
#endif
#define PALABRAS_FRIAS (BYTES_FRIOS / 4)

/* Con 1, los programas tienen una cuarta clase de partícula. */
#ifndef CON_BRASA
#define CON_BRASA 0
#endif

enum { CHISPA, HUMO, METRALLA, BRASA };

/* Lo que cada clase guarda para dibujarse, en palabras de 4 bytes. El movimiento no lo lee. */
enum { PROPIAS_CHISPA = 1, PROPIAS_HUMO = 2, PROPIAS_METRALLA = 4, PROPIAS_BRASA = 3 };

struct partida {
    int clase;
    uint32_t id;
    float x, y, vx, vy;
    float fx, fy; /* lo que la empujan sus vecinas en este fotograma */
    float brillo;
    uint32_t color, edad;
};

#ifdef __cplusplus
extern "C" {
#endif

/* `leer` escribe cada partícula en el lugar de su identificador, y `empujar` lee de ahí fx y fy. */
void objetos_crear(const struct partida *p, int cuantas, int barajados, uint32_t semilla);
void objetos_leer(struct partida *por_id);
void objetos_empujar(const struct partida *por_id);
void objetos_fotograma(float lado);
void objetos_tablas(void (*anotar)(int clase, const void *entrada));

void tabla_crear(const struct partida *p, int cuantas);
void tabla_leer(struct partida *por_id);
void tabla_empujar(const struct partida *por_id);
void tabla_fotograma(float lado);
const void *tabla_funciones(void);

void variante_crear(const struct partida *p, int cuantas);
void variante_leer(struct partida *por_id);
void variante_empujar(const struct partida *por_id);
void variante_fotograma(float lado);

void campos_crear(const struct partida *p, int cuantas);
void campos_leer(struct partida *por_id);
void campos_empujar(const struct partida *por_id);
void campos_fotograma(float lado);

void ecs_crear(const struct partida *p, int cuantas);
void ecs_leer(struct partida *por_id);
void ecs_empujar(const struct partida *por_id);
void ecs_fotograma(float lado);

/* Chispas y humo en el ECS, y la metralla como objetos: los dos estilos en el mismo programa. */
void mezcla_crear(const struct partida *p, int cuantas, int barajados, uint32_t semilla);
void mezcla_leer(struct partida *por_id);
void mezcla_empujar(const struct partida *por_id);
void mezcla_fotograma(float lado);

#ifdef __cplusplus
}
#endif

#endif
