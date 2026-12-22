#include <inttypes.h>
#include <stdio.h>

// #region canonica
static int canonica(uint64_t va, int bits) {
    uint64_t altos = va >> (bits - 1);
    return altos == 0 || altos == UINT64_MAX >> (bits - 1);
}
// #endregion canonica

int main(void) {
    uint64_t prueba[] = {0x00007fffffffffff, 0x0000800000000000, 0xffff7fffffffffff,
                         0xffff800000000000, 0x00ffffffffffffff, 0x0100000000000000};
    for (int i = 0; i < 6; i++)
        printf("%016" PRIx64 "  con 48: %s  con 57: %s\n", prueba[i],
               canonica(prueba[i], 48) ? "sí" : "no", canonica(prueba[i], 57) ? "sí" : "no");
    return 0;
}
