/*
 * Pregunta al núcleo de Linux en qué orden avisa de lo que llega a unas conexiones.
 *
 * Lee casos por la entrada, uno por línea, con las órdenes separadas por espacios. La primera dice de qué
 * modo se pregunta, cuántas conexiones hay y cuántos bytes caben en cada búfer:
 *
 *   nivel:4:512   epoll, que repite el aviso mientras queden datos
 *   flanco:4:512  epoll con EPOLLET, que avisa solo cuando llega algo
 *   anillo:4:512  io_uring, con una lectura pedida por conexión desde el principio
 *
 *   L2:300   llegan 300 bytes a la conexión 2        F2      el cliente de la conexión 2 cuelga
 *   E8       recoge ocho avisos como mucho           R2:512  lee hasta 512 bytes de la conexión 2
 *   P2       pide otra lectura para la conexión 2 (solo con io_uring)
 *
 * Contesta a cada E con las conexiones avisadas, en orden (con io_uring, `conexión=bytes`), y a cada R con
 * los bytes leídos, o con una raya si no había nada. Todo ocurre en un solo hilo: lo que llega ha llegado
 * del todo cuando acaba la orden, y el resultado no depende de cómo de ocupada esté la máquina.
 *
 *   gcc -O2 -Wall -Wextra -Werror -o avisos avisos.c
 */
#define _GNU_SOURCE
#include <errno.h>
#include <fcntl.h>
#include <linux/io_uring.h>
#include <netinet/in.h>
#include <netinet/tcp.h>
#include <signal.h>
#include <stdint.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <sys/epoll.h>
#include <sys/mman.h>
#include <sys/socket.h>
#include <sys/syscall.h>
#include <unistd.h>

enum { CONEXIONES = 64, BUFER = 8192, ENTRADAS = 256 };

static void exigir(int cierto, const char *que)
{
    if (!cierto) {
        fprintf(stderr, "%s: %s\n", que, strerror(errno));
        exit(1);
    }
}

/* io_uring sin biblioteca: dos colas compartidas con el núcleo y una llamada al sistema. */
struct anillo {
    int fd;
    unsigned *cabeza_sq, *cola_sq, *mascara_sq, *lugares, *cabeza_cq, *cola_cq, *mascara_cq;
    struct io_uring_sqe *peticiones;
    struct io_uring_cqe *terminadas;
    void *zonas[3];
    size_t tamanos[3];
};

static struct anillo abrir_anillo(void)
{
    struct io_uring_params p = {0};
    struct anillo a = {0};
    a.fd = (int)syscall(SYS_io_uring_setup, ENTRADAS, &p);
    exigir(a.fd >= 0, "io_uring_setup");
    a.tamanos[0] = p.sq_off.array + p.sq_entries * sizeof(unsigned);
    a.tamanos[1] = p.cq_off.cqes + p.cq_entries * sizeof(struct io_uring_cqe);
    a.tamanos[2] = p.sq_entries * sizeof(struct io_uring_sqe);
    const off_t donde[3] = {IORING_OFF_SQ_RING, IORING_OFF_CQ_RING, IORING_OFF_SQES};
    for (int i = 0; i < 3; i++) {
        a.zonas[i] = mmap(NULL, a.tamanos[i], PROT_READ | PROT_WRITE, MAP_SHARED | MAP_POPULATE, a.fd, donde[i]);
        exigir(a.zonas[i] != MAP_FAILED, "mmap");
    }
    char *sq = a.zonas[0], *cq = a.zonas[1];
    a.cabeza_sq = (unsigned *)(sq + p.sq_off.head);
    a.cola_sq = (unsigned *)(sq + p.sq_off.tail);
    a.mascara_sq = (unsigned *)(sq + p.sq_off.ring_mask);
    a.lugares = (unsigned *)(sq + p.sq_off.array);
    a.cabeza_cq = (unsigned *)(cq + p.cq_off.head);
    a.cola_cq = (unsigned *)(cq + p.cq_off.tail);
    a.mascara_cq = (unsigned *)(cq + p.cq_off.ring_mask);
    a.terminadas = (struct io_uring_cqe *)(cq + p.cq_off.cqes);
    a.peticiones = a.zonas[2];
    return a;
}

static void cerrar_anillo(struct anillo *a)
{
    for (int i = 0; i < 3; i++) munmap(a->zonas[i], a->tamanos[i]);
    close(a->fd);
}

