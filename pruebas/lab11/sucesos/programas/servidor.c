/*
 * El servidor de la mesa, de verdad: hilos de Linux, epoll e io_uring, con las mismas llegadas que recibe el
 * del laboratorio.
 *
 *   servidor <modo> <conexiones> <hilos> <grupo> <nivel|flanco> <apurar 0|1> <avisos por vez> <búfer> <escala>
 *
 * `modo` es `hilos`, `epoll` o `anillo`. Por la entrada llega una orden por línea, por orden de hora:
 *
 *   T conexión bytes disco cálculo   lo que pide esa conexión y lo que cuesta contestarle, en microsegundos
 *   L hora conexión bytes            a esa hora llegan esos bytes
 *
 * Todos los tiempos se multiplican por `escala`, para que lo que tarda el propio sistema no se note. Al
 * final escribe a quién ha contestado, en orden, cuántas veces ha llamado al sistema para saber, leer o
 * escribir, y cuántas veces se ha despertado un hilo, que lo cuenta el propio núcleo.
 *
 * Todo ocurre en un solo procesador, y los hilos del servidor van en segundo plano (SCHED_BATCH): así, cuando
 * varios clientes hablan a la vez, el servidor no se despierta entre uno y otro.
 *
 * El disco se imita con una espera: el hilo duerme o, con io_uring, se pide un temporizador. Calcular es
 * gastar procesador.
 *
 *   gcc -O2 -Wall -Wextra -Werror -pthread -o servidor servidor.c
 */
#define _GNU_SOURCE
#include <errno.h>
#include <fcntl.h>
#include <linux/io_uring.h>
#include <linux/time_types.h>
#include <pthread.h>
#include <sched.h>
#include <stdatomic.h>
#include <stdint.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <sys/epoll.h>
#include <sys/mman.h>
#include <sys/resource.h>
#include <sys/socket.h>
#include <sys/syscall.h>
#include <time.h>
#include <unistd.h>

enum { CONEXIONES = 128, HILOS = 160, BUFER = 8192, ENTRADAS = 256, LLEGADAS = 512 };

static struct {
    char modo;
    int conexiones, hilos, grupo, flanco, apurar, avisos, bufer;
    long escala;
} como;

static struct conexion {
    int cliente, servidor;
    long pide, recibidos, disco, calculo;
    char bufer[BUFER];
} conexiones[CONEXIONES];

static struct llegada {
    long en;
    int conexion;
    long bytes;
} llegadas[LLEGADAS];
static int cuantas_llegadas;

static atomic_int llamadas, contestadas;
static int orden[CONEXIONES];
static pid_t hilos[HILOS];
static atomic_int cuantos_hilos;
/* Veces que se durmió cada hilo que ya ha acabado, más una: la última vez despertó y no volvió a dormirse. */
static atomic_long acabados[HILOS];

static void exigir(int cierto, const char *que)
{
    if (!cierto) {
        fprintf(stderr, "%s: %s\n", que, strerror(errno));
        exit(1);
    }
}

static struct timespec en_tiempo(long micros)
{
    const long long nanos = (long long)micros * como.escala * 1000;
    return (struct timespec){.tv_sec = nanos / 1000000000, .tv_nsec = nanos % 1000000000};
}

static void dormir(long micros)
{
    struct timespec cuanto = en_tiempo(micros);
    while (clock_nanosleep(CLOCK_MONOTONIC, 0, &cuanto, &cuanto) == EINTR) {}
}

static void calcular(long micros)
{
    const struct timespec hace_falta = en_tiempo(micros);
    struct timespec empezo, ahora;
    clock_gettime(CLOCK_THREAD_CPUTIME_ID, &empezo);
    do clock_gettime(CLOCK_THREAD_CPUTIME_ID, &ahora);
    while ((ahora.tv_sec - empezo.tv_sec) * 1000000000LL + (ahora.tv_nsec - empezo.tv_nsec) <
           hace_falta.tv_sec * 1000000000LL + hace_falta.tv_nsec);
}

