#include <fcntl.h>
#include <stdio.h>

int main(void) {
    int archivo = open("/etc/shadow", O_RDONLY);
    if (archivo == -1) perror("no lo abro");
}
