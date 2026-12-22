/*
 * Mide los ciclos por vuelta de los bucles de `bucles.S`, que escribe `contrastar.ts`.
 *
 * El contador de tiempo del procesador (`rdtsc`) va siempre al mismo ritmo, y el núcleo no: sube y baja de
 * frecuencia. Por eso no se cuentan ciclos con él, sino con una regla que se mide entre bucle y bucle: una cadena de sumas dependientes, que tarda un ciclo por suma. El resultado de cada bucle es
 * su tiempo entre el de la regla.
 *
 * Con la máquina ocupada casi todas las medidas salen altas, porque otro proceso interrumpe o comparte el
 * núcleo. Se repite muchas veces en trozos cortos, alternando el bucle y la regla, y se queda la menor de cada
 * uno: la de los ratos en que el núcleo iba a su mayor frecuencia y no lo compartía con nadie. El programa no
 * cambia de CPU mientras mide.
 */
#define _GNU_SOURCE
#include <sched.h>
#include <stdint.h>
#include <stdio.h>
#include <x86intrin.h>

enum { VUELTAS = 4000, REPETICIONES = 20000, SUMAS_POR_VUELTA = 20 };

typedef void Bucle(int vueltas, void *memoria);
extern Bucle *const bucles[];
extern const char *const nombres[];
extern const int cuantos;

static struct {
    void *yo;
    int32_t datos[14];
} memoria __attribute__((aligned(64))) = {.datos = {11, 22, 33}};

static inline uint64_t ahora(void) {
    unsigned cual;
    _mm_lfence();
    uint64_t t = __rdtscp(&cual);
    _mm_lfence();
    return t;
}

/* Veinte sumas en cadena por vuelta: veinte ciclos por vuelta. */
static uint64_t regla(void) {
    int vueltas = VUELTAS / 4;
    uint64_t total = 1, antes = ahora();
    __asm__ volatile("1:\n.rept 20\naddq %2, %1\n.endr\naddl $-1, %0\njnz 1b\n"
                     : "+r"(vueltas), "+r"(total)
                     : "r"(antes)
                     : "cc");
    return ahora() - antes;
}

static uint64_t medir(Bucle *bucle) {
    uint64_t antes = ahora();
    bucle(VUELTAS, &memoria);
    return ahora() - antes;
}

int main(void) {
    cpu_set_t una;
    CPU_ZERO(&una);
    int cpu = sched_getcpu();
    CPU_SET(cpu < 0 ? 0 : cpu, &una);
    sched_setaffinity(0, sizeof una, &una);
    memoria.yo = &memoria;
    printf("{");
    for (int cual = 0; cual < cuantos; cual++) {
        uint64_t bucle = UINT64_MAX, sumas = UINT64_MAX;
        for (int vez = 0; vez < REPETICIONES; vez++) {
            uint64_t una = regla(), otra = medir(bucles[cual]);
            if (una < sumas) sumas = una;
            if (otra < bucle) bucle = otra;
        }
        double por_ciclo = (double)sumas / (VUELTAS / 4.0 * SUMAS_POR_VUELTA);
        printf("%s\"%s\": %.3f", cual ? ", " : "", nombres[cual], (double)bucle / por_ciclo / VUELTAS);
    }
    printf("}\n");
    return 0;
}
