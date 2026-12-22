/* Lo que se ven entre sí el código que sale de un programa de L y el anfitrión que lo ejecuta. */
#ifndef L_RT_H
#define L_RT_H

#include <stdint.h>

typedef struct {
    int64_t bytes;
    char letras[];
} LTexto;

typedef struct {
    int64_t id;
    double x, y, vx, vy;
    int64_t edad;
} LParticula;

/* Una función del programa que el anfitrión puede llamar. */
typedef struct {
    const LTexto *nombre;
    void *codigo;
    int64_t niveles;
    int32_t linea, columna;
} LEntrada;

enum {
    L_DESBORDAMIENTO = 1,
    L_DIVISION_POR_CERO,
    L_CONVERSION_INVALIDA,
    L_PRESUPUESTO_AGOTADO,
    L_PILA_AGOTADA,
    L_ID_CAMBIADO
};

/* Esto lo pone el anfitrión y lo usa el programa. */
extern int64_t l_presupuesto, l_niveles;
extern int32_t l_linea, l_columna;
extern const double l_radio, l_lado;
_Noreturn void l_error(int32_t clase, int32_t linea, int32_t columna);
void *l_reserva(int64_t bytes);
void l_escribe(const LTexto *texto, int32_t linea, int32_t columna);
LTexto *l_texto_e(int64_t numero);
LTexto *l_texto_n(double numero);
LTexto *l_une(const LTexto *a, const LTexto *b, int32_t linea, int32_t columna);
_Bool l_iguales(const LTexto *a, const LTexto *b, int32_t linea, int32_t columna);

/* Esto lo pone el programa y lo usa el anfitrión. */
extern void (*const l_declaraciones[])(void);
extern const int64_t l_cuantas_declaraciones;
extern const LEntrada l_principal;
extern const LEntrada l_reglas[];
extern const int64_t l_cuantas_reglas;

#endif
