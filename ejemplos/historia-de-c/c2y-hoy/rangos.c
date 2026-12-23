#include <stdio.h>

int main(void) {
    switch ('g') {
    case 'a' ... 'm': puts("primera mitad"); break;
    case 'n' ... 'z': puts("segunda mitad"); break;
    }
}
