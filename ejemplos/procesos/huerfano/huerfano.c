#include <stdio.h>
#include <unistd.h>

int main(void) {
    if (fork() == 0) {
        pid_t antes = getppid();
        while (getppid() == antes) usleep(1000);
        printf("mi padre era el %d y ahora es el %d\n", antes, getppid());
        return 0;
    }
    usleep(100000);
    return 0;
}
