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
    printf("%s, %d peticiones\n  marcos ", nombre, n);
    for (int c = 0; c < casos; c++) printf(" %5d", marcos[c]);
    putchar('\n');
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

// Un índice de tres niveles: la raíz, 8 páginas debajo y 64 al final.
enum { RAMAS = 8, HOJAS = 64, INDICE = 1 + RAMAS + HOJAS };
enum { BUSQUEDAS = 3000, BUCLE = 36, VUELTAS = 250 };

int main(int argc, char *argv[]) {
    if (argc > 1 && strcmp(argv[1], "ejercicio") == 0) {
        int lista[] = {1, 2, 3, 1, 4, 1, 3, 5, 3, 4};
        int tres[] = {3};
        tabla("1 2 3 1 4 1 3 5 3 4, con 3 marcos", lista, 10, tres, 1);
        return 0;
    }

    static int indice[3 * BUSQUEDAS];
    srand(2);
    for (int i = 0; i < BUSQUEDAS; i++) {
        int hoja = rand() % HOJAS;
        indice[3 * i] = 0;
        indice[3 * i + 1] = 1 + hoja / (HOJAS / RAMAS);
        indice[3 * i + 2] = 1 + RAMAS + hoja;
    }
    int del_indice[] = {4, 8, 16, 32, 64, INDICE};
    tabla("Buscar en un índice de 73 páginas", indice, 3 * BUSQUEDAS,
          del_indice, 6);

    static int bucle[BUCLE * VUELTAS];
    for (int i = 0; i < BUCLE * VUELTAS; i++) bucle[i] = i % BUCLE;
    int del_bucle[] = {8, 16, 24, 32, 35, BUCLE};
    tabla("Dar vueltas a 36 páginas", bucle, BUCLE * VUELTAS, del_bucle, 6);
}
