/*
 * Lo que tienen en común los programas que mueven la pecera: qué es una partícula cuando todavía no
 * está en ninguno, y qué se le puede pedir a cada uno. Vale para C23 y para C++23.
 *
 * Cada programa se crea con las mismas partículas, mueve un fotograma cuando se lo piden y devuelve
 * sus partículas ordenadas por identificador. Las cabeceras (dónde empieza cada array y cuántos hay)
 * están en memoria estática, así que en la dinámica solo hay partículas.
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

/* Con 1, la pecera tiene una cuarta clase de partícula. */
#ifndef CON_BRASA
#define CON_BRASA 0
#endif

enum { CHISPA, HUMO, METRALLA, BRASA };

/* Lo que cada clase guarda para sí, en palabras de 4 bytes. Tampoco lo lee el paso. */
enum { PROPIAS_CHISPA = 1, PROPIAS_HUMO = 2, PROPIAS_METRALLA = 4, PROPIAS_BRASA = 3 };

struct partida {
    int clase;
    uint32_t id;
    float x, y, vx, vy, brillo;
    uint32_t color, edad;
};

#ifdef __cplusplus
extern "C" {
#endif

void objetos_crear(const struct partida *p, int cuantas, int barajados, uint32_t semilla);
void objetos_fotograma(float lado);
void objetos_leer(struct partida *por_id);
void objetos_tablas(void (*anotar)(int clase, const void *entrada));

void tabla_crear(const struct partida *p, int cuantas);
void tabla_fotograma(float lado);
void tabla_leer(struct partida *por_id);
const void *tabla_funciones(void);

void variante_crear(const struct partida *p, int cuantas);
void variante_fotograma(float lado);
void variante_leer(struct partida *por_id);

void campos_crear(const struct partida *p, int cuantas);
void campos_fotograma(float lado);
void campos_leer(struct partida *por_id);

void ecs_crear(const struct partida *p, int cuantas);
void ecs_fotograma(float lado);
void ecs_leer(struct partida *por_id);

/* Chispas y humo en el ECS, y la metralla como objetos: los dos estilos en el mismo programa. */
void mezcla_crear(const struct partida *p, int cuantas, int barajados, uint32_t semilla);
void mezcla_fotograma(float lado);
void mezcla_leer(struct partida *por_id);

#ifdef __cplusplus
}
#endif

#endif
