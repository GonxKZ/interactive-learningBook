// Mide cuánto tardan varios hilos en hacer un trabajo todos a la vez.
//
// Hace muchas tandas cortas. En cada una, los hilos salen juntos y se apunta lo que tarda el
// último. Si alguno ha tenido que hacer cola por su procesador, porque lo usaba otro programa, la
// tanda se tira. Lo que se devuelve es la mediana de las que quedan.
#define _GNU_SOURCE
#include <fcntl.h>
#include <pthread.h>
#include <stdatomic.h>
#include <stdint.h>
#include <stdio.h>
#include <stdlib.h>
#include <time.h>
#include <unistd.h>

constexpr int MAXIMO = 16;
constexpr int TANDAS = 201;
constexpr int POCAS = 15;     // con menos tandas buenas no hay mediana que valga
constexpr int SEGUNDOS = 20;  // lo más que se intenta

static void (*trabajo)(void);
static int cuantos;
static double tardo[MAXIMO], tanda[TANDAS];
static int buenas;
alignas(64) static atomic_int presentes;
alignas(64) static atomic_int vuelta;
alignas(64) static atomic_bool interrumpida;
alignas(64) static atomic_bool basta;
static thread_local int yo;

static double nanosegundos(void) {
    struct timespec t;
    clock_gettime(CLOCK_MONOTONIC, &t);
    return (double)t.tv_sec * 1e9 + (double)t.tv_nsec;
}

// Nanosegundos que este hilo ha pasado listo para trabajar y sin procesador. Los lleva Linux, y son el
// segundo número de schedstat. Dormir ante un cerrojo no cuenta: eso es parte de lo que se mide.
static double en_cola(int schedstat) {
    char texto[96] = {0};
    unsigned long long trabajando, esperando;
    if (pread(schedstat, texto, sizeof texto - 1, 0) <= 0
        || sscanf(texto, "%llu %llu", &trabajando, &esperando) != 2) {
        perror("schedstat");
        exit(1);
    }
    return (double)esperando;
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
    yo = (int)(intptr_t)dato;
    cpu_set_t solo_este;   // en la máquina del libro, del 0 al 7 son ocho núcleos distintos
    CPU_ZERO(&solo_este);
    CPU_SET(yo, &solo_este);
    pthread_setaffinity_np(pthread_self(), sizeof solo_este, &solo_este);
    int schedstat = open("/proc/thread-self/schedstat", O_RDONLY);
    double limite = nanosegundos() + SEGUNDOS * 1e9;
    trabajo();             // la primera prepara lo que haga falta y no cuenta
    while (!atomic_load(&basta)) {
        esperar_a_todos();
        double antes = en_cola(schedstat);
        esperar_a_todos();
        double salida = nanosegundos();
        trabajo();
        tardo[yo] = nanosegundos() - salida;
        if (en_cola(schedstat) - antes > 0.05 * tardo[yo]) atomic_store(&interrumpida, true);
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
    close(schedstat);
    return nullptr;
}

static int de_menor_a_mayor(const void *a, const void *b) {
    double x = *(const double *)a, y = *(const double *)b;
    return (x > y) - (x < y);
}

// Nanosegundos que tardan `n` hilos en hacer `que`, cada uno en su procesador.
static double medir(int n, void (*que)(void)) {
    pthread_t hilo[MAXIMO];
    trabajo = que;
    cuantos = n;
    buenas = 0;
    atomic_store(&basta, false);
    for (int i = 0; i < n; i++) pthread_create(&hilo[i], nullptr, repite, (void *)(intptr_t)i);
    for (int i = 0; i < n; i++) pthread_join(hilo[i], nullptr);
    if (buenas < POCAS) {
        fprintf(stderr, "solo %d tandas buenas: la máquina está demasiado ocupada\n", buenas);
        exit(1);
    }
    qsort(tanda, (size_t)buenas, sizeof tanda[0], de_menor_a_mayor);
    return tanda[buenas / 2];
}
