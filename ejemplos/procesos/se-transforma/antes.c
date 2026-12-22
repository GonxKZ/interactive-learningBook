#include <stdio.h>
#include <unistd.h>

int main(void) {
    char mio[16];
    snprintf(mio, sizeof mio, "%d", getpid());

    char *args[] = {"./despues", mio, nullptr};
    execvp(args[0], args);

    printf("esta línea no llega a ejecutarse\n");
    return 1;
}
