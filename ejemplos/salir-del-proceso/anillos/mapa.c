#include "anillo.h"

int main(void) {
    struct io_uring_params p = {0};
    syscall(SYS_io_uring_setup, 8, &p);
    printf("envío:       cabeza en %u, cola en %u\n", p.sq_off.head,
           p.sq_off.tail);
    printf("terminación: cabeza en %u, cola en %u\n", p.cq_off.head,
           p.cq_off.tail);
    printf("%u respuestas desde %u, índices desde %u, %u entradas aparte\n",
           p.cq_entries, p.cq_off.cqes, p.sq_off.array, p.sq_entries);
}
