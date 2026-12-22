#include <stdio.h>
#include <unistd.h>

int main(void) {
    printf("soy el proceso %d, hijo del %d\n", getpid(), getppid());
    fflush(stdout);
    sleep(1);
    return 0;
}
