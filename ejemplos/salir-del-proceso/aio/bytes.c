#include <linux/aio_abi.h>
#include <stdio.h>

int main(void) {
    printf("al pedir:     %zu + %zu bytes\n", sizeof(struct iocb),
           sizeof(struct iocb *));
    printf("al contestar: %zu bytes\n", sizeof(struct io_event));
}
