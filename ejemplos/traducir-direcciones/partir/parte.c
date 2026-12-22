#include <inttypes.h>
#include <stdio.h>
#include <stdlib.h>

// #region partir
int main(int argc, char **argv) {
    uint64_t va = strtoull(argv[argc - 1], NULL, 16);
    uint64_t resto = va, trozo[5];
    trozo[0] = resto % 4096;
    resto = resto / 4096;
    for (int i = 1; i <= 4; i++) {
        trozo[i] = resto % 512;
        resto = resto / 512;
    }
    const char *nombre[] = {"byte", "PT", "PD", "PDPT", "PML4"};
    for (int i = 4; i >= 0; i--)
        printf("%-5s%4" PRIu64 "\n", nombre[i], trozo[i]);

    uint64_t vuelta = 0;
    for (int i = 4; i >= 1; i--)
        vuelta = vuelta * 512 + trozo[i];
    vuelta = vuelta * 4096 + trozo[0];
    printf("de vuelta: %" PRIx64 "\n", vuelta);
    return 0;
}
// #endregion partir
