// Mide cuánto tardan varios hilos en hacer un trabajo todos a la vez.
//
// Hace muchas tandas cortas. En cada una, los hilos salen juntos y se apunta lo que tarda el
// último. Si el sistema operativo le quita el procesador a alguno, la tanda se tira. Lo que se
// devuelve es la mediana de las que quedan: la mitad tardó menos y la otra mitad tardó más.
#define _GNU_SOURCE
#include <pthread.h>
#include <stdatomic.h>
#include <stdint.h>
#include <stdio.h>
#include <stdlib.h>
#include <sys/resource.h>
#include <time.h>

#define HILOS 8
#define TANDAS 301
#define POCAS 21     // con menos tandas buenas que estas no hay mediana que valga
#define SEGUNDOS 40  // lo más que se intenta

// Ocho procesadores que son ocho núcleos distintos en la máquina del libro.
static const int nucleo[HILOS] = {2, 4, 6, 0, 1, 3, 5, 7};

static void (*trabajo)(int hilo);
static int cuantos;
static double tardo[HILOS], tanda[TANDAS];
static int buenas;
alignas(64) static atomic_int presentes;
alignas(64) static atomic_int vuelta;
alignas(64) static atomic_bool interrumpida;
alignas(64) static atomic_bool basta;

static double nanosegundos(void) {
    struct timespec t;
    clock_gettime(CLOCK_MONOTONIC, &t);
    return t.tv_sec * 1e9 + t.tv_nsec;
}

static void quedate_en(int procesador) {
    cpu_set_t solo_este;
    CPU_ZERO(&solo_este);
    CPU_SET(procesador, &solo_este);
    pthread_setaffinity_np(pthread_self(), sizeof solo_este, &solo_este);
}

// Cuántas veces ha dejado este hilo el procesador.
static long pausas(void) {
    struct rusage uso;
    getrusage(RUSAGE_THREAD, &uso);
    return uso.ru_nivcsw + uso.ru_nvcsw;
}

// Nadie pasa de aquí hasta que han llegado todos.
static void esperar_a_todos(void) {
    int esta = atomic_load(&vuelta);
    if (atomic_fetch_add(&presentes, 1) == cuantos - 1) {
        atomic_store(&presentes, 0);
        atomic_store(&vuelta, esta + 1);
    } else {
        while (atomic_load(&vuelta) == esta) {}
    }
}

static void *repite(void *dato) {
    int yo = *(int *)dato;
    quedate_en(nucleo[yo]);
    double limite = nanosegundos() + SEGUNDOS * 1e9;
    while (!atomic_load(&basta)) {
        esperar_a_todos();
        long antes = pausas();
        esperar_a_todos();
        double salida = nanosegundos();
        trabajo(yo);
        tardo[yo] = nanosegundos() - salida;
        if (pausas() != antes) atomic_store(&interrumpida, true);
        esperar_a_todos();
        if (yo == 0) {
            if (!atomic_exchange(&interrumpida, false)) {
                tanda[buenas] = 0;
                for (int i = 0; i < cuantos; i++)
                    if (tardo[i] > tanda[buenas]) tanda[buenas] = tardo[i];
                buenas++;
            }
            if (buenas == TANDAS || nanosegundos() > limite) atomic_store(&basta, true);
        }
        esperar_a_todos();
    }
    return nullptr;
}

static int de_menor_a_mayor(const void *a, const void *b) {
    double x = *(const double *)a, y = *(const double *)b;
    return (x > y) - (x < y);
}

// Nanosegundos que tardan `n` hilos en hacer `que`, cada uno en su núcleo.
static double medir(int n, void (*que)(int hilo)) {
    static int numero[HILOS] = {0, 1, 2, 3, 4, 5, 6, 7};
    pthread_t hilo[HILOS];
    trabajo = que;
    cuantos = n;
    buenas = 0;
    atomic_store(&basta, false);
    // region: lanzar
    for (int i = 0; i < n; i++)
        pthread_create(&hilo[i], nullptr, repite, &numero[i]);
    for (int i = 0; i < n; i++)
        pthread_join(hilo[i], nullptr);
    // endregion
    if (buenas < POCAS) {
        fputs("la máquina está demasiado ocupada para medir\n", stderr);
        exit(1);
    }
    qsort(tanda, buenas, sizeof tanda[0], de_menor_a_mayor);
    return tanda[buenas / 2];
}
