#include <stdio.h>
#include <stdlib.h>
#include <sys/mman.h>
#include <time.h>

constexpr int PAGINA = 4096;
constexpr int LINEA = 64;
constexpr int MAXIMO = 32;

struct objeto {
    struct objeto *siguiente;
};

static unsigned char *zona;

// region: enlazar
static struct objeto *enlazar(int slabs, int colores) {
    struct objeto *primeros[MAXIMO];
    for (int s = 0; s < slabs; s++) {
        int color = s % colores;
        primeros[s] = (struct objeto *)(zona + s * PAGINA + color * LINEA);
    }
    for (int s = slabs - 1; s > 0; s--) {
        int otro = rand() % (s + 1);
        struct objeto *cambio = primeros[s];
        primeros[s] = primeros[otro];
        primeros[otro] = cambio;
    }
    for (int s = 0; s < slabs; s++) primeros[s]->siguiente = primeros[(s + 1) % slabs];
    return primeros[0];
}
// endregion

static double ahora(void) {
    struct timespec t;
    clock_gettime(CLOCK_THREAD_CPUTIME_ID, &t);
    return t.tv_sec * 1e9 + t.tv_nsec;
}

static double medir(int slabs, int colores) {
    struct objeto *o = enlazar(slabs, colores);
    double mejor = 1e18;
    for (int vez = 0; vez < 40; vez++) {
        double a = ahora();
        for (int i = 0; i < 500'000; i++) o = o->siguiente;
        double b = ahora();
        if (o == nullptr) exit(1);
        if (b - a < mejor) mejor = b - a;
    }
    return mejor / 500'000;
}

int main(void) {
    zona = mmap(nullptr, MAXIMO * PAGINA, PROT_READ | PROT_WRITE,
                MAP_PRIVATE | MAP_ANONYMOUS | MAP_POPULATE, -1, 0);
    if (zona == MAP_FAILED) return 1;
    printf("ns por lectura   1 color  2 colores  4 colores\n");
    for (int slabs = 4; slabs <= MAXIMO; slabs *= 2) {
        printf("%2d slabs        %8.1f %10.1f %10.1f\n", slabs, medir(slabs, 1), medir(slabs, 2),
               medir(slabs, 4));
    }
}
