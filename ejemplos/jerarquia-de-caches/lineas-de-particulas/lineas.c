#include <stdio.h>
#include <string.h>

enum { N = 1 << 16 };

struct particula { float x, y, z, vx, vy, vz, vida, masa; };
static struct particula juntas[N];
static struct { float x[N], y[N], z[N], vx[N], vy[N], vz[N], vida[N], masa[N]; } aparte;

[[gnu::noinline]] static int envejecer_juntas(void) {
    int vivas = 0;
    for (int i = 0; i < N; i++) juntas[i].vida -= 0.01f, vivas += juntas[i].vida > 0;
    return vivas;
}

[[gnu::noinline]] static int envejecer_aparte(void) {
    int vivas = 0;
    for (int i = 0; i < N; i++) aparte.vida[i] -= 0.01f, vivas += aparte.vida[i] > 0;
    return vivas;
}

[[gnu::noinline]] static int mover_juntas(void) {
    for (int i = 0; i < N; i++)
        juntas[i].x += juntas[i].vx * 0.01f, juntas[i].y += juntas[i].vy * 0.01f, juntas[i].z += juntas[i].vz * 0.01f;
    return 0;
}

[[gnu::noinline]] static int mover_aparte(void) {
    for (int i = 0; i < N; i++)
        aparte.x[i] += aparte.vx[i] * 0.01f, aparte.y[i] += aparte.vy[i] * 0.01f, aparte.z[i] += aparte.vz[i] * 0.01f;
    return 0;
}

int main(int cuantos, char *argumentos[]) {
    if (cuantos != 2) return 1;
    const char *cual = argumentos[1];
    for (int i = 0; i < N; i++) juntas[i].vida = aparte.vida[i] = i % 100;
    int vivas = strcmp(cual, "envejecer_juntas") == 0 ? envejecer_juntas()
              : strcmp(cual, "envejecer_aparte") == 0 ? envejecer_aparte()
              : strcmp(cual, "mover_juntas") == 0     ? mover_juntas()
                                                      : mover_aparte();
    printf("%d\n", vivas);
}
