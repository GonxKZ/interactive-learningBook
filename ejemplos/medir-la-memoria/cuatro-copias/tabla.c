#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <sys/mman.h>
#include <sys/wait.h>
#include <unistd.h>

// #region gastado
static long gastado() {
    long bytes = 0;
    FILE *cuenta = fopen(getenv("CUENTA"), "r");
    if (cuenta == nullptr || fscanf(cuenta, "%ld", &bytes) != 1) exit(1);
    fclose(cuenta);
    return bytes;
}
// #endregion gastado

// #region copias
enum { MIB = 1024 * 1024 };

int main() {
    if (getenv("CUENTA") == nullptr) return 1;
    long antes = gastado();
    char *tabla = mmap(nullptr, 100 * MIB, PROT_READ | PROT_WRITE, MAP_PRIVATE | MAP_ANONYMOUS, -1, 0);
    if (tabla == MAP_FAILED) return 1;
    memset(tabla, 7, 100 * MIB);

    for (int i = 0; i < 3; i++)
        if (fork() == 0) {
            sleep(1);
            return 0;
        }
    long entre_todos = gastado() - antes;

    if (system("ps -C tabla -o pid,rss,comm") != 0) return 1;
    printf("Entre los cuatro gastan %ld MiB más que al empezar\n", entre_todos / MIB);
    while (wait(nullptr) > 0);
}
// #endregion copias
