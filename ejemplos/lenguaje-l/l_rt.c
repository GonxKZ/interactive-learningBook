/*
 * Runtime mínimo en C del lenguaje L para enlazar con el LLVM IR emitido por `emisor-llvm.ts`.
 *
 * Incluye: arena con reinicio por llamada, recuperación de errores con `setjmp`/`longjmp`,
 * textos UTF-8 inmutables, formato de `Num` compatible con `Number::toString` de ECMAScript
 * (sección 7.1) y anfitrión de partículas «P» con redondeo binary32 (`float`).
 */
#include "l_rt.h"

#include <inttypes.h>
#include <math.h>
#include <setjmp.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>

#define L_PRESUPUESTO_MAX 1000000LL
#define L_ARENA_BLOQUE (1024 * 1024)

/* Los nombres de símbolos globales con punto coinciden exactamente con el IR emitido. */
int64_t l_presupuesto_valor __asm__("l.presupuesto") = L_PRESUPUESTO_MAX;
int32_t l_llamada_linea_valor __asm__("l.llamada_linea") = 1;
int32_t l_llamada_columna_valor __asm__("l.llamada_columna") = 1;
double l_radio_valor __asm__("l.RADIO") = 1.0;
double l_lado_valor __asm__("l.LADO") = 100.0;

typedef struct ArenaBloque {
    struct ArenaBloque *anterior;
    size_t usado;
    size_t capacidad;
    unsigned char datos[];
} ArenaBloque;

static ArenaBloque *arena_actual = NULL;
static jmp_buf l_salto_error;
static int l_salto_activo = 0;
static int32_t l_err_clase = 0;
static int32_t l_err_linea = 0;
static int32_t l_err_columna = 0;

void l_reiniciar_presupuesto(void) {
    l_presupuesto_valor = L_PRESUPUESTO_MAX;
}

static void arena_liberar_todo(void) {
    while (arena_actual != NULL) {
        ArenaBloque *prev = arena_actual->anterior;
        free(arena_actual);
        arena_actual = prev;
    }
}

void *l_reserva(int64_t tamano, int64_t alineacion) {
    size_t n = tamano <= 0 ? 1u : (size_t)tamano;
    size_t align = alineacion <= 1 ? 1u : (size_t)alineacion;
    if (arena_actual != NULL) {
        size_t pos = (arena_actual->usado + (align - 1u)) & ~(align - 1u);
        if (pos + n <= arena_actual->capacidad) {
            void *p = arena_actual->datos + pos;
            memset(p, 0, n);
            arena_actual->usado = pos + n;
            return p;
        }
    }
    size_t cap = n + align > L_ARENA_BLOQUE ? n + align : L_ARENA_BLOQUE;
    ArenaBloque *b = (ArenaBloque *)malloc(sizeof(ArenaBloque) + cap);
    if (b == NULL) {
        fprintf(stderr, "sin memoria en la arena de L\n");
        abort();
    }
    b->anterior = arena_actual;
    b->capacidad = cap;
    b->usado = n;
    arena_actual = b;
    memset(b->datos, 0, n);
    return b->datos;
}

static const char *nombre_error(int32_t clase) {
    switch (clase) {
        case 1:
            return "desbordamiento";
        case 2:
            return "division-por-cero";
        case 3:
            return "conversion-invalida";
        case 4:
            return "presupuesto-agotado";
        case 5:
            return "id-cambiado";
        default:
            return "error-desconocido";
    }
}

_Noreturn void l_error(int32_t clase, int32_t linea, int32_t columna) {
    l_err_clase = clase;
    l_err_linea = linea;
    l_err_columna = columna;
    if (l_salto_activo) {
        longjmp(l_salto_error, 1);
    }
    fprintf(stderr, "%s (línea %d, columna %d)\n", nombre_error(clase), linea, columna);
    exit(1);
}

void l_escribe(const LTexto *texto) {
    if (texto != NULL && texto->longitud > 0) {
        fwrite(texto->datos, 1, (size_t)texto->longitud, stdout);
    }
    fputc('\n', stdout);
    fflush(stdout);
}

static LTexto *crear_texto_copia(const char *src, size_t len) {
    LTexto *t = (LTexto *)l_reserva((int64_t)sizeof(LTexto), 8);
    char *buf = (char *)l_reserva((int64_t)(len + 1u), 1);
    if (len > 0) memcpy(buf, src, len);
    buf[len] = '\0';
    t->datos = buf;
    t->longitud = (int64_t)len;
    return t;
}

LTexto *l_texto_e(int64_t valor) {
    char buf[32];
    int n = snprintf(buf, sizeof(buf), "%" PRId64, valor);
    return crear_texto_copia(buf, n > 0 ? (size_t)n : 0u);
}

LTexto *l_texto_b(int32_t valor) {
    const char *s = valor != 0 ? "cierto" : "falso";
    return crear_texto_copia(s, strlen(s));
}

