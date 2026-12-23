#include <stdint.h>
#include <stdio.h>
#include <string.h>

struct punto {
    char color;
    double x;
    int64_t id;
};

// region: leer
static uint64_t tomar(const unsigned char *b) {
    uint64_t n = 0;
    for (int i = 0; i < 8; i++) n |= (uint64_t)b[i] << 8 * i;
    return n;
}

static void leer(struct punto *p, const unsigned char b[static 17]) {
    uint64_t x = tomar(b + 1);
    p->color = (char)b[0];
    memcpy(&p->x, &x, sizeof p->x);
    p->id = (int64_t)tomar(b + 9);
}
// endregion

int main(void) {
    const unsigned char b[17] = {'r', 0, 0, 0, 0, 0, 0, 0xf8, 0x3f, 2, 1};
    struct punto p;
    leer(&p, b);
    printf("color %c, x %.1f, id %lld\n", p.color, p.x, (long long)p.id);
}
