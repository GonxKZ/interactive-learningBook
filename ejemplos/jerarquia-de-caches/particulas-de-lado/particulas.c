#include <stdio.h>
#include <stdlib.h>
#include <time.h>

enum { N = 1 << 20, TANDAS = 15 };

// region: dos-maneras
struct particula { float x, y, z, vx, vy, vz, vida, masa; };

static struct particula juntas[N];  /* cada partícula, con todo lo suyo */
static struct {                     /* cada campo, con los de todas */
    float x[N], y[N], z[N], vx[N], vy[N], vz[N], vida[N], masa[N];
} aparte;
// endregion

static volatile int guarda;

// region: envejecer
static void envejecer_juntas(void) {
    int vivas = 0;
    for (int i = 0; i < N; i++) {
        juntas[i].vida -= 0.01f;
        vivas += juntas[i].vida > 0;
    }
    guarda = vivas;
}

static void envejecer_aparte(void) {
    int vivas = 0;
    for (int i = 0; i < N; i++) {
        aparte.vida[i] -= 0.01f;
        vivas += aparte.vida[i] > 0;
    }
    guarda = vivas;
}
// endregion

// region: mover
static void mover_juntas(void) {
    for (int i = 0; i < N; i++) {
        juntas[i].x += juntas[i].vx * 0.01f;
        juntas[i].y += juntas[i].vy * 0.01f;
        juntas[i].z += juntas[i].vz * 0.01f;
    }
}

static void mover_aparte(void) {
    for (int i = 0; i < N; i++) {
        aparte.x[i] += aparte.vx[i] * 0.01f;
        aparte.y[i] += aparte.vy[i] * 0.01f;
        aparte.z[i] += aparte.vz[i] * 0.01f;
    }
}
// endregion

static double medir(void (*trabajo)(void)) {
    double menor = 1e18;
    for (int tanda = 0; tanda < TANDAS; tanda++) {
        struct timespec antes, despues;
        clock_gettime(CLOCK_MONOTONIC, &antes);
        trabajo();
        clock_gettime(CLOCK_MONOTONIC, &despues);
        double ns = (despues.tv_sec - antes.tv_sec) * 1e9 + (despues.tv_nsec - antes.tv_nsec);
        if (ns < menor) menor = ns;
    }
    return menor / N;
}

int main(void) {
    for (int i = 0; i < N; i++) {
        juntas[i] = (struct particula){.vx = i % 7, .vy = i % 5, .vz = i % 3, .vida = i % 100, .masa = 1};
        aparte.vx[i] = i % 7, aparte.vy[i] = i % 5, aparte.vz[i] = i % 3, aparte.vida[i] = i % 100;
    }
    puts("ns por partícula    juntas   aparte");
    printf("envejecer          %7.2f  %7.2f\n", medir(envejecer_juntas), medir(envejecer_aparte));
    printf("mover              %7.2f  %7.2f\n", medir(mover_juntas), medir(mover_aparte));
}
