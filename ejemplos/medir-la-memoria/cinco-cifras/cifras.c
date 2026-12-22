#include <fcntl.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <sys/mman.h>
#include <unistd.h>

enum { MIB = 1024 * 1024 };

// region: gastar
int main() {
    char *hoja = mmap(nullptr, 1024L * MIB, PROT_READ | PROT_WRITE, MAP_PRIVATE | MAP_ANONYMOUS, -1, 0);
    if (hoja == MAP_FAILED) return 1;
    memset(hoja, 1, 50 * MIB);

    static char trozo[MIB];
    int datos = open("datos", O_RDONLY);
    while (read(datos, trozo, sizeof trozo) > 0);
    close(datos);

    return system("ps -C cifras -o vsz,rss,pss,uss,comm; echo grupo: $(numfmt --to-unit=1024 < $CUENTA)");
}
// endregion: gastar
