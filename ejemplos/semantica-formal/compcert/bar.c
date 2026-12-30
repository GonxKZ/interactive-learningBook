#include <stdio.h>

int bar(unsigned x) { return -1 <= (1 && x); }

int main(void) { printf("%d\n", bar(5)); }
