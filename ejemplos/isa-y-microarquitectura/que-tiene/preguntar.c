#include <stdio.h>

int main(void) {
    printf("sse2      %s\n", __builtin_cpu_supports("sse2") ? "sí" : "no");
    printf("avx2      %s\n", __builtin_cpu_supports("avx2") ? "sí" : "no");
    printf("avx512f   %s\n", __builtin_cpu_supports("avx512f") ? "sí" : "no");
    printf("amx-tile  %s\n", __builtin_cpu_supports("amx-tile") ? "sí" : "no");
}
