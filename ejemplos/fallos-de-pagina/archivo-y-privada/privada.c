#include <fcntl.h>
#include <stdio.h>
#include <sys/mman.h>
#include <unistd.h>

int main(void) {
    int archivo = open("nota.txt", O_RDWR | O_CREAT | O_TRUNC, 0600);
    if (archivo < 0 || write(archivo, "hola\n", 5) != 5) return 1;

    char *privada = mmap(NULL, 5, PROT_READ | PROT_WRITE, MAP_PRIVATE, archivo, 0);
    privada[0] = 'H';

    char leido[6] = "";
    if (pread(archivo, leido, 5, 0) != 5) return 1;
    printf("en la proyección: %.5s", privada);
    printf("en el archivo:    %s", leido);
}
