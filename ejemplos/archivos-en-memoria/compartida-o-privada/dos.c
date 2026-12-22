#include <fcntl.h>
#include <stdio.h>
#include <sys/mman.h>
#include <unistd.h>

int main(void) {
    int fd = open("nota", O_RDWR | O_CREAT | O_TRUNC, 0600);
    if (write(fd, "......", 6) != 6) return 1;

    // region: proyecciones
    int leer_y_escribir = PROT_READ | PROT_WRITE;
    char *comun = mmap(NULL, 6, leer_y_escribir, MAP_SHARED, fd, 0);
    char *privada = mmap(NULL, 6, leer_y_escribir, MAP_PRIVATE, fd, 0);
    // endregion

    // region: escrituras
    comun[0] = 'C';
    printf("tras comun[0]:   comun %.6s  privada %.6s\n", comun, privada);
    privada[2] = 'P';
    printf("tras privada[2]: comun %.6s  privada %.6s\n", comun, privada);
    comun[4] = 'C';
    printf("tras comun[4]:   comun %.6s  privada %.6s\n", comun, privada);
    // endregion

    // region: archivo
    char archivo[6];
    if (pread(fd, archivo, 6, 0) != 6) return 1;
    printf("en el archivo:   %.6s\n", archivo);
    // endregion
}
