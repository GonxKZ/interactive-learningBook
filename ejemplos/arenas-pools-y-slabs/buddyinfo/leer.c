#include <stdio.h>

int main(int cuantos, char **argumentos) {
    if (cuantos != 2) return 1;
    FILE *f = fopen(argumentos[1], "r");
    if (f == nullptr) return 1;
    int nodo;
    char zona[16];
    while (fscanf(f, "Node %d, zone %15s", &nodo, zona) == 2) {
        long bloques, paginas = 0, en_grandes = 0;
        for (int orden = 0; fscanf(f, "%ld", &bloques) == 1; orden++) {
            paginas += bloques << orden;
            if (orden >= 9) en_grandes += bloques << orden;
        }
        printf("%-7s %5ld MiB libres, %4ld MiB en bloques de 2 MiB o más\n", zona, paginas * 4 / 1024,
               en_grandes * 4 / 1024);
    }
    fclose(f);
}
