#define _GNU_SOURCE
#include <pthread.h>
#include <sched.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <sys/mman.h>
#include <unistd.h>

enum { PAGINAS = 2000, HILOS = 3 };

static void fijar(int cpu) {
    cpu_set_t una;
    CPU_ZERO(&una);
    CPU_SET(cpu, &una);
    sched_setaffinity(0, sizeof una, &una);
}

static volatile int seguir = 1;
static void *girar(void *cpu) {
    fijar(*(int *)cpu);
    while (seguir) {}
    return NULL;
}

// Suma de la línea «TLB:» de /proc/interrupts, todas las CPU juntas.
static long derribos(void) {
    static char linea[16384];
    long total = 0;
    FILE *f = fopen("/proc/interrupts", "r");
    while (f && fgets(linea, sizeof linea, f)) {
        char *p = strstr(linea, "TLB:"), *fin;
        if (!p) continue;
        for (p += 4;; p = fin) {
            long n = strtol(p, &fin, 10);
            if (fin == p) break;
            total += n;
        }
    }
    if (f) fclose(f);
    return total;
}

// region: operaciones
// Lo que se le hace a cada página, de una en una y en este orden.
static void operar(int cual, char *pagina) {
    switch (cual) {
    case 0: mprotect(pagina, 4096, PROT_READ); break;
    case 1: mprotect(pagina, 4096, PROT_READ | PROT_WRITE); break;
    case 2: mprotect(pagina, 4096, PROT_NONE); break;
    case 3: mprotect(pagina, 4096, PROT_READ | PROT_WRITE); break;
    case 4: munmap(pagina, 4096); break;
    }
}
static const char *que[] = {
    "quitar el permiso de escribir",
    "devolver el permiso de escribir",
    "quitar todos los permisos",
    "devolver todos los permisos",
    "munmap",
};
// endregion

int main(void) {
    fijar(1);
    static int cpu[HILOS] = {2, 3, 4};
    for (int i = 0; i < HILOS; i++) {
        pthread_t h;
        pthread_create(&h, NULL, girar, &cpu[i]);
    }

    char *p = mmap(NULL, PAGINAS * 8192L, PROT_READ | PROT_WRITE,
                   MAP_PRIVATE | MAP_ANONYMOUS, -1, 0);
    madvise(p, PAGINAS * 8192L, MADV_NOHUGEPAGE);
    for (int i = 0; i < PAGINAS; i++) p[i * 8192L] = 1;      // una página sí y otra no
    usleep(200000);

    for (int cual = 0; cual < 5; cual++) {
        long antes = derribos();
        for (int i = 0; i < PAGINAS; i++) operar(cual, p + i * 8192L);
        printf("%-34s %4.1f interrupciones por página\n", que[cual],
               (double)(derribos() - antes) / PAGINAS);
    }
}
