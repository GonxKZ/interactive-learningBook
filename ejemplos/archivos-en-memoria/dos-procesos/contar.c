#include <stdio.h>
#include <sys/mman.h>
#include <sys/wait.h>
#include <unistd.h>

int main(void) {
    int suya = 1;
    int *comun = mmap(NULL, sizeof *comun, PROT_READ | PROT_WRITE,
                      MAP_SHARED | MAP_ANONYMOUS, -1, 0);
    *comun = 1;

    // region: hijo
    if (fork() == 0) {
        suya = 2;
        *comun = 2;
        return 0;
    }
    wait(NULL);
    printf("suya = %d, *comun = %d\n", suya, *comun);
    // endregion
}
