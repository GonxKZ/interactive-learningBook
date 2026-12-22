#include <stdio.h>
#include <time.h>
#include <unistd.h>

int main(int, char *argv[]) {
    time_t fin = time(nullptr) + 4;
    while (time(nullptr) < fin) ;
    printf("%s: %.2f s de procesador\n", argv[1], clock() / (double)CLOCKS_PER_SEC);
    return 0;
}
