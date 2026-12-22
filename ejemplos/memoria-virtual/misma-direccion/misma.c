#include <stdio.h>
#include <sys/wait.h>
#include <unistd.h>

int x = 1;

int main(void) {
    if (fork() == 0) {
        x = 2;
        printf("hijo:  &x = %p, x = %d\n", (void *)&x, x);
        return 0;
    }
    wait(NULL);
    printf("padre: &x = %p, x = %d\n", (void *)&x, x);
    return 0;
}
