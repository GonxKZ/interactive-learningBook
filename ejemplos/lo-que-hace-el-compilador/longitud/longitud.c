#include <stdio.h>
#include <stdlib.h>
#include <string.h>

// region: cuenta
int cuenta_aes(const char* s) {
    int aes = 0;
    for (size_t i = 0; i < strlen(s); ++i) aes += s[i] == 'a';
    return aes;
}
// endregion

// region: cambia
// En ASCII, la `a` y la `A` se distinguen en un bit, que es el del espacio.
void cambia(char* s) {
    for (size_t i = 0; i < strlen(s); ++i) s[i] ^= ' ';
}
// endregion

// region: una-vez
void cambia_midiendo_una_vez(char* s) {
    size_t n = strlen(s);
    for (size_t i = 0; i < n; ++i) s[i] ^= ' ';
}
// endregion

static void enseña(const char* s, size_t n) {
    for (size_t i = 0; i < n; ++i) putchar(s[i] == '\0' ? '0' : s[i]);
    putchar('\n');
}

int main(int cuantos, char** argumentos) {
    if (cuantos == 2) {
        size_t n = strlen(argumentos[1]);
        char* otra = strdup(argumentos[1]);
        cambia(argumentos[1]);
        cambia_midiendo_una_vez(otra);
        enseña(argumentos[1], n);
        enseña(otra, n);
        free(otra);
        return 0;
    }
    size_t n = strtoull(argumentos[2], nullptr, 10);
    char* s = malloc(n + 1);
    memset(s, 'a', n);
    s[n] = '\0';
    if (strcmp(argumentos[1], "cuenta_aes") == 0) printf("%d\n", cuenta_aes(s));
    if (strcmp(argumentos[1], "cambia") == 0) cambia(s);
    if (strcmp(argumentos[1], "cambia_midiendo_una_vez") == 0) cambia_midiendo_una_vez(s);
    free(s);
}
