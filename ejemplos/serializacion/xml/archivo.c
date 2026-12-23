#include <fcntl.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <sys/mman.h>
#include <unistd.h>
#include "xml.h"

enum { NOTAS = 1000, LARGO = 20000 };

/// Mil notas de veinte mil letras. En una de cada diez, un &lt; al final.
static size_t escribe(const char *nombre)
{
    FILE *f = fopen(nombre, "w");
    if (f == nullptr) exit(1);
    fputs("<notas>", f);
    for (int i = 0; i < NOTAS; ++i) {
        fputs("<nota>", f);
        for (int j = 0; j < LARGO; ++j) fputc('a' + j % 26, f);
        fputs(i % 10 == 0 ? "&lt;</nota>" : "</nota>", f);
    }
    fputs("</notas>", f);
    const long bytes = ftell(f);
    fclose(f);
    return (size_t)bytes;
}

/// Kilobytes que ya no son los del archivo sino una copia de este proceso.
static long copiados(const void *donde)
{
    char linea[256], empieza[32];
    long kb = 0;
    snprintf(empieza, sizeof empieza, "%lx-", (unsigned long)donde);
    FILE *f = fopen("/proc/self/smaps", "r");
    bool aqui = false;
    while (f && fgets(linea, sizeof linea, f)) {
        if (strncmp(linea, empieza, strlen(empieza)) == 0) aqui = true;
        if (aqui && sscanf(linea, "Anonymous: %ld", &kb) == 1) break;
    }
    if (f) fclose(f);
    return kb;
}

int main(void)
{
    const size_t largo = escribe("notas.xml");
    // region: proyecta
    int fd = open("notas.xml", O_RDONLY);
    char *s = mmap(nullptr, largo + 1, PROT_READ | PROT_WRITE,
                   MAP_PRIVATE, fd, 0);
    if (s == MAP_FAILED) return 1;
    const struct nodo *raiz = analiza(s);
    // endregion
    const long pagina = sysconf(_SC_PAGESIZE), cambiadas = copiados(s) * 1024 / pagina;
    printf("el archivo ocupa %zu páginas de %ld bytes\n",
           largo / (size_t)pagina + 1, pagina);
    printf("se han copiado %ld, las que ha habido que cambiar\n", cambiadas);
    printf("%zu nodos en %zu peticiones de memoria\n", nodos, paginas);
    printf("la nota 1 acaba en «%s»\n", raiz->primer_hijo->texto + LARGO - 3);

    char otra_vez[32] = {0};
    if (pread(fd, otra_vez, 13, 0) != 13) return 1;
    printf("el archivo sigue empezando por %s\n", otra_vez);
}
