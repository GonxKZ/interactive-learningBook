// La línea 5 es de include/ctype.h, de musl 1.2.5 (licencia MIT).
#include <stdio.h>

int isdigit(int);
#define isdigit(a) (0 ? isdigit(a) : ((unsigned)(a)-'0') < 10)

int main(void) {
    for (char const *p = "7 x"; *p; ++p)
        printf("%d %u %d\n", *p, (unsigned)*p - '0', isdigit(*p));
}
