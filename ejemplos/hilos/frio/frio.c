#define _GNU_SOURCE
#include <sched.h>
#include <stdio.h>
#include <stdlib.h>
#include <sys/wait.h>
#include <time.h>
#include <unistd.h>

enum { VECES = 100 };

/* Una línea de caché que dice cuál es la siguiente que hay que leer. */
struct linea {
    struct linea *sigue;
    char relleno[56];
};

static double ahora(void) {
    struct timespec t;
    clock_gettime(CLOCK_MONOTONIC, &t);
    return (double)t.tv_sec * 1e9 + (double)t.tv_nsec;
}

static int compara(const void *a, const void *b) {
    double x = *(const double *)a, y = *(const double *)b;
    return (x > y) - (x < y);
}

/* n líneas unidas en una sola vuelta, en un orden al azar que el procesador no puede adivinar. */
static struct linea *anillo(size_t n) {
    struct linea *v = aligned_alloc(64, n * sizeof *v);
    size_t *orden = malloc(n * sizeof *orden);
    for (size_t i = 0; i < n; i++) orden[i] = i;
    for (size_t i = n - 1; i > 0; i--) {
        size_t j = (size_t)random() % (i + 1), suelto = orden[i];
        orden[i] = orden[j];
        orden[j] = suelto;
    }
    for (size_t i = 0; i < n; i++) v[orden[i]].sigue = &v[orden[(i + 1) % n]];
    free(orden);
    return v;
}

// region: mide
static struct linea *recorre(struct linea *p, size_t n) {
    while (n-- > 0) p = p->sigue;
    return p;
}

/* Un byte por una tubería: el que lee se queda dormido hasta que el otro escribe. */
static void avisa(int tuberia) {
    if (write(tuberia, "", 1) != 1) _exit(1);
}

static bool espera(int tuberia) {
    char b;
    return read(tuberia, &b, 1) == 1;
}

/* Lo que tarda en recorrer lo suyo nada más volver, según lo que haya tocado el otro mientras tanto. */
static double al_volver(size_t mias, size_t suyas) {
    int ida[2], vuelta[2];
    if (pipe(ida) != 0 || pipe(vuelta) != 0) _exit(1);
    pid_t pid = fork();
    if (pid == 0) {
        close(ida[1]);
        struct linea *otro = anillo(suyas + 1);
        while (espera(ida[0])) {
            otro = recorre(otro, suyas);
            avisa(vuelta[1]);
        }
        _exit(otro == nullptr);
    }
    close(ida[0]);
    struct linea *p = anillo(mias);
    static double t[VECES];
    for (int i = 0; i < VECES; i++) {
        p = recorre(p, mias);
        avisa(ida[1]);
        espera(vuelta[0]);
        double antes = ahora();
        p = recorre(p, mias);
        t[i] = ahora() - antes;
    }
    close(ida[1]);
    waitpid(pid, nullptr, 0);
    close(vuelta[0]);
    close(vuelta[1]);
    qsort(t, VECES, sizeof t[0], compara);
    return t[VECES / 4] / 1000 + (p == nullptr);
}
// endregion

int main(void) {
    cpu_set_t c;
    CPU_ZERO(&c);
    CPU_SET(0, &c);
    sched_setaffinity(0, sizeof c, &c);
    size_t mios[] = {16, 256, 512, 1024};
    printf("%10s %22s %22s\n", "lo mío", "el otro no toca nada", "el otro lee 4 MiB");
    for (int i = 0; i < 4; i++) {
        size_t n = mios[i] * 1024 / sizeof(struct linea);
        double solo = al_volver(n, 0), acompanado = al_volver(n, (4 << 20) / sizeof(struct linea));
        printf("%6zu KiB %19.1f µs %19.1f µs\n", mios[i], solo, acompanado);
    }
    return 0;
}
