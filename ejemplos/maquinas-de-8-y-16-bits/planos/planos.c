#include <stdio.h>

enum { POR_LINEA = 80, LADO = 64 };  // 80 direcciones: 320 píxeles
static unsigned char plano[4][65536];
static unsigned mascara = 15;
static long escrituras, outs;

// region: tarjeta
static void elegir_planos(unsigned m) { mascara = m; outs++; }

static void escribir(unsigned direccion, unsigned char color) {
    escrituras++;
    for (int p = 0; p < 4; p++)
        if ((mascara >> p) & 1) plano[p][direccion] = color;
}
// endregion

static void contar(const char *como) {
    long pintados = 0;
    for (int p = 0; p < 4; p++)
        for (int d = 0; d < 65536; d++) pintados += plano[p][d] != 0;
    printf("%s %4ld píxeles, %4ld OUT, %4ld escrituras\n", como,
           pintados, outs, escrituras);
    for (int p = 0; p < 4; p++)
        for (int d = 0; d < 65536; d++) plano[p][d] = 0;
    outs = escrituras = 0;
}

int main(void) {
    // region: maneras
    for (unsigned y = 0; y < LADO; y++)
        for (unsigned x = 0; x < LADO; x++) {
            elegir_planos(1u << (x % 4));
            escribir(y * POR_LINEA + x / 4, 7);
        }
    contar("píxel a píxel      ");

    for (unsigned p = 0; p < 4; p++) {
        elegir_planos(1u << p);
        for (unsigned y = 0; y < LADO; y++)
            for (unsigned x = p; x < LADO; x += 4)
                escribir(y * POR_LINEA + x / 4, 7);
    }
    contar("plano a plano      ");

    elegir_planos(15);
    for (unsigned y = 0; y < LADO; y++)
        for (unsigned x = 0; x < LADO; x += 4)
            escribir(y * POR_LINEA + x / 4, 7);
    contar("los cuatro a la vez");
    // endregion
}
