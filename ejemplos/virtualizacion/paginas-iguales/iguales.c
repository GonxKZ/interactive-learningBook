#define _GNU_SOURCE
#include <err.h>
#include <fcntl.h>
#include <stdint.h>
#include <stdio.h>
#include <string.h>
#include <sys/mman.h>
#include <unistd.h>

enum { PAGINA = 4096, PAGINAS = 1024, HUECOS = 4096 }; // 4 MiB cada uno

// Un invitado: el mismo programa cargado, unos datos suyos y el resto a cero.
static unsigned char *invitado(char suyo) {
    unsigned char *ram =
        mmap(nullptr, PAGINA * PAGINAS, PROT_READ | PROT_WRITE,
             MAP_PRIVATE | MAP_ANONYMOUS, -1, 0);
    memset(ram, 0, PAGINA * PAGINAS);
    int programa = open("/lib/x86_64-linux-gnu/libc.so.6", O_RDONLY);
    if (read(programa, ram, 512 * PAGINA) < 0) err(1, "leer");
    close(programa);
    for (int i = 512; i < 768; i++)
        memset(ram + i * PAGINA, suyo + i % 7, i - 256); // del invitado
    return ram;
}

// region: huella
static uint64_t huella(const unsigned char *pagina) { // FNV-1a
    uint64_t h = 0xcbf29ce484222325;
    for (int i = 0; i < PAGINA; i++) h = (h ^ pagina[i]) * 0x100000001b3;
    return h;
}
// endregion

static long proporcional(void) { // el Pss de este proceso, en KiB
    char linea[256];
    long kib = 0;
    FILE *mapa = fopen("/proc/self/smaps_rollup", "r");
    while (fgets(linea, sizeof linea, mapa))
        if (sscanf(linea, "Pss: %ld", &kib) == 1) break;
    fclose(mapa);
    return kib;
}

// region: repasar
struct apunte { uint64_t huella; int cual; }; // cual: su sitio en el estante
static struct apunte tabla[HUECOS];
static unsigned char *estante; // un marco por contenido distinto
static int archivo, distintas;

// Busca la página en el estante. Si está, el invitado pasa a usar esa, y el
// día que escriba en ella Linux le hará una copia para él solo.
static void repasar(unsigned char *pagina) {
    uint64_t h = huella(pagina);
    size_t hueco = h % HUECOS;
    while (tabla[hueco].huella != 0 && tabla[hueco].huella != h)
        hueco = (hueco + 1) % HUECOS;
    if (tabla[hueco].huella == 0) {
        tabla[hueco] = (struct apunte){h, distintas++};
        memcpy(estante + tabla[hueco].cual * PAGINA, pagina, PAGINA);
    }
    unsigned char *guardada = estante + tabla[hueco].cual * PAGINA;
    if (memcmp(guardada, pagina, PAGINA) != 0) return;
    mmap(pagina, PAGINA, PROT_READ | PROT_WRITE, MAP_PRIVATE | MAP_FIXED,
         archivo, guardada - estante);
}
// endregion

int main(void) {
    archivo = memfd_create("estante", 0); // un archivo sin disco
    if (ftruncate(archivo, 2l * PAGINAS * PAGINA) < 0) err(1, "estante");
    long vacio = proporcional();
    unsigned char *uno = invitado('a'), *otro = invitado('A');
    printf("dos invitados de 4 MiB: %ld KiB\n", proporcional() - vacio);

    estante = mmap(nullptr, 2l * PAGINAS * PAGINA, PROT_READ | PROT_WRITE,
                   MAP_SHARED, archivo, 0);
    for (int i = 0; i < PAGINAS; i++) {
        repasar(uno + i * PAGINA);
        repasar(otro + i * PAGINA);
    }
    printf("de 2048 páginas hay %d distintas: %ld KiB\n", distintas,
           proporcional() - vacio);

    uno[0] = 'x';
    printf("uno escribe y ya son %ld KiB\n", proporcional() - vacio);
    printf("en la del otro sigue %#x\n", otro[0]);
}
