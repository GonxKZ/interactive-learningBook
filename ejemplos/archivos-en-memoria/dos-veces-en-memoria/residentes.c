#include <fcntl.h>
#include <stdio.h>
#include <stdlib.h>
#include <sys/mman.h>
#include <sys/resource.h>
#include <unistd.h>

enum { PAGINA = 4096, TAMANO = 64 << 20 }; // 64 MiB

// region: residentes
static void residentes(const char *cuando) {
    char linea[256];
    long anonimas = 0, de_archivo = 0;
    FILE *f = fopen("/proc/self/status", "r");
    while (fgets(linea, sizeof linea, f)) {
        sscanf(linea, "RssAnon: %ld", &anonimas);
        sscanf(linea, "RssFile: %ld", &de_archivo);
    }
    fclose(f);
    printf("%-14s %2ld MiB sin archivo, %2ld MiB de archivos\n", cuando,
           anonimas / 1024, de_archivo / 1024);
}
// endregion

int main(void) {
    int fd = open("datos", O_RDONLY);
    residentes("al empezar:");

    // region: leer
    char *copia = malloc(TAMANO);
    for (long leido = 0; leido < TAMANO;) {
        ssize_t n = read(fd, copia + leido, TAMANO - leido);
        if (n <= 0) return 1;
        leido += n;
    }
    residentes("tras read:");
    free(copia);
    // endregion
    residentes("tras free:");

    struct rusage antes, despues;
    getrusage(RUSAGE_SELF, &antes);
    // region: proyectar
    char *p = mmap(NULL, TAMANO, PROT_READ, MAP_SHARED, fd, 0);
    long suma = 0;
    for (long i = 0; i < TAMANO; i += PAGINA) {
        suma += p[i];
    }
    residentes("tras recorrer:");
    // endregion
    getrusage(RUSAGE_SELF, &despues);
    printf("%d páginas proyectadas con %ld fallos menores\n", TAMANO / PAGINA,
           despues.ru_minflt - antes.ru_minflt);
    return suma == 1; // usa la suma, para que el compilador no quite el bucle
}
