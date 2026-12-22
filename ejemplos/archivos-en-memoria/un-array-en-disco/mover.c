#include <fcntl.h>
#include <stdio.h>
#include <sys/mman.h>
#include <unistd.h>

struct particula {
    int x;
    int v;
};

int main(void) {
    // region: proyectar
    int fd = open("caja.bin", O_RDWR);
    struct particula *caja = mmap(NULL, 4 * sizeof(struct particula),
                                  PROT_READ | PROT_WRITE, MAP_SHARED, fd, 0);
    if (caja == MAP_FAILED) {
        perror("mmap");
        return 1;
    }
    close(fd); // la proyección sigue en pie sin el descriptor
    // endregion

    // region: mover
    for (int i = 0; i < 4; i++) {
        caja[i].x += caja[i].v;
    }
    // endregion
}
