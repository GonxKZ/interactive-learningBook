#include <fcntl.h>
#include <stdio.h>
#include <sys/resource.h>

int main(void) {
    struct rlimit tope = {.rlim_cur = 6, .rlim_max = 6};
    setrlimit(RLIMIT_NOFILE, &tope);

    int fd;
    while ((fd = open("/dev/null", O_RDONLY)) != -1) printf("descriptor %d\n", fd);
    fflush(stdout);
    perror("open");
    return 0;
}
