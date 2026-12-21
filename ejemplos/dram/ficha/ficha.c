#include <stdio.h>

int main(int cuantos, char **rutas) {
    if (cuantos < 2) return 1;
    unsigned char f[1024];
    FILE *archivo = fopen(rutas[1], "rb");
    if (archivo == NULL || fread(f, 1, sizeof f, archivo) != sizeof f) return 1;
    fclose(archivo);

    // region: campos
    int reloj = f[20] | f[21] << 8;  // en billonésimas de segundo
    int cl = f[30] | f[31] << 8;
    int trcd = f[32] | f[33] << 8;
    int trp = f[34] | f[35] << 8;
    int tras = f[36] | f[37] << 8;
    // endregion
    printf("clase de memoria: %s\n", f[2] == 0x12 ? "DDR5" : "otra");
    printf("subcanales: %d, de %d bits\n", 1 << (f[235] >> 5 & 3), 8 << (f[235] & 7));
    printf("rangos: %d\n", (f[234] >> 3 & 7) + 1);
    printf("bancos por chip: %d\n", (1 << (f[7] >> 5)) * (1 << (f[7] & 7)));
    printf("filas por banco: %d\n", 1 << (16 + (f[5] & 31)));
    printf("reloj: %d ps, %.0f millones de viajes por segundo\n", reloj, 2e6 / reloj);
    printf("CL %d ns, tRCD %d ns, tRP %d ns, tRAS %d ns\n", cl / 1000, trcd / 1000, trp / 1000,
           tras / 1000);
}