static void apuntar_respuesta(int c)
{
    orden[atomic_fetch_add(&contestadas, 1)] = c;
}

static void contestar(int c)
{
    llamadas++;
    exigir(write(conexiones[c].servidor, "ya", 2) == 2, "write");
    apuntar_respuesta(c);
}

static int presentarse(void)
{
    static atomic_int sitios;
    const int sitio = atomic_fetch_add(&sitios, 1);
    hilos[sitio] = (pid_t)syscall(SYS_gettid);
    const struct sched_param sin_prisa = {0};
    exigir(sched_setscheduler(0, SCHED_BATCH, &sin_prisa) == 0, "SCHED_BATCH");
    cuantos_hilos++;
    return sitio;
}

static void despedirse(int sitio)
{
    struct rusage uso;
    exigir(getrusage(RUSAGE_THREAD, &uso) == 0, "getrusage");
    acabados[sitio] = uso.ru_nvcsw + 1;
}

/* El grupo de trabajo: una cola con su cerrojo y su aviso. */
static pthread_mutex_t cerrojo = PTHREAD_MUTEX_INITIALIZER;
static pthread_cond_t hay_encargos = PTHREAD_COND_INITIALIZER;
static int encargos[CONEXIONES], primero, ultimo;

static void encargar(int c)
{
    pthread_mutex_lock(&cerrojo);
    encargos[ultimo++ % CONEXIONES] = c;
    pthread_cond_signal(&hay_encargos);
    pthread_mutex_unlock(&cerrojo);
}

static void *trabajar(void *nada)
{
    (void)nada;
    presentarse();
    for (;;) {
        pthread_mutex_lock(&cerrojo);
        while (primero == ultimo) pthread_cond_wait(&hay_encargos, &cerrojo);
        const int c = encargos[primero++ % CONEXIONES];
        pthread_mutex_unlock(&cerrojo);
        if (como.modo == 'e' && conexiones[c].disco > 0) dormir(conexiones[c].disco);
        if (conexiones[c].calculo > 0) calcular(conexiones[c].calculo);
        contestar(c);
    }
    return NULL;
}

/* Un hilo por cliente: el hilo coge conexiones en orden y no pasa a la siguiente hasta acabar con la suya. */
static atomic_int siguiente;

static void *atender_de_una_en_una(void *nada)
{
    (void)nada;
    int estrena = 1;
    const int sitio = presentarse();
    for (int c; (c = atomic_fetch_add(&siguiente, 1)) < como.conexiones;) {
        struct conexion *suya = &conexiones[c];
        while (suya->pide == 0 || suya->recibidos < suya->pide) {
            if (!estrena) llamadas++;
            estrena = 0;
            const ssize_t r = read(suya->servidor, suya->bufer, (size_t)como.bufer);
            exigir(r > 0, "read");
            suya->recibidos += r;
        }
        if (suya->disco > 0) dormir(suya->disco);
        if (suya->calculo > 0) calcular(suya->calculo);
        contestar(c);
    }
    despedirse(sitio);
    return NULL;
}

