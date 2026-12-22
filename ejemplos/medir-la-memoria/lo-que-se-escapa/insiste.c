#include <stdio.h>
#include <string.h>
#include <sys/mman.h>
#include <time.h>

enum { PAGINA = 4096, PAGINAS = 32 };

static double ahora() {
    struct timespec t;
    clock_gettime(CLOCK_MONOTONIC, &t);
    return t.tv_sec + t.tv_nsec / 1e9;
}

static void olvidar() {
    FILE *orden = fopen("/proc/self/clear_refs", "w");
    if (orden == nullptr) return;
    fputs("1", orden);
    fclose(orden);
}

// Lo que dice `Referenced` de la región que empieza en p.
static long tocada(const char *p) {
    char linea[256], principio[32];
    snprintf(principio, sizeof principio, "%lx-", (unsigned long)p);
    FILE *cuenta = fopen("/proc/self/smaps", "r");
    if (cuenta == nullptr) return -1;
    long kb = -1;
    bool es_la_mia = false;
    while (kb < 0 && fgets(linea, sizeof linea, cuenta) != nullptr) {
        if (strncmp(linea, principio, strlen(principio)) == 0) es_la_mia = true;
        if (es_la_mia) sscanf(linea, "Referenced: %ld", &kb);
    }
    fclose(cuenta);
    return kb;
}

// region: insistir
static volatile long suma;

typedef struct {
    long vueltas, kb;
} Medida;

static Medida insistir(const char *p, double segundos) {
    long vueltas = 0;
    for (int i = 0; i < 100 * PAGINAS; i++) suma += p[i % PAGINAS * PAGINA];
    olvidar();
    double fin = ahora() + segundos;
    do {
        for (int i = 0; i < PAGINAS; i++) suma += p[i * PAGINA];
        vueltas++;
    } while (ahora() < fin);
    return (Medida){vueltas, tocada(p)};
}

static Medida la_que_menos(const char *p, double segundos, int intentos) {
    Medida menor = insistir(p, segundos);
    for (int i = 1; i < intentos; i++) {
        Medida otra = insistir(p, segundos);
        if (otra.kb < menor.kb) menor = otra;
    }
    return menor;
}
// endregion: insistir

static void escribir(double segundos, Medida m) {
    printf("%6.4f s, %8ld lecturas de cada página: tocada %3ld kB de %d\n", segundos, m.vueltas, m.kb,
           PAGINAS * PAGINA / 1024);
}

int main() {
    // Una página de más a cada lado, sin permisos, para que la región no se junte con otra.
    char *p = mmap(nullptr, (PAGINAS + 2) * PAGINA, PROT_NONE, MAP_PRIVATE | MAP_ANONYMOUS, -1, 0);
    if (p == MAP_FAILED) return 1;
    p += PAGINA;
    if (mprotect(p, PAGINAS * PAGINA, PROT_READ | PROT_WRITE) != 0) return 1;
    memset(p, 1, PAGINAS * PAGINA);
    escribir(0.0001, la_que_menos(p, 0.0001, 20));
    escribir(1, insistir(p, 1));
}
