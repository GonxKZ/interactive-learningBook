#include <linux/aio_abi.h>
#include <signal.h>
#include <stdio.h>
#include <sys/syscall.h>
#include <unistd.h>

void alarma(int) {
    static const char aviso[] = "un segundo, y io_submit sigue sin volver\n";
    write(1, aviso, sizeof aviso - 1);
}

int main(void) {
    int tubo[2];
    pipe(tubo); // vacío: quien lea de él tiene que esperar
    aio_context_t contexto = 0;
    syscall(SYS_io_setup, 8, &contexto);

    char letra;
    struct iocb peticion = {
        .aio_lio_opcode = IOCB_CMD_PREAD,
        .aio_fildes = tubo[0],
        .aio_buf = (unsigned long)&letra,
        .aio_nbytes = 1,
    };
    struct iocb *lista[] = {&peticion};

    sigaction(SIGALRM, &(struct sigaction){.sa_handler = alarma}, nullptr);
    alarm(1);
    syscall(SYS_io_submit, contexto, 1, lista);
    dprintf(1, "ha vuelto\n");
}