static void *repartir_con_epoll(void *nada)
{
    (void)nada;
    presentarse();
    const int epoll = epoll_create1(0);
    exigir(epoll >= 0, "epoll_create1");
    for (int c = 0; c < como.conexiones; c++) {
        struct epoll_event interes = {.events = EPOLLIN | (como.flanco ? EPOLLET : 0), .data = {.fd = c}};
        exigir(fcntl(conexiones[c].servidor, F_SETFL, O_NONBLOCK) == 0, "O_NONBLOCK");
        exigir(epoll_ctl(epoll, EPOLL_CTL_ADD, conexiones[c].servidor, &interes) == 0, "epoll_ctl");
    }
    for (int estrena = 1;; estrena = 0) {
        struct epoll_event avisos[CONEXIONES];
        if (!estrena) llamadas++;
        const int n = epoll_wait(epoll, avisos, como.avisos, -1);
        exigir(n > 0, "epoll_wait");
        for (int i = 0; i < n; i++) {
            const int c = avisos[i].data.fd;
            struct conexion *suya = &conexiones[c];
            ssize_t r;
            do {
                llamadas++;
                r = read(suya->servidor, suya->bufer, (size_t)como.bufer);
                exigir(r > 0 || (r < 0 && errno == EAGAIN), "read");
                if (r > 0) suya->recibidos += r;
            } while (como.apurar && r > 0 && suya->recibidos < suya->pide);
            if (r < 0 || suya->recibidos < suya->pide) continue;
            if (como.grupo > 0 && (suya->disco > 0 || suya->calculo > 0)) {
                encargar(c);
                continue;
            }
            if (suya->disco > 0) dormir(suya->disco);
            if (suya->calculo > 0) calcular(suya->calculo);
            contestar(c);
        }
    }
    return NULL;
}

/* io_uring sin biblioteca. */
static struct {
    int fd;
    unsigned *cola_sq, *mascara_sq, *lugares, *cabeza_cq, *cola_cq, *mascara_cq, por_entregar;
    struct io_uring_sqe *peticiones;
    struct io_uring_cqe *hechas;
} anillo;

static void abrir_anillo(void)
{
    struct io_uring_params p = {0};
    anillo.fd = (int)syscall(SYS_io_uring_setup, ENTRADAS, &p);
    exigir(anillo.fd >= 0, "io_uring_setup");
    const size_t tamanos[3] = {p.sq_off.array + p.sq_entries * sizeof(unsigned),
                               p.cq_off.cqes + p.cq_entries * sizeof(struct io_uring_cqe),
                               p.sq_entries * sizeof(struct io_uring_sqe)};
    const off_t donde[3] = {IORING_OFF_SQ_RING, IORING_OFF_CQ_RING, IORING_OFF_SQES};
    char *zonas[3];
    for (int i = 0; i < 3; i++) {
        zonas[i] = mmap(NULL, tamanos[i], PROT_READ | PROT_WRITE, MAP_SHARED | MAP_POPULATE, anillo.fd, donde[i]);
        exigir(zonas[i] != MAP_FAILED, "mmap");
    }
    anillo.cola_sq = (unsigned *)(zonas[0] + p.sq_off.tail);
    anillo.mascara_sq = (unsigned *)(zonas[0] + p.sq_off.ring_mask);
    anillo.lugares = (unsigned *)(zonas[0] + p.sq_off.array);
    anillo.cabeza_cq = (unsigned *)(zonas[1] + p.cq_off.head);
    anillo.cola_cq = (unsigned *)(zonas[1] + p.cq_off.tail);
    anillo.mascara_cq = (unsigned *)(zonas[1] + p.cq_off.ring_mask);
    anillo.hechas = (struct io_uring_cqe *)(zonas[1] + p.cq_off.cqes);
    anillo.peticiones = (struct io_uring_sqe *)zonas[2];
}

enum { LECTURA, DISCO, RESPUESTA };

static void pedir(int que, int c)
{
    static struct __kernel_timespec esperas[CONEXIONES];
    const unsigned cola = *anillo.cola_sq, lugar = cola & *anillo.mascara_sq;
    struct io_uring_sqe *una = &anillo.peticiones[lugar];
    *una = (struct io_uring_sqe){.user_data = (uint64_t)(c * 4 + que), .fd = conexiones[c].servidor};
    if (que == DISCO) {
        const struct timespec cuanto = en_tiempo(conexiones[c].disco);
        esperas[c] = (struct __kernel_timespec){.tv_sec = cuanto.tv_sec, .tv_nsec = cuanto.tv_nsec};
        una->opcode = IORING_OP_TIMEOUT;
        una->fd = -1;
        una->addr = (uint64_t)(uintptr_t)&esperas[c];
        una->len = 1;
    } else {
        una->opcode = que == LECTURA ? IORING_OP_RECV : IORING_OP_SEND;
        una->addr = (uint64_t)(uintptr_t)(que == LECTURA ? conexiones[c].bufer : "ya");
        una->len = que == LECTURA ? (unsigned)como.bufer : 2;
    }
    anillo.lugares[lugar] = lugar;
    __atomic_store_n(anillo.cola_sq, cola + 1, __ATOMIC_RELEASE);
    anillo.por_entregar++;
}

