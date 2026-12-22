#include <stdio.h>
#include <unistd.h>

int main(void) {
    if (fork() == 0) {
        int *nada = nullptr;
        *nada = 1;
        return 0;
    }
    sleep(1);
    puts("main sigue vivo");
    return 0;
}
