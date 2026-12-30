#include <signal.h>
#include <stdio.h>

void avisar(int numero) {
    (void)numero;
}

int main(void) {
    void (*antes)(int) = signal(SIGUSR1, avisar);
    printf("%s\n", antes == SIG_DFL ? "no había nadie" : "había alguien");
    antes = signal(SIGUSR1, SIG_IGN);
    printf("%s\n", antes == avisar ? "estaba avisar" : "estaba otra");
}
