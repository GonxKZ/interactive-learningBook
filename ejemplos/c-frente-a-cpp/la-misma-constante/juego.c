#include "limite.h"
#include <stdio.h>

int libres(int ocupados);

int main(void) {
    printf("%d de %d\n", libres(3), LIMITE);
}
