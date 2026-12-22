#include <limits.h>
#include <stdint.h>
#include <stdio.h>

int main(void) {
    printf("un byte tiene %d bits\n", CHAR_BIT);
    printf("short %zu, int %zu, long %zu, long long %zu\n",
           sizeof(short), sizeof(int), sizeof(long), sizeof(long long));
    printf("int32_t %zu, int_least32_t %zu, int_fast32_t %zu\n",
           sizeof(int32_t), sizeof(int_least32_t), sizeof(int_fast32_t));
}