static void *repartir_con_anillo(void *nada)
{
    (void)nada;
    presentarse();
    abrir_anillo();
    for (int c = 0; c < como.conexiones; c++) pedir(LECTURA, c);
    for (int estrena = 1;; estrena = 0) {
        if (!estrena) llamadas++;
        const long r = syscall(SYS_io_uring_enter, anillo.fd, anillo.por_entregar, 1, IORING_ENTER_GETEVENTS, NULL, 0);
        exigir(r == (long)anillo.por_entregar, "io_uring_enter");
        anillo.por_entregar = 0;
        unsigned cabeza = *anillo.cabeza_cq;
        for (; cabeza != __atomic_load_n(anillo.cola_cq, __ATOMIC_ACQUIRE); cabeza++) {
            const struct io_uring_cqe hecha = anillo.hechas[cabeza & *anillo.mascara_cq];
            const int c = (int)(hecha.user_data / 4), que = (int)(hecha.user_data % 4);
            struct conexion *suya = &conexiones[c];
            if (que == RESPUESTA) {
                exigir(hecha.res == 2, "send");
                apuntar_respuesta(c);
                continue;
            }
            if (que == LECTURA) {
                exigir(hecha.res > 0, "recv");
                suya->recibidos += hecha.res;
                if (suya->recibidos < suya->pide) {
                    pedir(LECTURA, c);
                    continue;
                }
                if (suya->disco > 0) {
                    pedir(DISCO, c);
                    continue;
                }
            }
            if (suya->calculo > 0 && como.grupo > 0) {
                encargar(c);
                continue;
            }
            if (suya->calculo > 0) calcular(suya->calculo);
            pedir(RESPUESTA, c);
        }
        __atomic_store_n(anillo.cabeza_cq, cabeza, __ATOMIC_RELEASE);
    }
    return NULL;
}

/* Veces que se han dormido por su cuenta los hilos, según el núcleo; o algo negativo si alguno no duerme. */
static long veces_dormidos(void)
{
    long suma = 0;
    for (int i = 0; i < cuantos_hilos; i++) {
        char ruta[64], linea[256];
        if (acabados[i] > 0) {
            suma += acabados[i];
            continue;
        }
        snprintf(ruta, sizeof ruta, "/proc/self/task/%d/status", hilos[i]);
        FILE *f = fopen(ruta, "r");
        if (!f) return -2; /* justo está acabando: se vuelve a mirar */
        while (fgets(linea, sizeof linea, f)) {
            long veces;
            char como_esta;
            if (sscanf(linea, "State: %c", &como_esta) == 1 && como_esta != 'S') {
                fclose(f);
                return -3;
            }
            if (sscanf(linea, "voluntary_ctxt_switches: %ld", &veces) == 1) suma += veces;
        }
        fclose(f);
    }
    return suma;
}

/* Espera a que nada cambie durante un rato: todos los hilos duermen y no van a despertarse solos. */
static long reposar(long micros)
{
    long antes = -1, ahora = veces_dormidos();
    int hechas = llamadas;
    while (ahora < 0 || ahora != antes || hechas != llamadas) {
        antes = ahora;
        hechas = llamadas;
        dormir(micros);
        ahora = veces_dormidos();
    }
    return ahora;
}

