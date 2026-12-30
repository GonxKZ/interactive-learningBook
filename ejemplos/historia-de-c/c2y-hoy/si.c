#include <stdio.h>
#include <string.h>

int main(void) {
    if (const char *igual = strchr("color=rojo", '='))
        printf("%s\n", igual + 1);
}
