#include <linux/seccomp.h>
#include <sys/prctl.h>
#include <unistd.h>

int main(void) {
    prctl(PR_SET_SECCOMP, SECCOMP_MODE_STRICT);
    write(1, "todavía escribo\n", 17);
    getppid(); // ¿quién es mi padre?
    write(1, "y ahora también\n", 17);
}
