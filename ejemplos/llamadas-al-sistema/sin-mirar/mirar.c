#define _GNU_SOURCE
#include <errno.h>
#include <fcntl.h>
#include <stdio.h>
#include <string.h>
#include <sys/mman.h>
#include <unistd.h>

// region: probar
static void probar(const char *que, int donde, const void *desde, size_t cuantos) {
    long escritos = write(donde, desde, cuantos);
    printf("%s: %ld%s%s\n", que, escritos, escritos < 0 ? ", " : "",
           escritos < 0 ? strerrorname_np(errno) : "");
}

int main(void) {
    const void *ocho = (const void *)8;                        // ahí no hay nada
    const void *del_nucleo = (const void *)0xffffffff81000000; // en la mitad del núcleo
    int nulo = open("/dev/null", O_WRONLY), tubo[2];
    if (pipe(tubo) != 0) return 1;
    // Dos páginas seguidas, y se devuelve la segunda.
    char *trozo = mmap(nullptr, 2 * 4096, PROT_READ | PROT_WRITE, MAP_PRIVATE | MAP_ANONYMOUS, -1, 0);
    munmap(trozo + 4096, 4096);

    probar("5 bytes de la 8 a una tubería", tubo[1], ocho, 5);
    probar("5 bytes de la 8 a /dev/null", nulo, ocho, 5);
    probar("5 bytes del núcleo a /dev/null", nulo, del_nucleo, 5);
    probar("5000 bytes, y solo hay 4096, a una tubería", tubo[1], trozo, 5000);
}
// endregion
