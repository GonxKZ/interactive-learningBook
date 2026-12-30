#include <stdio.h>

void ver(const char *que, const void *donde, size_t cuantos) {
    printf("%s da %zu, con", que, cuantos);
    for (size_t i = 0; i < cuantos; i++)
        printf(" %d", ((const unsigned char *)donde)[i]);
    puts("");
}

int main(void) {
    auto letra = 'a';
    auto igual = 1 == 1;
    char c = 'a';
    ver("sizeof('a')", &letra, sizeof('a'));
    ver("sizeof(1 == 1)", &igual, sizeof(1 == 1));
    ver("sizeof(\"a\")", "a", sizeof("a"));
    ver("sizeof(c)", &c, sizeof(c));
}
