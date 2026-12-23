#include <linux/io_uring.h>
#include <stdatomic.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <sys/mman.h>
#include <sys/syscall.h>
#include <unistd.h>

typedef struct io_uring_sqe Entrada;     // lo que se pide, 64 bytes
typedef struct io_uring_cqe Respuesta;   // lo que contestan, 16 bytes

struct anillos {
    int fd;
    // envío: el programa mueve la cola y el núcleo, la cabeza
    _Atomic unsigned *cabeza, *cola, *banderas;
    unsigned *indices, mascara;
    Entrada *entradas;
    // terminación: el núcleo mueve la cola y el programa, la cabeza
    _Atomic unsigned *t_cabeza, *t_cola;
    unsigned t_mascara;
    Respuesta *respuestas;
};

// region: abrir
static struct anillos abrir(unsigned cuantas, unsigned opciones) {
    struct io_uring_params p = {.flags = opciones};
    struct anillos a = {.fd = syscall(SYS_io_uring_setup, cuantas, &p)};
    if (a.fd < 0) { perror("io_uring_setup"); exit(1); }

    int permisos = PROT_READ | PROT_WRITE;
    size_t bytes = p.cq_off.cqes + p.cq_entries * sizeof(Respuesta);
    char *m = mmap(nullptr, bytes, permisos, MAP_SHARED, a.fd,
                   IORING_OFF_SQ_RING);
    a.entradas = mmap(nullptr, p.sq_entries * sizeof(Entrada), permisos,
                      MAP_SHARED, a.fd, IORING_OFF_SQES);

    a.cabeza = (void *)(m + p.sq_off.head);
    a.cola = (void *)(m + p.sq_off.tail);
    a.banderas = (void *)(m + p.sq_off.flags);
    a.indices = (void *)(m + p.sq_off.array);
    a.mascara = p.sq_entries - 1;
    a.t_cabeza = (void *)(m + p.cq_off.head);
    a.t_cola = (void *)(m + p.cq_off.tail);
    a.t_mascara = p.cq_entries - 1;
    a.respuestas = (void *)(m + p.cq_off.cqes);
    return a;
}
// endregion

// region: pedir
static void pedir(struct anillos *a, Entrada e) {
    unsigned cola = *a->cola;
    unsigned donde = cola & a->mascara;
    a->entradas[donde] = e;
    a->indices[donde] = donde;
    atomic_store_explicit(a->cola, cola + 1, memory_order_release);
}
// endregion

// region: entrar
static int entrar(struct anillos *a, unsigned envio, unsigned espero) {
    return syscall(SYS_io_uring_enter, a->fd, envio, espero,
                   IORING_ENTER_GETEVENTS, nullptr, 0);
}
// endregion

// region: recoger
static bool recoger(struct anillos *a, Respuesta *r) {
    unsigned cabeza = *a->t_cabeza;
    if (cabeza == atomic_load_explicit(a->t_cola, memory_order_acquire))
        return false; // vacío
    *r = a->respuestas[cabeza & a->t_mascara];
    atomic_store_explicit(a->t_cabeza, cabeza + 1, memory_order_release);
    return true;
}
// endregion