/* Formatea un binary64 exactamente como `Number::toString` de ECMAScript (sección 7.1). */
LTexto *l_texto_n(double x) {
    if (isnan(x)) return crear_texto_copia("nan", 3);
    if (isinf(x)) return x > 0.0 ? crear_texto_copia("inf", 3) : crear_texto_copia("-inf", 4);
    if (x == 0.0) return crear_texto_copia("0", 1);

    bool negativo = x < 0.0;
    double ax = fabs(x);
    char cand[64];
    int prec = 16;
    for (int p = 0; p <= 16; p += 1) {
        snprintf(cand, sizeof(cand), "%.*e", p, ax);
        char *fin = NULL;
        double vuelta = strtod(cand, &fin);
        if (vuelta == ax) {
            prec = p;
            break;
        }
    }
    snprintf(cand, sizeof(cand), "%.*e", prec, ax);

    /* Extrae dígitos significativos y exponente base 10. */
    char digitos[32];
    int k = 0;
    const char *p = cand;
    while (*p != '\0' && *p != 'e' && *p != 'E') {
        if (*p >= '0' && *p <= '9') digitos[k++] = *p;
        p += 1;
    }
    int exp10 = (*p == 'e' || *p == 'E') ? (int)strtol(p + 1, NULL, 10) : 0;
    while (k > 1 && digitos[k - 1] == '0') k -= 1;
    digitos[k] = '\0';

    int n = exp10 + 1;
    char out[64];
    size_t pos = 0;
    if (negativo) out[pos++] = '-';

    if (k <= n && n <= 21) {
        memcpy(out + pos, digitos, (size_t)k);
        pos += (size_t)k;
        for (int i = 0; i < n - k; i += 1) out[pos++] = '0';
    } else if (0 < n && n <= 21) {
        memcpy(out + pos, digitos, (size_t)n);
        pos += (size_t)n;
        out[pos++] = '.';
        memcpy(out + pos, digitos + n, (size_t)(k - n));
        pos += (size_t)(k - n);
    } else if (-6 < n && n <= 0) {
        out[pos++] = '0';
        out[pos++] = '.';
        for (int i = 0; i < -n; i += 1) out[pos++] = '0';
        memcpy(out + pos, digitos, (size_t)k);
        pos += (size_t)k;
    } else {
        out[pos++] = digitos[0];
        if (k > 1) {
            out[pos++] = '.';
            memcpy(out + pos, digitos + 1, (size_t)(k - 1));
            pos += (size_t)(k - 1);
        }
        int e = n - 1;
        pos += (size_t)snprintf(out + pos, sizeof(out) - pos, "e%+d", e);
    }
    out[pos] = '\0';
    return crear_texto_copia(out, pos);
}

LTexto *l_texto_une(const LTexto *a, const LTexto *b) {
    size_t la = a != NULL && a->longitud > 0 ? (size_t)a->longitud : 0u;
    size_t lb = b != NULL && b->longitud > 0 ? (size_t)b->longitud : 0u;
    LTexto *res = (LTexto *)l_reserva((int64_t)sizeof(LTexto), 8);
    char *buf = (char *)l_reserva((int64_t)(la + lb + 1u), 1);
    if (la > 0) memcpy(buf, a->datos, la);
    if (lb > 0) memcpy(buf + la, b->datos, lb);
    buf[la + lb] = '\0';
    res->datos = buf;
    res->longitud = (int64_t)(la + lb);
    return res;
}

bool l_texto_igual(const LTexto *a, const LTexto *b) {
    if (a == b) return true;
    if (a == NULL || b == NULL) return false;
    if (a->longitud != b->longitud) return false;
    if (a->longitud == 0) return true;
    return memcmp(a->datos, b->datos, (size_t)a->longitud) == 0;
}

int64_t l_ent_de_num(double valor, int32_t linea, int32_t columna) {
    if (isnan(valor) || isinf(valor) || valor < -9223372036854775808.0 ||
        valor >= 9223372036854775808.0) {
        l_error(3, linea, columna);
    }
    return (int64_t)valor;
}

double l_min_num(double a, double b) {
    if (isnan(a) || isnan(b)) return NAN;
    if (a == 0.0 && b == 0.0) return (signbit(a) || signbit(b)) ? -0.0 : 0.0;
    return a < b ? a : b;
}

double l_max_num(double a, double b) {
    if (isnan(a) || isnan(b)) return NAN;
    if (a == 0.0 && b == 0.0) return (signbit(a) && signbit(b)) ? -0.0 : 0.0;
    return a > b ? a : b;
}

#ifndef L_SIN_MAIN
static LParticula redondear_particula(LParticula p) {
    LParticula r;
    r.id = p.id;
    r.x = (double)(float)p.x;
    r.y = (double)(float)p.y;
    r.vx = (double)(float)p.vx;
    r.vy = (double)(float)p.vy;
    r.edad = p.edad;
    return r;
}

