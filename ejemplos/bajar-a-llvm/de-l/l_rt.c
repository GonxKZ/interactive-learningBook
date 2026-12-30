/* Lo que un programa de L necesita al ejecutarse y es más cómodo en C. */
#include <inttypes.h>
#include <math.h>
#include <setjmp.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>

enum { PRESUPUESTO = 1000000 };
int64_t l_presupuesto;

typedef struct {
    int64_t bytes;
    char letras[];
} Texto;

/* region: fallos */
static const char *const FALLOS[] = {
    "ninguno",
    "desbordamiento",
    "division-por-cero",
    "conversion-invalida",
    "presupuesto-agotado",
};
static struct {
    int clase, linea, columna;
} fallo;
static jmp_buf salida;

/* Abandona de golpe todas las funciones que haya abiertas. */
_Noreturn void l_error(int clase, int linea, int columna) {
    fallo.clase = clase;
    fallo.linea = linea;
    fallo.columna = columna;
    longjmp(salida, 1);
}
/* endregion */

/* region: arena */
/* La memoria se da de seguido y se devuelve toda junta. */
static _Alignas(16) char arena[1 << 28];
static size_t ocupados;

void *l_reserva(int64_t bytes) {
    size_t hueco = ((size_t)bytes + 7) & ~(size_t)7;
    if (hueco > sizeof arena - ocupados) {
        fputs("no queda memoria\n", stderr);
        exit(70);
    }
    void *sitio = arena + ocupados;
    ocupados += hueco;
    return sitio;
}
/* endregion */

void l_empieza(void) { l_presupuesto = PRESUPUESTO; }

/* region: ejecuta */
/* Calcula los `sea` de fuera y después llama a `principal`. */
int l_ejecuta(void (*carga)(void), void (*principal)(void *)) {
    fallo.clase = 0;
    ocupados = 0;
    if (setjmp(salida) == 0) {
        carga();
        l_empieza();
        l_presupuesto -= 1; /* la llamada a `principal` */
        principal(NULL);
    }
    if (fallo.clase != 0) {
        printf("%s (línea %d, columna %d)\n", FALLOS[fallo.clase],
               fallo.linea, fallo.columna);
    }
    if (getenv("CUENTA") != NULL)
        printf("gastado: %" PRId64 "\n", PRESUPUESTO - l_presupuesto);
    return fallo.clase;
}
/* endregion */

/* region: textos */
/* Una unidad por cada 64 bytes enteros. */
static void gasta(int64_t bytes, int linea, int columna) {
    int64_t unidades = bytes / 64;
    int64_t quedan = l_presupuesto - unidades;
    l_presupuesto = quedan < 0 ? 0 : quedan;
    if (quedan < 0) l_error(4, linea, columna);
}

static Texto *nuevo(const char *letras, int64_t bytes) {
    Texto *texto = l_reserva((int64_t)sizeof *texto + bytes);
    texto->bytes = bytes;
    if (letras != NULL) memcpy(texto->letras, letras, (size_t)bytes);
    return texto;
}

void l_escribe(const Texto *texto, int linea, int columna) {
    gasta(texto->bytes, linea, columna);
    fwrite(texto->letras, 1, (size_t)texto->bytes, stdout);
    putchar('\n');
}

Texto *l_une(const Texto *a, const Texto *b, int linea, int columna) {
    gasta(a->bytes + b->bytes, linea, columna);
    Texto *juntos = nuevo(NULL, a->bytes + b->bytes);
    memcpy(juntos->letras, a->letras, (size_t)a->bytes);
    memcpy(juntos->letras + a->bytes, b->letras, (size_t)b->bytes);
    return juntos;
}

_Bool l_iguales(const Texto *a, const Texto *b, int linea, int columna) {
    gasta(a->bytes < b->bytes ? a->bytes : b->bytes, linea, columna);
    return a->bytes == b->bytes &&
           memcmp(a->letras, b->letras, (size_t)a->bytes) == 0;
}

Texto *l_texto_e(int64_t numero) {
    char escrito[24];
    int largo = snprintf(escrito, sizeof escrito, "%" PRId64, numero);
    return nuevo(escrito, largo);
}
/* endregion */

/* region: numeros */
/* Las cifras más cortas que, al leerlas, dan el mismo número. Con cada
 * cantidad mira la que da `printf` y la siguiente, porque en las potencias
 * de dos puede servir solo esa. Devuelve el exponente. */
static int cifras_justas(double numero, char cifras[24]) {
    for (int cuantas = 1;; cuantas += 1) {
        char escrito[32];
        snprintf(escrito, sizeof escrito, "%.*e", cuantas - 1, numero);
        char *exponente = strchr(escrito, 'e');
        int64_t todas = 0;
        for (char *letra = escrito; letra < exponente; letra += 1)
            if (*letra != '.') todas = todas * 10 + (*letra - '0');
        int potencia = atoi(exponente + 1);
        for (int64_t una = todas; una <= todas + 1; una += 1) {
            char prueba[40];
            snprintf(prueba, sizeof prueba, "%" PRId64 "e%d", una,
                     potencia - (cuantas - 1));
            if (cuantas < 17 && strtod(prueba, NULL) != numero) continue;
            int largo = snprintf(cifras, 24, "%" PRId64, una);
            potencia += largo - cuantas;
            while (largo > 1 && cifras[largo - 1] == '0')
                cifras[--largo] = '\0';
            return potencia;
        }
    }
}

/* Las coloca como JavaScript, con exponente si el punto cae muy lejos. */
Texto *l_texto_n(double numero) {
    if (isnan(numero)) return nuevo("nan", 3);
    if (numero == 0) return nuevo("0", 1);
    if (isinf(numero)) return numero < 0 ? nuevo("-inf", 4) : nuevo("inf", 3);
    const char *signo = numero < 0 ? "-" : "";
    char escrito[48], cifras[24];
    int punto = cifras_justas(fabs(numero), cifras) + 1;
    int largo = (int)strlen(cifras);
    int escritas;
    if (largo <= punto && punto <= 21) {
        escritas = snprintf(escrito, sizeof escrito, "%s%s%.*s", signo, cifras,
                            punto - largo, "00000000000000000000");
    } else if (0 < punto && punto <= 21) {
        escritas = snprintf(escrito, sizeof escrito, "%s%.*s.%s", signo, punto,
                            cifras, cifras + punto);
    } else if (-6 < punto && punto <= 0) {
        escritas = snprintf(escrito, sizeof escrito, "%s0.%.*s%s", signo,
                            -punto, "00000", cifras);
    } else {
        escritas = snprintf(escrito, sizeof escrito, "%s%c%s%se%+d", signo,
                            cifras[0], largo > 1 ? "." : "", cifras + 1,
                            punto - 1);
    }
    return nuevo(escrito, escritas);
}
/* endregion */
