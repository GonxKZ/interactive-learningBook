/*
 * El anfitrión de L escrito en C: la memoria, los textos, los fallos y el programa que lo pone todo en marcha.
 *
 *   ./programa                                calcula los `sea` de fuera y llama a `principal`
 *   ./programa --cuenta                       lo mismo, y dice cuánto presupuesto ha gastado
 *   ./programa --reglas dt id,x,y,vx,vy,edad  pasa una partícula por todas las reglas
 */
#include "l_rt.h"

#include <inttypes.h>
#include <math.h>
#include <pthread.h>
#include <setjmp.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <sys/mman.h>

enum { PRESUPUESTO = 1000000, NIVELES = 2000, BYTES_POR_UNIDAD = 64 };

int64_t l_presupuesto, l_niveles;
int32_t l_linea, l_columna;
const double l_radio = 1.0, l_lado = 100.0;

/* region: fallos */
static const char *const FALLOS[] = {
    "",
    "desbordamiento",
    "division-por-cero",
    "conversion-invalida",
    "presupuesto-agotado",
    "pila-agotada",
    "id-cambiado",
};
static jmp_buf vuelta_al_anfitrion;
static struct {
    int32_t clase, linea, columna;
} fallo;

/* Abandona de golpe todas las funciones abiertas. No hay nada que limpiar: su memoria es de la arena. */
_Noreturn void l_error(int32_t clase, int32_t linea, int32_t columna) {
    fallo.clase = clase;
    fallo.linea = linea;
    fallo.columna = columna;
    longjmp(vuelta_al_anfitrion, 1);
}
/* endregion */

/* region: arena */
/* Se pide una vez al sistema, que da cada página de verdad cuando se toca. */
static const size_t BYTES_DE_ARENA = (size_t)16 << 30;
static char *arena;
static size_t ocupados;

void *l_reserva(int64_t bytes) {
    size_t hueco = ((size_t)bytes + 7) & ~(size_t)7;
    if (hueco > BYTES_DE_ARENA - ocupados) {
        fputs("El programa ha llenado la memoria.\n", stderr);
        exit(70);
    }
    void *sitio = arena + ocupados;
    ocupados += hueco;
    return sitio;
}

/* Lo que había al terminar de cargar el programa. Cada llamada del anfitrión empieza con eso. */
static char *al_cargar;
static size_t ocupados_al_cargar;

static void recordar(void) {
    al_cargar = malloc(ocupados + 1);
    if (al_cargar == NULL) abort();
    memcpy(al_cargar, arena, ocupados);
    ocupados_al_cargar = ocupados;
}
static void reponer(void) {
    memcpy(arena, al_cargar, ocupados_al_cargar);
    ocupados = ocupados_al_cargar;
}
/* endregion */

/* region: textos */
static void gasta(int64_t bytes, int32_t linea, int32_t columna) {
    int64_t unidades = bytes / BYTES_POR_UNIDAD;
    if (unidades > l_presupuesto) {
        l_presupuesto = 0;
        l_error(L_PRESUPUESTO_AGOTADO, linea, columna);
    }
    l_presupuesto -= unidades;
}

static LTexto *texto_nuevo(int64_t bytes) {
    LTexto *texto = l_reserva((int64_t)sizeof(LTexto) + bytes);
    texto->bytes = bytes;
    return texto;
}

void l_escribe(const LTexto *texto, int32_t linea, int32_t columna) {
    gasta(texto->bytes, linea, columna);
    fwrite(texto->letras, 1, (size_t)texto->bytes, stdout);
    putchar('\n');
}

LTexto *l_une(const LTexto *a, const LTexto *b, int32_t linea, int32_t columna) {
    gasta(a->bytes + b->bytes, linea, columna);
    LTexto *union_ = texto_nuevo(a->bytes + b->bytes);
    memcpy(union_->letras, a->letras, (size_t)a->bytes);
    memcpy(union_->letras + a->bytes, b->letras, (size_t)b->bytes);
    return union_;
}

_Bool l_iguales(const LTexto *a, const LTexto *b, int32_t linea, int32_t columna) {
    gasta(a->bytes < b->bytes ? a->bytes : b->bytes, linea, columna);
    return a->bytes == b->bytes && memcmp(a->letras, b->letras, (size_t)a->bytes) == 0;
}

