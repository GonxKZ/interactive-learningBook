#include <stdio.h>
#include <string.h>

void en_un_array(const char *nombre, size_t cuantos) {
    char hueco[16];
    memcpy(hueco, nombre, cuantos);
    puts(hueco);
}

void donde_me_digan(char *hueco, const char *nombre, size_t cuantos) {
    memcpy(hueco, nombre, cuantos);
    puts(hueco);
}
