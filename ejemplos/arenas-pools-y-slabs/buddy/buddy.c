#include <stdio.h>

// region: buddy
constexpr int UNIDADES = 16;
constexpr int ORDENES = 5;

static bool libre[ORDENES][UNIDADES];

static int primer_hueco(int orden) {
    for (int b = 0; b < UNIDADES; b++) if (libre[orden][b]) return b;
    return -1;
}

static int pedir(int orden) {
    int o = orden;
    while (o < ORDENES && primer_hueco(o) < 0) o++;
    if (o == ORDENES) return -1;
    int b = primer_hueco(o);
    libre[o][b] = false;
    while (o > orden) {
        o--;
        libre[o][b + (1 << o)] = true;
    }
    return b;
}

static void liberar(int b, int orden) {
    while (orden < ORDENES - 1) {
        int pareja = b ^ (1 << orden);
        if (!libre[orden][pareja]) break;
        libre[orden][pareja] = false;
        b &= ~(1 << orden);
        orden++;
    }
    libre[orden][b] = true;
}
// endregion

static void ver(const char *que) {
    printf("%-22s", que);
    for (int o = 0; o < ORDENES; o++) {
        for (int b = 0; b < UNIDADES; b++) {
            if (libre[o][b]) printf(" [%d KiB en %d]", 4 << o, b * 4);
        }
    }
    printf("\n");
}

// region: uso
int main(void) {
    libre[4][0] = true;
    ver("al empezar");
    int a = pedir(1);
    ver("un bloque de 8 KiB");
    liberar(a, 1);
    ver("liberado");

    int b[4];
    for (int i = 0; i < 4; i++) b[i] = pedir(2);
    ver("cuatro de 16 KiB");
    liberar(b[1], 2);
    liberar(b[2], 2);
    ver("libres los del medio");
    int grande = pedir(3);
    printf("%s\n", grande < 0 ? "pedir 32 KiB: no hay" : "pedir 32 KiB: servido");
    liberar(b[3], 2);
    ver("libre también el último");
}
// endregion
