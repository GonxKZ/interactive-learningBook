#include <stdlib.h>
#include <string.h>

void *pedir_del_pool(void);
void liberar_al_pool(void *p);

void con_malloc(void) {
    char *p = malloc(64);
    if (p == nullptr) return;
    memset(p, 1, 64);
    free(p);
}

void con_pool(void) {
    char *p = pedir_del_pool();
    if (p == nullptr) return;
    memset(p, 1, 64);
    liberar_al_pool(p);
}