static void pedir_lectura(struct anillo *a, int fd, int conexion, char *bufer, unsigned cuanto)
{
    const unsigned cola = *a->cola_sq;
    const unsigned lugar = cola & *a->mascara_sq;
    a->peticiones[lugar] = (struct io_uring_sqe){
        .opcode = IORING_OP_RECV,
        .fd = fd,
        .addr = (uint64_t)(uintptr_t)bufer,
        .len = cuanto,
        .user_data = (uint64_t)conexion,
    };
    a->lugares[lugar] = lugar;
    __atomic_store_n(a->cola_sq, cola + 1, __ATOMIC_RELEASE);
    exigir(syscall(SYS_io_uring_enter, a->fd, 1, 0, 0, NULL, 0) == 1, "io_uring_enter");
}

static int por_tcp;

/* Un extremo para el cliente (par[0]) y otro para el servidor (par[1]). */
static void conectar(int par[2])
{
    if (!por_tcp) {
        exigir(socketpair(AF_UNIX, SOCK_STREAM, 0, par) == 0, "socketpair");
        return;
    }
    const int escucha = socket(AF_INET, SOCK_STREAM, 0);
    struct sockaddr_in sitio = {.sin_family = AF_INET, .sin_addr = {htonl(INADDR_LOOPBACK)}};
    socklen_t largo = sizeof sitio;
    exigir(escucha >= 0 && bind(escucha, (struct sockaddr *)&sitio, largo) == 0 && listen(escucha, 1) == 0 &&
               getsockname(escucha, (struct sockaddr *)&sitio, &largo) == 0,
           "escuchar");
    par[0] = socket(AF_INET, SOCK_STREAM, 0);
    exigir(par[0] >= 0 && connect(par[0], (struct sockaddr *)&sitio, largo) == 0, "connect");
    par[1] = accept(escucha, NULL, NULL);
    exigir(par[1] >= 0, "accept");
    const int si = 1;
    exigir(setsockopt(par[0], IPPROTO_TCP, TCP_NODELAY, &si, sizeof si) == 0, "TCP_NODELAY");
    close(escucha);
}

static void resolver(char *linea)
{
    static char mandado[1 << 16], buferes[CONEXIONES][BUFER];
    int pares[CONEXIONES][2], n = 0, cuanto = 0, epoll = -1;
    char modo[8], *resto = NULL;
    char *orden = strtok_r(linea, " \n", &resto);
    exigir(orden && sscanf(orden, "%7[a-z]:%d:%d", modo, &n, &cuanto) == 3, "primera orden");
    exigir(n > 0 && n <= CONEXIONES && cuanto > 0 && cuanto <= BUFER, "medidas");
    const int con_anillo = strcmp(modo, "anillo") == 0;
    struct anillo a;

    for (int c = 0; c < n; c++) conectar(pares[c]);
    if (con_anillo) {
        a = abrir_anillo();
        for (int c = 0; c < n; c++) pedir_lectura(&a, pares[c][1], c, buferes[c], (unsigned)cuanto);
    } else {
        epoll = epoll_create1(0);
        exigir(epoll >= 0, "epoll_create1");
        for (int c = 0; c < n; c++) {
            const int banderas = fcntl(pares[c][1], F_GETFL);
            exigir(fcntl(pares[c][1], F_SETFL, banderas | O_NONBLOCK) == 0, "O_NONBLOCK");
            struct epoll_event interes = {.events = EPOLLIN, .data = {.fd = c}};
            if (strcmp(modo, "flanco") == 0) interes.events |= EPOLLET;
            exigir(epoll_ctl(epoll, EPOLL_CTL_ADD, pares[c][1], &interes) == 0, "epoll_ctl");
        }
    }

    const char *separador = "";
    while ((orden = strtok_r(NULL, " \n", &resto)) != NULL) {
        int c = 0, bytes = 0;
        const int leidos = sscanf(orden + 1, "%d:%d", &c, &bytes);
        exigir(leidos >= 1 && (orden[0] == 'E' || (c >= 0 && c < n)), "orden");
        switch (orden[0]) {
        case 'L':
            exigir(write(pares[c][0], mandado, (size_t)bytes) == bytes, "write");
            break;
        case 'F':
            exigir(close(pares[c][0]) == 0, "close");
            pares[c][0] = -1;
            break;
        case 'P':
            pedir_lectura(&a, pares[c][1], c, buferes[c], (unsigned)cuanto);
            break;
        case 'R': {
            const ssize_t r = read(pares[c][1], buferes[c], (size_t)bytes);
            exigir(r >= 0 || errno == EAGAIN, "read");
            if (r < 0) printf("%s-", separador);
            else printf("%s%zd", separador, r);
            separador = " ";
            break;
        }
        case 'E':
            printf("%s[", separador);
            if (con_anillo) {
                unsigned cabeza = *a.cabeza_cq;
                const unsigned cola = __atomic_load_n(a.cola_cq, __ATOMIC_ACQUIRE);
                for (int i = 0; i < c && cabeza != cola; i++, cabeza++) {
                    const struct io_uring_cqe *una = &a.terminadas[cabeza & *a.mascara_cq];
                    printf("%s%d=%d", i ? "," : "", (int)una->user_data, una->res);
                }
                __atomic_store_n(a.cabeza_cq, cabeza, __ATOMIC_RELEASE);
            } else {
                struct epoll_event avisos[CONEXIONES];
                const int cuantos = epoll_wait(epoll, avisos, c < CONEXIONES ? c : CONEXIONES, 0);
                exigir(cuantos >= 0, "epoll_wait");
                for (int i = 0; i < cuantos; i++) printf("%s%d", i ? "," : "", avisos[i].data.fd);
            }
            printf("]");
            separador = " ";
            break;
        default:
            exigir(0, "orden desconocida");
        }
    }
    printf("\n");

    if (con_anillo) cerrar_anillo(&a);
    else close(epoll);
    for (int c = 0; c < n; c++) {
        if (pares[c][0] >= 0) close(pares[c][0]);
        close(pares[c][1]);
    }
}

