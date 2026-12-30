// Lleva fisica.o a la memoria, rellena sus huecos y llama a avanza.
#include <elf.h>
#include <math.h>
#include <stdint.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <sys/mman.h>
#include "particulas.h"

static char *objeto;  // el archivo, tal como está en el disco
static Elf64_Shdr *seccion;
static Elf64_Sym *simbolo;
static size_t simbolos;
static char *nombres;
static char *sitio[16];  // dónde hemos puesto cada sección

// region: coloca
static void coloca(int i, char **libre) {
    Elf64_Shdr s = seccion[i];
    while ((uintptr_t)*libre % s.sh_addralign != 0) ++*libre;
    sitio[i] = *libre;
    if (s.sh_type != SHT_NOBITS)
        memcpy(sitio[i], objeto + s.sh_offset, s.sh_size);
    *libre += s.sh_size;
}
// endregion

// region: direccion
static char *direccion(const Elf64_Sym *s) {
    if (s->st_shndx != SHN_UNDEF)
        return sitio[s->st_shndx] + s->st_value;
    if (strcmp(nombres + s->st_name, "hypotf") == 0)
        return (char *)hypotf;
    fprintf(stderr, "falta %s\n", nombres + s->st_name);
    exit(1);
}
// endregion

// region: rellena
static void rellena(char *codigo, const Elf64_Rela *nota) {
    unsigned clase = ELF64_R_TYPE(nota->r_info);
    if (clase != R_X86_64_PC32 && clase != R_X86_64_PLT32) exit(3);
    char *P = codigo + nota->r_offset;
    char *S = direccion(&simbolo[ELF64_R_SYM(nota->r_info)]);
    int64_t distancia = S + nota->r_addend - P;
    if (distancia != (int32_t)distancia) exit(2);  // no cabe
    memcpy(P, &(int32_t){distancia}, 4);
}
// endregion

static void *busca(const char *nombre) {
    for (size_t i = 1; i < simbolos; i++)
        if (strcmp(nombres + simbolo[i].st_name, nombre) == 0)
            return direccion(&simbolo[i]);
    return nullptr;
}

int main() {
    objeto = malloc(1 << 16);
    fread(objeto, 1, 1 << 16, fopen("fisica.o", "rb"));
    Elf64_Ehdr *cabecera = (Elf64_Ehdr *)objeto;
    seccion = (Elf64_Shdr *)(objeto + cabecera->e_shoff);

    // region: junta
    char *codigo = mmap(nullptr, 8192, PROT_READ | PROT_WRITE,
                        MAP_PRIVATE | MAP_ANONYMOUS, -1, 0);
    char *libre = codigo, *datos = codigo + 4096;
    for (int i = 1; i < cabecera->e_shnum; i++)
        if (seccion[i].sh_flags & SHF_EXECINSTR) coloca(i, &libre);
        else if (seccion[i].sh_flags & SHF_ALLOC) coloca(i, &datos);
    // endregion

    for (int i = 1; i < cabecera->e_shnum; i++)
        if (seccion[i].sh_type == SHT_SYMTAB) {
            simbolo = (Elf64_Sym *)(objeto + seccion[i].sh_offset);
            simbolos = seccion[i].sh_size / sizeof *simbolo;
            nombres = objeto + seccion[seccion[i].sh_link].sh_offset;
        }

    // region: notas
    for (int i = 1; i < cabecera->e_shnum; i++) {
        if (seccion[i].sh_type != SHT_RELA) continue;
        Elf64_Rela *nota = (Elf64_Rela *)(objeto + seccion[i].sh_offset);
        for (size_t n = 0; n < seccion[i].sh_size / sizeof *nota; n++)
            rellena(sitio[seccion[i].sh_info], &nota[n]);
    }
    mprotect(codigo, 4096, PROT_READ | PROT_EXEC);
    // endregion

    // region: llama
    void (*avanza)(struct particula *, float) = busca("avanza");
    float (*rapidez)(const struct particula *) = busca("rapidez");
    int *pasos = busca("pasos_dados");
    struct particula p = {.id = 7, .y = 1, .vx = 1, .viva = true};
    for (int i = 1; i <= 3; i++) {
        avanza(&p, 0.25f);
        printf("paso %d: x=%.4f y=%.4f rapidez=%.4f\n",
               i, p.x, p.y, rapidez(&p));
    }
    printf("pasos dados: %d\n", *pasos);
    // endregion
}
