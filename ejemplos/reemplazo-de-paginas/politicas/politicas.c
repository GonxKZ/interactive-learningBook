#include <stdio.h>
#include <stdlib.h>
#include <string.h>

enum { MAXIMO = 128, NADIE = -1 };

typedef struct {
    int pagina;   // NADIE si el marco está vacío
    int entrada;  // en qué petición entró
    int ultima;   // en qué petición se usó por última vez
} Marco;

typedef enum { OPTIMA, FIFO, LRU, AZAR } Politica;

// Dentro de cuántas peticiones se vuelve a pedir; n si no se pide más.
static int proximo(const int t[], int n, int desde, int pagina) {
    for (int i = desde; i < n; i++) {
        if (t[i] == pagina) return i;
    }
    return n;
}

static int fallos_con(Politica cual, int marcos, const int t[], int n) {
    Marco m[MAXIMO];
    int fallos = 0;
    for (int k = 0; k < marcos; k++) m[k] = (Marco){NADIE, 0, 0};
    for (int i = 0; i < n; i++) {
        int esta = NADIE, sale = 0;
        for (int k = 0; k < marcos; k++) {
            if (m[k].pagina == t[i]) esta = k;
        }
        if (esta != NADIE) {
            m[esta].ultima = i;
            continue;
        }
        fallos++;
        for (int k = 0; k < marcos; k++) {
            if (m[k].pagina == NADIE) {
                sale = k;
                break;
            }
            if (cual == FIFO && m[k].entrada < m[sale].entrada) sale = k;
            if (cual == LRU && m[k].ultima < m[sale].ultima) sale = k;
            if (cual == OPTIMA && proximo(t, n, i, m[k].pagina) >
                                      proximo(t, n, i, m[sale].pagina)) {
                sale = k;
            }
            if (cual == AZAR && k == marcos - 1) sale = rand() % marcos;
        }
        m[sale] = (Marco){t[i], i, i};
    }
    return fallos;
}

static void tabla(const char *nombre, const int t[], int n, const int marcos[],
                  int casos) {
    const char *politica[] = {"óptima", "FIFO", "LRU", "azar"};
    printf("%s, %d peticiones\n", nombre, n);
    for (int cual = OPTIMA; cual <= AZAR; cual++) {
        // «óptima» ocupa un byte más que letras tiene
        printf("  %-*s", cual == OPTIMA ? 8 : 7, politica[cual]);
        for (int c = 0; c < casos; c++) {
            srand(1);
            printf(" %5d", fallos_con(cual, marcos[c], t, n));
        }
        putchar('\n');
    }
}

int main(int argc, char *argv[]) {
    enum { MUCHAS = 10000 };
    static int t[MUCHAS];

    int ostep[] = {0, 1, 2, 0, 1, 3, 0, 3, 1, 2, 1};
    int ejercicio[] = {7, 0, 1, 2, 0, 3, 0, 4, 2, 3};
    int tres[] = {3};
    if (argc > 1 && strcmp(argv[1], "ejercicio") == 0) {
        tabla("7 0 1 2 0 3 0 4 2 3, con 3 marcos", ejercicio, 10, tres, 1);
        return 0;
    }
    tabla("0 1 2 0 1 3 0 3 1 2 1, con 3 marcos", ostep, 11, tres, 1);

    int marcos[] = {10, 20, 30, 40, 49, 50};
    for (int i = 0; i < MUCHAS; i++) t[i] = i % 50;
    tabla("Un bucle de 50 páginas, con 10, 20, 30, 40, 49 y 50 marcos", t,
          MUCHAS, marcos, 6);

    int ochenta[] = {10, 20, 40, 60, 80, 100};
    srand(2);
    for (int i = 0; i < MUCHAS; i++) {
        t[i] = rand() % 10 < 8 ? rand() % 20 : 20 + rand() % 80;
    }
    tabla("Ocho de cada diez a 20 páginas de 100, con 10, 20, 40, 60, 80 y 100 marcos",
          t, MUCHAS, ochenta, 6);
}