int main(int argc, char **argv)
{
    exigir(argc == 10, "faltan argumentos");
    como.modo = argv[1][0];
    como.conexiones = atoi(argv[2]);
    como.hilos = atoi(argv[3]);
    como.grupo = atoi(argv[4]);
    como.flanco = strcmp(argv[5], "flanco") == 0;
    como.apurar = atoi(argv[6]);
    como.avisos = atoi(argv[7]);
    como.bufer = atoi(argv[8]);
    como.escala = atol(argv[9]);
    exigir(como.conexiones <= CONEXIONES && como.hilos + como.grupo < HILOS && como.bufer <= BUFER, "medidas");

    cpu_set_t uno;
    CPU_ZERO(&uno);
    CPU_SET(sched_getcpu(), &uno);
    exigir(sched_setaffinity(0, sizeof uno, &uno) == 0, "sched_setaffinity");

    long mas_largo = 1000;
    char linea[256];
    while (fgets(linea, sizeof linea, stdin)) {
        int c;
        long a, b, d;
        if (sscanf(linea, "T %d %ld %ld %ld", &c, &a, &b, &d) == 4) {
            conexiones[c].pide = a;
            conexiones[c].disco = b;
            conexiones[c].calculo = d;
            if (b + d > mas_largo) mas_largo = b + d;
        } else if (sscanf(linea, "L %ld %d %ld", &a, &c, &b) == 3) {
            llegadas[cuantas_llegadas++] = (struct llegada){.en = a, .conexion = c, .bytes = b};
        }
    }
    for (int c = 0; c < como.conexiones; c++) {
        int par[2];
        exigir(socketpair(AF_UNIX, SOCK_STREAM, 0, par) == 0, "socketpair");
        conexiones[c].cliente = par[0];
        conexiones[c].servidor = par[1];
    }

    pthread_attr_t atributos;
    size_t pila;
    exigir(pthread_attr_init(&atributos) == 0 && pthread_attr_getstacksize(&atributos, &pila) == 0, "pila");
    const int repartidores = como.modo == 'h' ? como.hilos : 1;
    for (int i = 0; i < repartidores + como.grupo; i++) {
        void *(*que)(void *) = i >= repartidores    ? trabajar
                               : como.modo == 'h' ? atender_de_una_en_una
                               : como.modo == 'e' ? repartir_con_epoll
                                                  : repartir_con_anillo;
        pthread_t hilo;
        exigir(pthread_create(&hilo, NULL, que, NULL) == 0, "pthread_create");
    }
    while (cuantos_hilos < repartidores + como.grupo) dormir(10);
    const long al_empezar = reposar(200);

    struct timespec empezo;
    clock_gettime(CLOCK_MONOTONIC, &empezo);
    static char mandado[1 << 16];
    for (int i = 0; i < cuantas_llegadas; i++) {
        const struct timespec falta = en_tiempo(llegadas[i].en);
        struct timespec hora = {.tv_sec = empezo.tv_sec + falta.tv_sec, .tv_nsec = empezo.tv_nsec + falta.tv_nsec};
        if (hora.tv_nsec >= 1000000000) {
            hora.tv_sec++;
            hora.tv_nsec -= 1000000000;
        }
        /* Aunque la hora ya haya pasado, esta llamada suelta el procesador un instante: a los que hablan a la vez
           no se les puede hacer pasar por ella. */
        const int otra_hora = i == 0 || llegadas[i].en != llegadas[i - 1].en;
        while (otra_hora && clock_nanosleep(CLOCK_MONOTONIC, TIMER_ABSTIME, &hora, NULL) == EINTR) {}
        exigir(write(conexiones[llegadas[i].conexion].cliente, mandado, (size_t)llegadas[i].bytes) == llegadas[i].bytes,
               "mandar");
    }
    const long al_acabar = reposar(mas_largo * 2);

    printf("contesta ");
    for (int i = 0; i < contestadas; i++) printf("%s%d", i ? "," : "", orden[i]);
    printf(" llamadas %d despertares %ld pila %zu\n", (int)llamadas, al_acabar - al_empezar, pila);
    fflush(stdout);
    _exit(0);
}
