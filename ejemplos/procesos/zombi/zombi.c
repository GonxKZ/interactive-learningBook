#include <stdio.h>
#include <string.h>
#include <sys/wait.h>
#include <unistd.h>

// region: mira
static void mira(pid_t pid) {
    char ruta[32], linea[128];
    snprintf(ruta, sizeof ruta, "/proc/%d/status", pid);
    FILE *f = fopen(ruta, "r");
    if (f == nullptr) {
        printf("%d: ya no existe\n", pid);
        return;
    }
    while (fgets(linea, sizeof linea, f) != nullptr)
        if (strncmp(linea, "State:", 6) == 0) printf("%d: %s", pid, linea);
    fclose(f);
}
// endregion

// region: main
int main(void) {
    pid_t hijo = fork();
    if (hijo == 0) return 7;

    sleep(1);
    mira(hijo);

    int estado;
    waitpid(hijo, &estado, 0);
    printf("el hijo acabó con el código %d\n", WEXITSTATUS(estado));
    mira(hijo);
    return 0;
}
// endregion
