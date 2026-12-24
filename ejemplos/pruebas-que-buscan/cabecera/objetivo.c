#include "cabecera.h"
#include <stdint.h>

int LLVMFuzzerTestOneInput(const uint8_t *datos, size_t largo) {
    parametros((const char *)datos, largo);
    return 0;
}