static LTexto *copiar(const char *letras, int largo) {
    LTexto *texto = texto_nuevo(largo);
    memcpy(texto->letras, letras, (size_t)largo);
    return texto;
}

LTexto *l_texto_e(int64_t numero) {
    char escrito[24];
    return copiar(escrito, snprintf(escrito, sizeof escrito, "%" PRId64, numero));
}
/* endregion */

/* region: numeros */
/*
 * Las cifras más cortas que al leerlas dan el mismo número. Prueba con una cifra, con dos… hasta que acierta.
 * Con cada cantidad mira la que da `printf`, que es la más cercana, y la siguiente: justo en las potencias de
 * dos hay más sitio por arriba que por abajo y puede servir solo esa. Devuelve el exponente.
 */
static int cifras_justas(double numero, char *cifras) {
    for (int cuantas = 1;; cuantas += 1) {
        char escrito[32];
        snprintf(escrito, sizeof escrito, "%.*e", cuantas - 1, numero);
        char *exponente = strchr(escrito, 'e');
        int64_t todas = 0;
        for (char *letra = escrito; letra < exponente; letra += 1) {
            if (*letra != '.') todas = todas * 10 + (*letra - '0');
        }
        int potencia = atoi(exponente + 1);
        for (int64_t una = todas; una <= todas + 1; una += 1) {
            char candidata[40];
            snprintf(candidata, sizeof candidata, "%" PRId64 "e%d", una, potencia - (cuantas - 1));
            if (cuantas < 17 && strtod(candidata, NULL) != numero) continue;
            int largo = snprintf(cifras, 24, "%" PRId64, una);
            potencia += largo - cuantas;
            while (largo > 1 && cifras[largo - 1] == '0') cifras[--largo] = '\0';
            return potencia;
        }
    }
}

/* Las coloca como hace JavaScript: con exponente si el punto cae muy lejos. */
LTexto *l_texto_n(double numero) {
    if (isnan(numero)) return copiar("nan", 3);
    if (numero == 0) return copiar("0", 1);
    const char *signo = numero < 0 ? "-" : "";
    char escrito[48];
    if (isinf(numero)) return copiar(escrito, snprintf(escrito, sizeof escrito, "%sinf", signo));
    char cifras[24];
    int punto = cifras_justas(fabs(numero), cifras) + 1;
    int largo = (int)strlen(cifras);
    int escritas;
    if (largo <= punto && punto <= 21) {
        const char *ceros = "00000000000000000000";
        escritas = snprintf(escrito, sizeof escrito, "%s%s%.*s", signo, cifras, punto - largo, ceros);
    } else if (0 < punto && punto <= 21) {
        escritas = snprintf(escrito, sizeof escrito, "%s%.*s.%s", signo, punto, cifras, cifras + punto);
    } else if (-6 < punto && punto <= 0) {
        escritas = snprintf(escrito, sizeof escrito, "%s0.%.*s%s", signo, -punto, "00000", cifras);
    } else {
        const char *coma = largo > 1 ? "." : "";
        escritas = snprintf(escrito, sizeof escrito, "%s%c%s%se%+d", signo, cifras[0], coma, cifras + 1, punto - 1);
    }
    return copiar(escrito, escritas);
}
/* endregion */

/* region: anfitrion */
static int64_t gastado;

/* Deja listo lo que necesita cada llamada del anfitrión. */
static void empezar(void) {
    l_presupuesto = PRESUPUESTO;
    l_niveles = NIVELES;
}

static int contar_fallo(void) {
    fflush(stdout);
    fprintf(stderr, "%s en la línea %d, columna %d\n", FALLOS[fallo.clase], fallo.linea, fallo.columna);
    return fallo.clase;
}

/* Calcula los `sea` de fuera, cada uno con el presupuesto entero. */
static int cargar(void) {
    for (volatile int64_t cual = 0; cual < l_cuantas_declaraciones; cual += 1) {
        empezar();
        if (setjmp(vuelta_al_anfitrion) == 0) l_declaraciones[cual]();
        gastado += PRESUPUESTO - l_presupuesto;
        if (fallo.clase != 0) return contar_fallo();
    }
    recordar();
    return 0;
}

