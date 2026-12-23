#define _GNU_SOURCE
#include <errno.h>
#include <linux/io_uring.h>
#include <stdio.h>
#include <string.h>
#include <sys/mman.h>
#include <sys/socket.h>
#include <sys/syscall.h>
#include <unistd.h>

static void *trae(int anillo, size_t cuanto, off_t que) {
    return mmap(nullptr, cuanto, PROT_READ | PROT_WRITE, MAP_SHARED,
                anillo, que);
}

int main(void) {
    if (socket(AF_INET, SOCK_STREAM, 0) < 0) perror("con socket");

    struct io_uring_params p = {};
    int anillo = syscall(SYS_io_uring_setup, 1, &p);
    if (anillo < 0) {
        perror("con io_uring");
        return 0;
    }
    char *ida = trae(anillo, p.sq_off.array + 4, IORING_OFF_SQ_RING);
    char *vuelta =
        trae(anillo, p.cq_off.cqes + 2 * sizeof(struct io_uring_cqe),
             IORING_OFF_CQ_RING);
    struct io_uring_sqe *peticion =
        trae(anillo, sizeof *peticion, IORING_OFF_SQES);

    // region: pedir
    *peticion = (struct io_uring_sqe){
        .opcode = IORING_OP_SOCKET, .fd = AF_INET, .off = SOCK_STREAM};
    *(unsigned *)(ida + p.sq_off.tail) = 1; // hay una petición
    syscall(SYS_io_uring_enter, anillo, 1, 1, IORING_ENTER_GETEVENTS,
            nullptr, 0);
    struct io_uring_cqe *respuesta = (void *)(vuelta + p.cq_off.cqes);
    // endregion
    if (respuesta->res < 0)
        printf("con io_uring: %s\n", strerror(-respuesta->res));
    else puts("con io_uring: tengo un socket");
}
