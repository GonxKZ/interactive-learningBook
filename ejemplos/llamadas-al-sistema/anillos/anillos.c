#include <fcntl.h>
#include <linux/io_uring.h>
#include <stdatomic.h>
#include <stdio.h>
#include <string.h>
#include <sys/mman.h>
#include <sys/syscall.h>
#include <unistd.h>

enum { PETICIONES = 64 };

static void *compartir(int anillos, size_t bytes, off_t cual) {
    return mmap(nullptr, bytes, PROT_READ | PROT_WRITE, MAP_SHARED | MAP_POPULATE, anillos, cual);
}

int main(void) {
    int nulo = open("/dev/null", O_WRONLY);
    struct io_uring_params p = {0};
    int anillos = syscall(SYS_io_uring_setup, PETICIONES, &p); // llamada 1
    if (anillos < 0) return perror("io_uring_setup"), 1;

    // region: compartir
    // Los dos anillos y las peticiones están en memoria que ven el programa y el núcleo.
    char *a = compartir(anillos, p.cq_off.cqes + p.cq_entries * sizeof(struct io_uring_cqe),
                        IORING_OFF_SQ_RING);
    struct io_uring_sqe *peticion =
        compartir(anillos, p.sq_entries * sizeof *peticion, IORING_OFF_SQES);
    // endregion
    unsigned *orden = (unsigned *)(a + p.sq_off.array);
    _Atomic unsigned *fin_de_envio = (_Atomic unsigned *)(a + p.sq_off.tail);
    _Atomic unsigned *fin_de_respuestas = (_Atomic unsigned *)(a + p.cq_off.tail);
    struct io_uring_cqe *respuesta = (struct io_uring_cqe *)(a + p.cq_off.cqes);

    // region: pedir
    for (unsigned i = 0; i < PETICIONES; i++) { // aquí no se entra en el núcleo
        memset(&peticion[i], 0, sizeof peticion[i]);
        peticion[i].opcode = IORING_OP_WRITE;
        peticion[i].fd = nulo;
        peticion[i].addr = (unsigned long)"hola\n";
        peticion[i].len = 5;
        orden[i] = i;
    }
    atomic_store_explicit(fin_de_envio, PETICIONES, memory_order_release);
    // Una sola llamada para las 64: «recógelas y espera a que acaben».
    syscall(SYS_io_uring_enter, anillos, PETICIONES, PETICIONES, IORING_ENTER_GETEVENTS, nullptr, 0);
    // endregion

    long escritos = 0;
    unsigned hechas = atomic_load_explicit(fin_de_respuestas, memory_order_acquire);
    for (unsigned i = 0; i < hechas; i++) escritos += respuesta[i].res;
    printf("%u respuestas, %ld bytes escritos\n", hechas, escritos);
}
