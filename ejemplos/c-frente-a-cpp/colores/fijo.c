#include <stdio.h>

enum suelto { a };
enum fijo : unsigned char { b };

int main(void) {
    printf("%zu %zu\n", sizeof(a), sizeof(b));
}
