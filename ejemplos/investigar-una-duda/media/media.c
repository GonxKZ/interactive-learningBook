#include <stdint.h>
#include <stdio.h>

// region: media
uint8_t media(uint8_t a, uint8_t b) {
    return (a + b) / 2;
}
// endregion

// region: suma
uint8_t suma(uint8_t a, uint8_t b) {
    return a + b;
}
// endregion

int main(void) {
    printf("media: %d\n", media(200, 100));
    printf("suma: %d\n", suma(200, 100));
}
