#include <stdatomic.h>
#include <stdbool.h>

bool cambia_si(atomic_int *donde, int esperado, int nuevo) {
    return atomic_compare_exchange_strong(donde, &esperado, nuevo);
}