static void abrir(const LEntrada *entrada) {
    empezar();
    l_presupuesto -= 1;
    l_niveles -= entrada->niveles;
}

static int llamar_a_principal(void) {
    if (l_principal.codigo == NULL) return 0;
    void (*principal)(void *) = (void (*)(void *))l_principal.codigo;
    if (setjmp(vuelta_al_anfitrion) == 0) {
        abrir(&l_principal);
        principal(NULL);
    }
    gastado = PRESUPUESTO - l_presupuesto;
    return fallo.clase == 0 ? 0 : contar_fallo();
}

/* «P» guarda los números en 32 bits. */
static LParticula redondear(LParticula p) {
    return (LParticula){p.id, (float)p.x, (float)p.y, (float)p.vx, (float)p.vy, p.edad};
}

static int aplicar_reglas(double dt, LParticula inicial) {
    static LParticula actual;
    actual = redondear(inicial);
    for (volatile int64_t cual = 0; cual < l_cuantas_reglas; cual += 1) {
        const LEntrada *entrada = &l_reglas[cual];
        LParticula *(*regla)(void *, LParticula *, double) =
            (LParticula * (*)(void *, LParticula *, double)) entrada->codigo;
        LParticula *volatile nueva = NULL;
        reponer();
        if (setjmp(vuelta_al_anfitrion) == 0) {
            abrir(entrada);
            LParticula copia = actual;
            nueva = regla(NULL, &copia, dt);
            if (nueva->id != actual.id) l_error(L_ID_CAMBIADO, entrada->linea, entrada->columna);
            actual = redondear(*nueva);
        }
        gastado += PRESUPUESTO - l_presupuesto;
        if (fallo.clase != 0) break;
    }
    printf("%" PRId64, actual.id);
    const double numeros[] = {actual.x, actual.y, actual.vx, actual.vy};
    for (int cual = 0; cual < 4; cual += 1) {
        const LTexto *escrito = l_texto_n(numeros[cual]);
        printf(" %.*s", (int)escrito->bytes, escrito->letras);
    }
    printf(" %" PRId64 "\n", actual.edad);
    return fallo.clase == 0 ? 0 : contar_fallo();
}

typedef struct {
    int cuantos;
    char **argumentos;
    int codigo;
} Encargo;

static void *trabajar(void *dato) {
    Encargo *encargo = dato;
    char **argumentos = encargo->argumentos;
    encargo->codigo = cargar();
    if (encargo->codigo == 0 && encargo->cuantos == 4 && strcmp(argumentos[1], "--reglas") == 0) {
        LParticula p;
        if (sscanf(argumentos[3], "%" SCNd64 ",%lf,%lf,%lf,%lf,%" SCNd64, &p.id, &p.x, &p.y, &p.vx, &p.vy,
                   &p.edad) != 6) {
            fputs("Una partícula se escribe id,x,y,vx,vy,edad.\n", stderr);
            exit(64);
        }
        encargo->codigo = aplicar_reglas(strtod(argumentos[2], NULL), p);
    } else if (encargo->codigo == 0) {
        encargo->codigo = llamar_a_principal();
    }
    fflush(stdout);
    if (encargo->cuantos == 2 && strcmp(argumentos[1], "--cuenta") == 0) {
        fprintf(stderr, "gastado: %" PRId64 "\n", gastado);
    }
    return NULL;
}

/* Las llamadas de L pueden necesitar más pila de la que da el sistema, así que el programa va en otro hilo. */
int main(int cuantos, char **argumentos) {
    arena = mmap(NULL, BYTES_DE_ARENA, PROT_READ | PROT_WRITE, MAP_PRIVATE | MAP_ANONYMOUS | MAP_NORESERVE, -1, 0);
    if (arena == MAP_FAILED) {
        perror("mmap");
        return 71;
    }
    Encargo encargo = {cuantos, argumentos, 0};
    pthread_attr_t condiciones;
    pthread_t hilo;
    pthread_attr_init(&condiciones);
    pthread_attr_setstacksize(&condiciones, (size_t)512 << 20);
    int error = pthread_create(&hilo, &condiciones, trabajar, &encargo);
    if (error != 0) {
        fprintf(stderr, "pthread_create: %s\n", strerror(error));
        return 71;
    }
    pthread_join(hilo, NULL);
    return encargo.codigo;
}
/* endregion */
