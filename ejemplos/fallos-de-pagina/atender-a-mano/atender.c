#define _GNU_SOURCE
#include <fcntl.h>
#include <linux/userfaultfd.h>
#include <pthread.h>
#include <stdio.h>
#include <sys/ioctl.h>
#include <sys/mman.h>
#include <sys/syscall.h>
#include <unistd.h>

enum { PAGINAS = 16 };
static int avisos;                       // por aquí llegan los fallos, como si fuera un archivo
static char *zona;

// region: atender
// Un hilo que hace de núcleo: espera un fallo, prepara la página y la coloca.
static void *atender(void *nada) {
    static char pagina[4096] __attribute__((aligned(4096)));
    struct uffd_msg aviso;
    while (read(avisos, &aviso, sizeof aviso) == sizeof aviso) {
        long n = ((char *)aviso.arg.pagefault.address - zona) / 4096;
        printf("  fallo en la página %ld\n", n);
        snprintf(pagina, sizeof pagina, "soy la página %ld", n);
        struct uffdio_copy copia = {
            .dst = (unsigned long)(zona + n * 4096),
            .src = (unsigned long)pagina,
            .len = 4096,
        };
        ioctl(avisos, UFFDIO_COPY, &copia);       // coloca la página y despierta al que esperaba
    }
    return nada;
}
// endregion

int main(void) {
    zona = mmap(NULL, PAGINAS * 4096, PROT_READ | PROT_WRITE,
                MAP_PRIVATE | MAP_ANONYMOUS, -1, 0);

    // region: preparar
    avisos = (int)syscall(SYS_userfaultfd, O_CLOEXEC | UFFD_USER_MODE_ONLY);
    struct uffdio_api version = {.api = UFFD_API};
    struct uffdio_register region = {
        .range = {.start = (unsigned long)zona, .len = PAGINAS * 4096},
        .mode = UFFDIO_REGISTER_MODE_MISSING,
    };
    if (avisos < 0 || ioctl(avisos, UFFDIO_API, &version) != 0 ||
        ioctl(avisos, UFFDIO_REGISTER, &region) != 0) {
        perror("userfaultfd");
        return 1;
    }
    // endregion
    pthread_t h;
    pthread_create(&h, NULL, atender, NULL);

    int cuales[] = {3, 9, 3};
    for (int i = 0; i < 3; i++) {
        printf("leo la página %d\n", cuales[i]);
        char primera = zona[cuales[i] * 4096];    // aquí se para, si la página no está
        printf("  empieza por «%c» y dice: %s\n", primera, zona + cuales[i] * 4096);
    }
}