/* Un archivo corriente no se puede vigilar con epoll, y sí se puede leer con io_uring. */
static void probar_archivo(const char *ruta)
{
    const int fd = open(ruta, O_RDONLY);
    const int epoll = epoll_create1(0);
    exigir(fd >= 0 && epoll >= 0, ruta);
    struct epoll_event interes = {.events = EPOLLIN};
    const int r = epoll_ctl(epoll, EPOLL_CTL_ADD, fd, &interes);
    printf("epoll_ctl %s\n", r == 0 ? "ok" : errno == EPERM ? "EPERM" : strerror(errno));

    static char bufer[BUFER];
    struct anillo a = abrir_anillo();
    pedir_lectura(&a, fd, 7, bufer, BUFER);
    a.peticiones[0].opcode = IORING_OP_NOP;
    /* RECV solo vale para conexiones: con un archivo hay que pedir READ. */
    const unsigned cola = *a.cola_sq, lugar = cola & *a.mascara_sq;
    a.peticiones[lugar] = (struct io_uring_sqe){.opcode = IORING_OP_READ,
                                               .fd = fd,
                                               .addr = (uint64_t)(uintptr_t)bufer,
                                               .len = BUFER,
                                               .user_data = 8};
    a.lugares[lugar] = lugar;
    __atomic_store_n(a.cola_sq, cola + 1, __ATOMIC_RELEASE);
    exigir(syscall(SYS_io_uring_enter, a.fd, 1, 2, IORING_ENTER_GETEVENTS, NULL, 0) == 1, "io_uring_enter");
    for (unsigned i = *a.cabeza_cq; i != __atomic_load_n(a.cola_cq, __ATOMIC_ACQUIRE); i++) {
        const struct io_uring_cqe *una = &a.terminadas[i & *a.mascara_cq];
        printf("io_uring %s %s\n", una->user_data == 7 ? "recv" : "read", una->res > 0 ? "ok" : strerror(-una->res));
    }
    cerrar_anillo(&a);
    close(epoll);
    close(fd);
}

int main(int argc, char **argv)
{
    signal(SIGPIPE, SIG_IGN);
    if (argc == 3 && strcmp(argv[1], "archivo") == 0) {
        probar_archivo(argv[2]);
        return 0;
    }
    por_tcp = argc == 2 && strcmp(argv[1], "tcp") == 0;
    static char linea[1 << 16];
    while (fgets(linea, sizeof linea, stdin)) resolver(linea);
    return 0;
}
