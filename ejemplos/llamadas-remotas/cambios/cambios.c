// Cuántas veces cambia de hilo el procesador en una llamada a otro proceso.
#define _GNU_SOURCE
#include <pthread.h>
#include <sched.h>
#include <semaphore.h>
#include <stdio.h>
#include <string.h>
#include <sys/resource.h>
#include <sys/socket.h>
#include <sys/wait.h>
#include <unistd.h>

enum { LLAMADAS = 5000 };
static int enchufe;
static sem_t hay_paquete;

// region: directo
static void espera_paquete(void) {
    char datos[64];
    recv(enchufe, datos, sizeof datos, 0);
}

static void contesta(void) {
    send(enchufe, "butaca 1", 8, 0);
}
// endregion

// region: repartidor
static void *repartidor(void *nada) {
    for (int i = 0; i < LLAMADAS; i++) {
        espera_paquete();
        sem_post(&hay_paquete);  // despierta a quien lo quería
    }
    return nada;
}

static void espera_al_repartidor(void) {
    sem_wait(&hay_paquete);
}
// endregion

static long cambios(void) {
    struct rusage uso;
    getrusage(RUSAGE_SELF, &uso);
    return uso.ru_nvcsw;  // las veces que se ha parado a esperar
}

static void prueba(const char *nombre, void (*espera)(void)) {
    int par[2], resultado[2];
    socketpair(AF_UNIX, SOCK_DGRAM, 0, par);
    if (pipe(resultado) != 0) return;
    sem_init(&hay_paquete, 0, 0);
    pid_t hijo = fork();
    enchufe = par[hijo == 0];
    pthread_t hilo;
    if (espera == espera_al_repartidor) pthread_create(&hilo, NULL, repartidor, NULL);
    long antes = cambios();
    for (int i = 0; i < LLAMADAS; i++) {
        if (hijo != 0) contesta();  // el cliente empieza
        espera();
        if (hijo == 0) contesta();
    }
    long mios = cambios() - antes, suyos;
    if (espera == espera_al_repartidor) pthread_join(hilo, NULL);
    if (hijo == 0) {
        if (write(resultado[1], &mios, sizeof mios) < 0) _exit(1);
        _exit(0);
    }
    if (read(resultado[0], &suyos, sizeof suyos) < 0) return;
    wait(NULL);
    printf("%-34s %.1f por llamada\n", nombre, (double)(mios + suyos) / LLAMADAS);
    fflush(stdout);
}

int main(void) {
    // Todos en el mismo núcleo, y sin quitarse el sitio: cada uno sigue hasta que tiene que esperar.
    cpu_set_t uno;
    CPU_ZERO(&uno);
    CPU_SET(sched_getcpu(), &uno);
    sched_setaffinity(0, sizeof uno, &uno);
    sched_setscheduler(0, SCHED_BATCH, &(struct sched_param){0});
    prueba("cada uno espera su paquete", espera_paquete);
    prueba("un hilo los recibe y los reparte", espera_al_repartidor);
}
