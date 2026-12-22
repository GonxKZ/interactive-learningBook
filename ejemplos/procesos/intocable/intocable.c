#include <signal.h>
#include <stdio.h>

static void ni_caso(int) {}

int main(void) {
    if (signal(SIGTERM, ni_caso) == SIG_ERR) perror("SIGTERM");
    if (signal(SIGKILL, ni_caso) == SIG_ERR) perror("SIGKILL");
    return 0;
}
