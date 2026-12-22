/*
 * Implementación de referencia de los predictores, escrita aparte de la del laboratorio: la historia es una
 * lista de resultados y no un entero, los contadores llevan signo y todo se cambia en el sitio.
 *
 *   ./referencia <traza> <predictor> <contadores> <historia> <entradas> <etiqueta> <empiezan> [largo…]
 *
 * Escribe cuántos saltos ha visto, cuántos ha fallado y una huella FNV-1a de la serie de apuestas, para
 * comparar una por una sin guardarlas.
 */
#include <stdint.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>

enum { TABLAS = 8, VIEJOS = 64 };

struct entrada {
    int ocupada, etiqueta, signo, utilidad; /* signo: de -4 a 3; desde 0 se toma */
};

static int pasado[VIEJOS]; /* pasado[0] es el último resultado */
static int *contador;      /* de -2 a 1; desde 0 se toma */
static struct entrada *tabla[TABLAS];

static int potencia(int n) {
    int bits = 0;
    while ((1 << bits) < n) bits++;
    return bits;
}

/* El resultado i-ésimo cae en el bit i mod `ancho`. */
static uint32_t plegar(int cuantos, int ancho) {
    uint32_t suma = 0;
    if (ancho == 0) return 0;
    for (int i = 0; i < cuantos; i++) suma ^= (uint32_t)pasado[i] << (i % ancho);
    return suma;
}

static int entre(int v, int minimo, int maximo) { return v < minimo ? minimo : v > maximo ? maximo : v; }

int main(int argc, char **argv) {
    if (argc < 8) return 2;
    FILE *traza = fopen(argv[1], "rb");
    const char *tipo = argv[2];
    int contadores = atoi(argv[3]), historia = atoi(argv[4]), entradas = atoi(argv[5]);
    int etiqueta = atoi(argv[6]), empiezan = atoi(argv[7]), tablas = argc - 8, largos[TABLAS];
    if (!traza || tablas > TABLAS) return 2;
    int un_bit = !strcmp(tipo, "un-bit"), es_gshare = !strcmp(tipo, "gshare"), es_tage = !strcmp(tipo, "tage");
    contador = malloc(sizeof *contador * (size_t)contadores);
    for (int i = 0; i < contadores; i++) contador[i] = empiezan - 2;
    for (int t = 0; t < tablas; t++) {
        largos[t] = atoi(argv[8 + t]);
        tabla[t] = calloc((size_t)entradas, sizeof **tabla);
    }
    unsigned long saltos = 0, fallos = 0;
    uint64_t huella = 14695981039346656037u;
    uint32_t par[2];
    while (fread(par, sizeof par, 1, traza) == 1) {
        uint32_t pc = par[0], destino = par[1] & 0x7fffffff;
        int tomado = par[1] >> 31, apuesta;
        uint32_t palabra = pc >> 2;
        int base = 0, manda = -1, otra = -1;
        uint32_t donde[TABLAS], marca[TABLAS];
        if (!strcmp(tipo, "se-toma")) apuesta = 1;
        else if (!strcmp(tipo, "no-se-toma")) apuesta = 0;
        else if (!strcmp(tipo, "hacia-atras")) apuesta = destino <= pc;
        else {
            base = (int)((palabra ^ (es_gshare ? plegar(historia, potencia(contadores)) : 0)) % (uint32_t)contadores);
            apuesta = contador[base] >= 0;
            if (es_tage) {
                int ancho = potencia(entradas);
                for (int t = 0; t < tablas; t++) {
                    donde[t] = (palabra ^ (palabra >> ancho) ^ plegar(largos[t], ancho)) % (uint32_t)entradas;
                    marca[t] = (palabra ^ plegar(largos[t], etiqueta) ^ (plegar(largos[t], etiqueta - 1) << 1)) %
                               (1u << etiqueta);
                    struct entrada *e = &tabla[t][donde[t]];
                    if (e->ocupada && e->etiqueta == (int)marca[t]) otra = manda, manda = t;
                }
                if (manda >= 0) apuesta = tabla[manda][donde[manda]].signo >= 0;
            }
        }
        saltos++;
        fallos += apuesta != tomado;
        huella = (huella ^ (uint64_t)apuesta) * 1099511628211u;

        int paso = tomado ? 1 : -1;
        if (un_bit) contador[base] = tomado ? 0 : -1;
        else if (manda < 0) contador[base] = entre(contador[base] + paso, -2, 1);
        else {
            struct entrada *e = &tabla[manda][donde[manda]];
            int suplente = otra >= 0 ? tabla[otra][donde[otra]].signo >= 0 : contador[base] >= 0;
            if (suplente != apuesta) e->utilidad = entre(e->utilidad + (apuesta == tomado ? 1 : -1), 0, 3);
            e->signo = entre(e->signo + paso, -4, 3);
        }
        if (es_tage && apuesta != tomado) {
            int libre = -1;
            for (int t = tablas - 1; t > manda; t--)
                if (tabla[t][donde[t]].utilidad == 0) libre = t;
            if (libre >= 0)
                tabla[libre][donde[libre]] = (struct entrada){1, (int)marca[libre], tomado ? 0 : -1, 0};
            else
                for (int t = manda + 1; t < tablas; t++) tabla[t][donde[t]].utilidad--;
        }
        memmove(pasado + 1, pasado, sizeof pasado - sizeof *pasado);
        pasado[0] = tomado;
    }
    printf("%lu %lu %016llx\n", saltos, fallos, (unsigned long long)huella);
    return 0;
}
