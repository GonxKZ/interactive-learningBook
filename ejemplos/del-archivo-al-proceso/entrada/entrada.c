#include <elf.h>
#include <stdio.h>
#include <sys/auxv.h>

int main(void) {
    unsigned long tabla = getauxval(AT_PHDR);
    unsigned long entrada = getauxval(AT_ENTRY);
    printf("AT_PHDR  %lx\nAT_ENTRY %lx\n", tabla, entrada);
    printf("base     %lx\n", tabla - 0x40);
    printf("AT_BASE  %lx\n", getauxval(AT_BASE));
}
