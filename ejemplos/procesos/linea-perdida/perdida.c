#include <stdio.h>
#include <unistd.h>

int main(void) {
    printf("voy a llamar a date\n");
    char *args[] = {"date", "+esto lo dice date", nullptr};
    execvp(args[0], args);
    perror("execvp");
    return 1;
}
