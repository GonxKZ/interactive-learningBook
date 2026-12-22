#include <signal.h>
#include <stdio.h>
#include <string.h>
#include <sys/wait.h>
#include <unistd.h>

static void mira(const char *quien, pid_t pid) {
    char ruta[32], linea[128];
    snprintf(ruta, sizeof ruta, "/proc/%d/status", pid);
    FILE *f = fopen(ruta, "r");
    if (f == nullptr) return;
    while (fgets(linea, sizeof linea, f) != nullptr)
        if (strncmp(linea, "State:", 6) == 0) printf("%-18s %s", quien, linea);
    fclose(f);
}

// region: main
int main(void) {
    pid_t gira1 = fork();
    if (gira1 == 0) for (;;) ;
    pid_t gira2 = fork();
    if (gira2 == 0) for (;;) ;
    pid_t duerme = fork();
    if (duerme == 0) return (int)sleep(60);
    pid_t acaba = fork();
    if (acaba == 0) return 0;

    usleep(200000);
    mira("gira", gira1);
    mira("gira también", gira2);
    mira("duerme", duerme);
    mira("ha acabado", acaba);

    kill(gira1, SIGKILL);
    kill(gira2, SIGKILL);
    kill(duerme, SIGKILL);
    return 0;
}
// endregion
