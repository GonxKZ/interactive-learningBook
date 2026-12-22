#include <signal.h>
#include <string.h>
#include <sys/mman.h>
#include <sys/wait.h>
#include <unistd.h>

enum { MIB = 1024 * 1024 };

int main() {
    char *tabla = mmap(nullptr, 100 * MIB, PROT_READ | PROT_WRITE, MAP_PRIVATE | MAP_ANONYMOUS, -1, 0);
    if (tabla == MAP_FAILED) return 1;
    memset(tabla, 7, 100 * MIB);

    pid_t hijos[3];
    for (int i = 0; i < 3; i++) {
        hijos[i] = fork();
        if (hijos[i] == 0) return pause();
    }
    for (int i = 0; i < 3; i++) {
        kill(hijos[i], SIGTERM);
        waitpid(hijos[i], nullptr, 0);
    }
}