static int ejecutar_particulas(int argc, char **argv) {
    if (argc < 5) {
        fprintf(stderr, "uso: --particulas <dt> <radio> <lado> <id,x,y,vx,vy,edad>...\n");
        return 2;
    }
    double dt = strtod(argv[2], NULL);
    l_radio_valor = strtod(argv[3], NULL);
    l_lado_valor = strtod(argv[4], NULL);

    l_salto_activo = 1;
    if (setjmp(l_salto_error) != 0) {
        int64_t gastado = L_PRESUPUESTO_MAX - l_presupuesto_valor;
        fprintf(stderr, "{\"error\":{\"clase\":\"%s\",\"linea\":%d,\"columna\":%d},\"presupuestoGastado\":%" PRId64 "}\n",
                nombre_error(l_err_clase), l_err_linea, l_err_columna, gastado);
        arena_liberar_todo();
        return 0;
    }
    l_iniciar();

    int32_t num_reglas = l_num_reglas();
    fprintf(stderr, "{\"particulas\":[");
    int num_p = argc - 5;
    typedef struct {
        const char *regla;
        int64_t pid;
        int32_t clase;
        int32_t linea;
        int32_t columna;
    } ErrRegla;
    ErrRegla *errores = (ErrRegla *)calloc((size_t)(num_p > 0 ? num_p : 1), sizeof(ErrRegla));
    int num_err = 0;

    for (int i = 0; i < num_p; i += 1) {
        LParticula p = {0};
        if (sscanf(argv[5 + i], "%" SCNd64 ",%lf,%lf,%lf,%lf,%" SCNd64,
                   &p.id, &p.x, &p.y, &p.vx, &p.vy, &p.edad) != 6) {
            continue;
        }
        LParticula actual = redondear_particula(p);
        for (int32_t r = 0; r < num_reglas; r += 1) {
            l_reiniciar_presupuesto();
            if (setjmp(l_salto_error) != 0) {
                errores[num_err].regla = l_nombre_regla(r);
                errores[num_err].pid = actual.id;
                errores[num_err].clase = l_err_clase;
                errores[num_err].linea = l_err_linea;
                errores[num_err].columna = l_err_columna;
                num_err += 1;
                break;
            }
            LParticula *entrada = (LParticula *)l_reserva((int64_t)sizeof(LParticula), 8);
            *entrada = actual;
            LParticula *salida = l_aplicar_regla(r, entrada, dt);
            if (salida->id != actual.id) {
                errores[num_err].regla = l_nombre_regla(r);
                errores[num_err].pid = actual.id;
                errores[num_err].clase = 5;
                errores[num_err].linea = l_linea_regla(r);
                errores[num_err].columna = l_columna_regla(r);
                num_err += 1;
                break;
            }
            actual = redondear_particula(*salida);
        }
        if (i > 0) fputc(',', stderr);
        fprintf(stderr, "{\"id\":\"%" PRId64 "\",\"x\":%.17g,\"y\":%.17g,\"vx\":%.17g,\"vy\":%.17g,\"edad\":\"%" PRId64 "\"}",
                actual.id, actual.x, actual.y, actual.vx, actual.vy, actual.edad);
    }
    fprintf(stderr, "],\"errores\":[");
    for (int i = 0; i < num_err; i += 1) {
        if (i > 0) fputc(',', stderr);
        fprintf(stderr, "{\"regla\":\"%s\",\"particulaId\":\"%" PRId64 "\",\"clase\":\"%s\",\"linea\":%d,\"columna\":%d}",
                errores[i].regla, errores[i].pid, nombre_error(errores[i].clase),
                errores[i].linea, errores[i].columna);
    }
    fprintf(stderr, "]}\n");
    free(errores);
    l_salto_activo = 0;
    arena_liberar_todo();
    return 0;
}

int main(int argc, char **argv) {
    if (argc >= 2 && strcmp(argv[1], "--particulas") == 0) {
        return ejecutar_particulas(argc, argv);
    }
    int modo_json = argc >= 2 && strcmp(argv[1], "--json") == 0;
    l_salto_activo = 1;
    if (setjmp(l_salto_error) != 0) {
        int64_t gastado = L_PRESUPUESTO_MAX - l_presupuesto_valor;
        if (modo_json) {
            fprintf(stderr, "{\"error\":{\"clase\":\"%s\",\"linea\":%d,\"columna\":%d},\"presupuestoGastado\":%" PRId64 "}\n",
                    nombre_error(l_err_clase), l_err_linea, l_err_columna, gastado);
        } else {
            fprintf(stderr, "%s (línea %d, columna %d)\n", nombre_error(l_err_clase), l_err_linea, l_err_columna);
        }
        l_salto_activo = 0;
        arena_liberar_todo();
        return modo_json ? 0 : 1;
    }

    l_reiniciar_presupuesto();
    l_iniciar();
    if (l_tiene_principal() != 0) {
        l_reiniciar_presupuesto();
        l_principal();
    }
    int64_t gastado = L_PRESUPUESTO_MAX - l_presupuesto_valor;
    if (modo_json) {
        fprintf(stderr, "{\"error\":null,\"presupuestoGastado\":%" PRId64 "}\n", gastado);
    }
    l_salto_activo = 0;
    arena_liberar_todo();
    return 0;
}
#endif
