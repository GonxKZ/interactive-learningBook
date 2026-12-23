#include <stdio.h>

[[gnu::weak]] const char *nombre(void) {
    return "motor de serie";
}

[[gnu::weak]] void graba(int paso);

int main(void) {
    puts(nombre());
    if (graba)
        graba(1);
    else
        puts("nadie graba");
}
