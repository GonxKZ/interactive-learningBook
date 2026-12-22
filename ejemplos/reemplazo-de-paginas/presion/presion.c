#include <stdio.h>
#include <unistd.h>

// region: leer
// Microsegundos que lleva parado algún proceso, y los que llevan parados todos.
static void leer(long *alguno, long *todos) {
    FILE *f = fopen("/proc/pressure/memory", "r");
    if (fscanf(f, "some avg10=%*f avg60=%*f avg300=%*f total=%ld ", alguno) != 1 ||
        fscanf(f, "full avg10=%*f avg60=%*f avg300=%*f total=%ld", todos) != 1) {
        *alguno = *todos = 0;
    }
    fclose(f);
}
// endregion

int main(void) {
    enum { SEGUNDOS = 6 };
    long a1, t1, a2, t2;
    leer(&a1, &t1);
    sleep(SEGUNDOS);
    leer(&a2, &t2);
    printf("en %d segundos, alguno parado %ld ms y todos parados %ld ms\n",
           SEGUNDOS, (a2 - a1) / 1000, (t2 - t1) / 1000);
}
