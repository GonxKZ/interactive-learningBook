#include <stddef.h>
#include <stdio.h>

struct como_salio { char a; double b; char c; };
struct ordenada { double b; char a; char c; };
struct [[gnu::packed]] apretada { char a; double b; char c; };

#define MIRA(que)                                              \
    printf("%-10s  %2zu bytes, con a en %zu, b en %zu y c en %zu\n", \
           #que, sizeof(struct que), offsetof(struct que, a),  \
           offsetof(struct que, b), offsetof(struct que, c))

int main(void) {
    MIRA(como_salio);
    MIRA(ordenada);
    MIRA(apretada);
}
