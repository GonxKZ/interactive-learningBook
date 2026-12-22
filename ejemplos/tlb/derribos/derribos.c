#define _GNU_SOURCE
#include <pthread.h>
#include <sched.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <sys/mman.h>
#include <unistd.h>

enum { MAX_CPU = 1024, PRIMERA = 1 };

static void fijar(int cpu) {
    cpu_set_t una;
    CPU_ZERO(&una);
    CPU_SET(cpu, &una);
    sched_setaffinity(0, sizeof una, &una);
}

// Copia en `por_cpu` los números de la línea «TLB:» de /proc/interrupts y dice cuántos hay.
static int leer_derribos(long *por_cpu) {
    static char linea[MAX_CPU * 12];
    int n = 0;
    FILE *f = fopen("/proc/interrupts", "r");
    while (f && fgets(linea, sizeof linea, f)) {
        char *p = strstr(linea, "TLB:");
        if (!p) continue;
        for (p += 4; n < MAX_CPU; n++) {
            char *fin;
            por_cpu[n] = strtol(p, &fin, 10);
            if (fin == p) break;
            p = fin;
        }
    }
    if (f) fclose(f);
    return n;
}

// region: otros
static volatile int seguir = 1;

static void *girar(void *cpu) {
    fijar(*(int *)cpu);
    while (seguir) {}        // ocupa su núcleo sin tocar la memoria que se pide abajo
    return NULL;
}

static void *dormir(void *cpu) {
    fijar(*(int *)cpu);
    pause();                 // espera una señal que no llega nunca
    return NULL;
}
// endregion

int main(int argc, char **argv) {
    if (argc != 5) return 2;
    int hilos = atoi(argv[1]), paginas = atoi(argv[3]), veces = atoi(argv[4]);
    void *(*tarea)(void *) = strcmp(argv[2], "duermen") == 0 ? dormir : girar;

    fijar(PRIMERA);
    static int cpu[64];
    for (int i = 0; i < hilos; i++) {
        pthread_t h;
        cpu[i] = PRIMERA + 1 + i;
        pthread_create(&h, NULL, tarea, &cpu[i]);
    }
    usleep(200000);

    static long antes[MAX_CPU], despues[MAX_CPU];
    int n = leer_derribos(antes);
    // region: bucle
    for (int v = 0; v < veces; v++) {
        char *p = mmap(NULL, paginas * 4096, PROT_READ | PROT_WRITE,
                       MAP_PRIVATE | MAP_ANONYMOUS, -1, 0);
        for (int i = 0; i < paginas; i++) p[i * 4096] = 1;
        munmap(p, paginas * 4096);
    }
    // endregion
    leer_derribos(despues);

    long total = 0;
    for (int c = 0; c < n; c++) total += despues[c] - antes[c];
    printf("%d veces munmap de %d página%s; otros hilos: %d (%s)\n",
           veces, paginas, paginas == 1 ? "" : "s", hilos, argv[2]);
    printf("  CPU  "); for (int c = 0; c < n; c++) printf("%6d", c);
    printf("\n  más  "); for (int c = 0; c < n; c++) printf("%6ld", despues[c] - antes[c]);
    printf("\n  interrupciones por cada munmap: %.1f\n", (double)total / veces);
}
