#include <stdio.h>
#include <sys/wait.h>
#include <unistd.h>

// El canario de este hilo está 40 bytes detrás de donde apunta fs.
static unsigned long canario(void) {
    unsigned long valor;
    __asm__("mov %%fs:40, %0" : "=r"(valor));
    return valor;
}

int main(void) {
    for (int i = 1; i <= 3; i += 1) {
        if (fork() == 0) {
            printf("hijo %d  canario %016lx  main en %p\n", i,
                   canario(), (void *)main);
            return 0;
        }
        wait(nullptr);
    }
}
