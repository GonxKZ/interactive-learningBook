#define _GNU_SOURCE
#include <fcntl.h>
#include <stdio.h>
#include <string.h>
#include <sys/mman.h>
#include <sys/stat.h>
#include <unistd.h>

constexpr size_t PAGINA = 4096;
constexpr size_t MIDE = 256;

static int fichero;

static long en_memoria(void) {
    struct stat datos;
    fstat(fichero, &datos);
    return datos.st_blocks * 512 / 1024;
}

int main(void) {
    // region: dos-paginas
    fichero = memfd_create("monton", 0);
    if (ftruncate(fichero, 2 * PAGINA) != 0) return 1;
    char *una = mmap(nullptr, 2 * PAGINA, PROT_READ | PROT_WRITE, MAP_SHARED, fichero, 0);
    char *otra = una + PAGINA;

    char *ana = strcpy(una + 1 * MIDE, "Ana");
    char *eva = strcpy(una + 9 * MIDE, "Eva");
    char *leo = strcpy(otra + 4 * MIDE, "Leo");
    char *sol = strcpy(otra + 14 * MIDE, "Sol");
    // endregion
    printf("antes:   %s %s %s %s   %ld KiB\n", ana, eva, leo, sol, en_memoria());
    char *leo_antes = leo;

    // region: juntar
    // Los objetos de la segunda página caen en huecos de la primera.
    memcpy(una + 4 * MIDE, leo, MIDE);
    memcpy(una + 14 * MIDE, sol, MIDE);
    // La segunda página virtual pasa a mirar al mismo trozo del fichero que la primera.
    if (mmap(otra, PAGINA, PROT_READ | PROT_WRITE, MAP_SHARED | MAP_FIXED, fichero, 0) == MAP_FAILED) return 1;
    // El trozo que ya no mira nadie se devuelve.
    if (fallocate(fichero, FALLOC_FL_PUNCH_HOLE | FALLOC_FL_KEEP_SIZE, PAGINA, PAGINA) != 0) return 1;
    // endregion

    printf("después: %s %s %s %s   %ld KiB\n", ana, eva, leo, sol, en_memoria());
    printf("leo sigue en la misma dirección: %s\n", leo == leo_antes ? "sí" : "no");
    strcpy(leo, "Lea");
    printf("escribo «Lea» con el puntero de siempre, y en la otra página se lee «%s»\n", una + 4 * MIDE);
}
