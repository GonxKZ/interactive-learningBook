#include <fcntl.h>
#include "anillo.h"

int main(void) {
    struct anillos a = abrir(8, 0);
    int archivo = open("nota.txt", O_RDWR | O_CREAT | O_TRUNC, 0600);
    write(archivo, "sol", 3);

    // Desde ahora, el archivo es el 0 de este anillo.
    syscall(SYS_io_uring_register, a.fd, IORING_REGISTER_FILES, &archivo, 1);
    close(archivo);

    char trozo[8] = "";
    Entrada e = {.opcode = IORING_OP_READ, .len = 3,
                 .addr = (unsigned long)trozo};
    e.fd = archivo, e.user_data = 1;
    pedir(&a, e);
    e.fd = 0, e.flags = IOSQE_FIXED_FILE, e.user_data = 2;
    pedir(&a, e);
    entrar(&a, 2, 2);

    Respuesta r;
    while (recoger(&a, &r))
        printf("petición %llu: %d %s\n", r.user_data, r.res,
               r.res < 0 ? strerror(-r.res) : trozo);
}
