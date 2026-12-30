#include <elf.h>
#include <stdio.h>
#include <stdlib.h>

int main(int, char **argv) {
    char *objeto = malloc(1 << 20);
    fread(objeto, 1, 1 << 20, fopen(argv[1], "rb"));

    // region: secciones
    Elf64_Ehdr *cabecera = (Elf64_Ehdr *)objeto;
    Elf64_Shdr *seccion = (Elf64_Shdr *)(objeto + cabecera->e_shoff);
    int i = 0;
    while (seccion[i].sh_type != SHT_SYMTAB) i++;
    // endregion

    // region: simbolos
    Elf64_Sym *simbolo = (Elf64_Sym *)(objeto + seccion[i].sh_offset);
    char *nombres = objeto + seccion[seccion[i].sh_link].sh_offset;
    size_t cuantos = seccion[i].sh_size / sizeof *simbolo;
    for (size_t n = 1; n < cuantos; n++)
        printf("%zu: sección %5u, desde %3zu, %2zu bytes  %s\n", n,
               simbolo[n].st_shndx, simbolo[n].st_value,
               simbolo[n].st_size, nombres + simbolo[n].st_name);
    // endregion
}
