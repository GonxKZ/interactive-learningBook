#define _GNU_SOURCE
#include <pthread.h>
#include <sched.h>
#include <stdatomic.h>
#include <stdio.h>
#include <time.h>

#define PRUEBAS 12
#define VUELTAS 30
#define TANDAS 20000

typedef void prueba(long vueltas, double a, double b);
extern prueba *const tabla_cero[PRUEBAS], *const tabla_nada[PRUEBAS], suma;     // en ventana.s

static const int cuantas[PRUEBAS] = {100, 140, 160, 200, 280, 320, 400, 600, 640, 800, 1200, 1280};

static double cronometrar(prueba *p, long vueltas) {
    struct timespec antes, despues;
    clock_gettime(CLOCK_MONOTONIC, &antes);
    p(vueltas, 2.0, 3.0);
    clock_gettime(CLOCK_MONOTONIC, &despues);
    return ((despues.tv_sec - antes.tv_sec) * 1e9 + (despues.tv_nsec - antes.tv_nsec)) / vueltas;
}

// Apunta en cada casilla los nanosegundos por vuelta de la tanda más rápida.
static void medir(double cero[PRUEBAS], double nada[PRUEBAS]) {
    for (int i = 0; i < PRUEBAS; i++) cero[i] = nada[i] = 1e9;
    for (int t = 0; t < TANDAS; t++)
        for (int i = 0; i < PRUEBAS; i++) {
            double c = cronometrar(tabla_cero[i], VUELTAS), n = cronometrar(tabla_nada[i], VUELTAS);
            if (c < cero[i]) cero[i] = c;
            if (n < nada[i]) nada[i] = n;
        }
}

static double un_ciclo(void) {
    double mejor = 1e9;
    for (int t = 0; t < TANDAS; t++) {
        double ns = cronometrar(suma, 1000) / 8;
        if (ns < mejor) mejor = ns;
    }
    return mejor;
}

static void quedarse_en(int cpu) {
    cpu_set_t una;
    CPU_ZERO(&una);
    CPU_SET(cpu, &una);
    sched_setaffinity(0, sizeof una, &una);
}

static atomic_bool basta;
static void *dar_vueltas(void *cpu) {
    quedarse_en(*(int *)cpu);
    while (!atomic_load_explicit(&basta, memory_order_relaxed)) {}
    return nullptr;
}

// Linux ve cada núcleo como dos procesadores y en este archivo dice cuáles son.
static bool companeros(int aqui, int *uno, int *otro) {
    char ruta[96];
    snprintf(ruta, sizeof ruta, "/sys/devices/system/cpu/cpu%d/topology/thread_siblings_list", aqui);
    FILE *f = fopen(ruta, "r");
    if (f == nullptr) return false;
    bool dos = fscanf(f, "%d%*[,-]%d", uno, otro) == 2;
    fclose(f);
    return dos;
}

int main(void) {
    un_ciclo();                             // para que el reloj del núcleo suba del todo
    double ciclo = un_ciclo();
    double cero[2][PRUEBAS], nada[2][PRUEBAS];
    medir(cero[0], nada[0]);

    int uno, otro;
    if (!companeros(sched_getcpu(), &uno, &otro)) {
        puts("Este núcleo no atiende a dos hilos a la vez.");
        return 1;
    }
    quedarse_en(uno);
    pthread_t hilo;
    if (pthread_create(&hilo, nullptr, dar_vueltas, &otro) != 0) return 1;
    medir(cero[1], nada[1]);
    atomic_store(&basta, true);
    pthread_join(hilo, nullptr);

    puts("                ciclos con xor     ciclos con nop");
    puts("instrucciones   solo  acompañado   solo  acompañado");
    for (int i = 0; i < PRUEBAS; i++)
        printf("%13d %6.0f %11.0f %6.0f %11.0f\n", cuantas[i],
               cero[0][i] / ciclo, cero[1][i] / ciclo, nada[0][i] / ciclo, nada[1][i] / ciclo);
}
