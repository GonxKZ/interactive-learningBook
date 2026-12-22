#include <pthread.h>
#include <stdio.h>
#include <string.h>
#include <sys/resource.h>
#include <unistd.h>

enum { CONEXIONES = 400 };

// region: conexion
struct conexion {
    int estado, faltan, tiene;
    char texto[9];
};
// endregion

static int tubo[CONEXIONES][2];

static void *atender(void *dato) {
    const int *extremo = dato;
    char cifra, texto[9];
    while (read(extremo[0], &cifra, 1) == 1)
        for (int i = 0; i < cifra - '0'; i++)
            if (read(extremo[0], &texto[i], 1) != 1) return nullptr;
    return nullptr;
}

// Lee una línea de /proc/self/status, en kB.
static long estado(const char *linea) {
    char texto[256];
    long kb = 0;
    FILE *f = fopen("/proc/self/status", "r");
    if (f == nullptr) return -1;
    while (fgets(texto, sizeof texto, f) != nullptr)
        if (strncmp(texto, linea, strlen(linea)) == 0) sscanf(texto + strlen(linea), ": %ld", &kb);
    fclose(f);
    return kb;
}

int main(void) {
    pthread_t hilo[CONEXIONES];
    for (int i = 0; i < CONEXIONES; i++)
        if (pipe(tubo[i]) == -1) return 1;
    estado("VmRSS");
    long virtual = estado("VmSize"), residente = estado("VmRSS");
    for (int i = 0; i < CONEXIONES; i++)
        if (pthread_create(&hilo[i], nullptr, atender, tubo[i]) != 0) return 1;
    for (int i = 0; i < CONEXIONES; i++)
        if (write(tubo[i][1], "4ho", 3) != 3) return 1;
    usleep(300000);
    printf("como datos  %zu bytes por conexión\n", sizeof(struct conexion));
    printf("como hilo   %ld kB de direcciones y %.1f kB de memoria por conexión\n",
           (estado("VmSize") - virtual) / CONEXIONES,
           (double)(estado("VmRSS") - residente) / CONEXIONES);
    struct rusage antes, despues;
    getrusage(RUSAGE_SELF, &antes);
    for (int i = 0; i < CONEXIONES; i++)
        if (write(tubo[i][1], "l", 1) != 1) return 1;
    usleep(300000);
    getrusage(RUSAGE_SELF, &despues);
    printf("un byte a cada hilo   %ld esperas\n", despues.ru_nvcsw - antes.ru_nvcsw);
    for (int i = 0; i < CONEXIONES; i++) close(tubo[i][1]);
    for (int i = 0; i < CONEXIONES; i++) pthread_join(hilo[i], nullptr);
}
