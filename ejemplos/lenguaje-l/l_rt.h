#ifndef L_RT_H
#define L_RT_H

#include <stdbool.h>
#include <stdint.h>

typedef struct {
    const char *datos;
    int64_t longitud;
} LTexto;

typedef struct {
    int64_t id;
    double x;
    double y;
    double vx;
    double vy;
    int64_t edad;
} LParticula;

extern int64_t l_presupuesto_valor;
extern int32_t l_llamada_linea_valor;
extern int32_t l_llamada_columna_valor;
extern double l_radio_valor;
extern double l_lado_valor;

void l_reiniciar_presupuesto(void);
void *l_reserva(int64_t tamano, int64_t alineacion);
_Noreturn void l_error(int32_t clase, int32_t linea, int32_t columna);
void l_escribe(const LTexto *texto);
LTexto *l_texto_e(int64_t valor);
LTexto *l_texto_n(double valor);
LTexto *l_texto_b(int32_t valor);
LTexto *l_texto_une(const LTexto *a, const LTexto *b);
bool l_texto_igual(const LTexto *a, const LTexto *b);
int64_t l_ent_de_num(double valor, int32_t linea, int32_t columna);
double l_min_num(double a, double b);
double l_max_num(double a, double b);

/* Símbolos emitidos por cada módulo LLVM de L. */
extern void l_iniciar(void);
extern int32_t l_tiene_principal(void);
extern void l_principal(void);
extern int32_t l_num_reglas(void);
extern const char *l_nombre_regla(int32_t idx);
extern int32_t l_linea_regla(int32_t idx);
extern int32_t l_columna_regla(int32_t idx);
extern LParticula *l_aplicar_regla(int32_t idx, LParticula *p, double dt);

#endif
