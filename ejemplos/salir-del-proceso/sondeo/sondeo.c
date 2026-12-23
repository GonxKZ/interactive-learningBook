#include <fcntl.h>
#include "anillo.h"

enum { PETICIONES = 10000 };

int main(void) {
    struct anillos a = abrir(8, IORING_SETUP_SQPOLL);
    int nulo = open("/dev/null", O_WRONLY);
    int pedidas = 0, hechas = 0;
    Respuesta r;
    while (hechas < PETICIONES) {
        if (pedidas < PETICIONES && *a.cola - *a.cabeza < 8) {
            pedir(&a, (Entrada){.opcode = IORING_OP_WRITE, .fd = nulo,
                                .addr = (unsigned long)"x", .len = 1});
            pedidas++;
            atomic_thread_fence(memory_order_seq_cst);
            if (*a.banderas & IORING_SQ_NEED_WAKEUP) { // está dormido
                syscall(SYS_io_uring_enter, a.fd, 0, 0,
                        IORING_ENTER_SQ_WAKEUP, nullptr, 0);
                dprintf(2, " %d", pedidas);
            }
        }
        while (recoger(&a, &r)) hechas += r.res;
    }
    dprintf(1, "%d letras escritas. Hilos de este proceso:\n", hechas);
    char orden[64];
    snprintf(orden, sizeof orden, "cat /proc/%d/task/*/comm", getpid());
    system(orden);
}
