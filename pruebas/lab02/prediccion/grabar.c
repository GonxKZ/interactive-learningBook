/*
 * Saca los saltos condicionales de la lista de instrucciones que escribe Lackey, una herramienta de Valgrind.
 *
 *   valgrind --tool=lackey --trace-mem=yes --log-fd=1 ./programa | ./grabar <traza> ./programa
 *
 * Lackey apunta la dirección de cada instrucción ejecutada («I  00401000,3»). Aquí se mira en el programa si
 * en esa dirección hay un salto condicional y, con la instrucción siguiente, si se ha tomado.
 *
 * Cada salto ocupa ocho bytes: la dirección de la instrucción y la del destino, con el bit 31 del destino a
 * uno si se ha tomado. Las direcciones caben porque los programas se enlazan sin PIE en 0x400000.
 */
#include <elf.h>
#include <stdint.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>

static uint8_t *codigo;
static uint64_t desde, hasta;

/* Si en `pc` hay un salto condicional, deja en `destino` adónde va y devuelve lo que ocupa. Si no, 0. */
static int condicional(uint64_t pc, uint64_t *destino) {
    if (pc < desde || pc + 6 > hasta) return 0;
    const uint8_t *b = codigo + (pc - desde);
    if ((b[0] >= 0x70 && b[0] <= 0x7f) || (b[0] >= 0xe0 && b[0] <= 0xe3)) {
        *destino = pc + 2 + (uint64_t)(int64_t)(int8_t)b[1];
        return 2;
    }
    if (b[0] == 0x0f && b[1] >= 0x80 && b[1] <= 0x8f) {
        int32_t distancia;
        memcpy(&distancia, b + 2, sizeof distancia);
        *destino = pc + 6 + (uint64_t)(int64_t)distancia;
        return 6;
    }
    return 0;
}

/* Lee el tramo ejecutable, con unos ceros detrás para poder mirar seis bytes desde el último. */
static int cargar(const char *ruta) {
    FILE *f = fopen(ruta, "rb");
    Elf64_Ehdr cabecera;
    if (!f || fread(&cabecera, sizeof cabecera, 1, f) != 1) return 0;
    for (int i = 0; i < cabecera.e_phnum; i++) {
        Elf64_Phdr s;
        fseek(f, (long)(cabecera.e_phoff + (uint64_t)i * sizeof s), SEEK_SET);
        if (fread(&s, sizeof s, 1, f) != 1) return 0;
        if (s.p_type != PT_LOAD || !(s.p_flags & PF_X)) continue;
        desde = s.p_vaddr;
        hasta = s.p_vaddr + s.p_filesz + 6;
        codigo = calloc(1, s.p_filesz + 6);
        fseek(f, (long)s.p_offset, SEEK_SET);
        return codigo && fread(codigo, 1, s.p_filesz, f) == s.p_filesz;
    }
    return 0;
}

int main(int argc, char **argv) {
    if (argc != 3 || !cargar(argv[2])) return 2;
    FILE *traza = fopen(argv[1], "wb");
    if (!traza) return 2;
    unsigned long instrucciones = 0, saltos = 0;
    uint64_t pendiente = 0, destino = 0;
    int largo = 0;
    char linea[256];
    while (fgets(linea, sizeof linea, stdin)) {
        if (linea[0] != 'I') continue;
        uint64_t pc = strtoull(linea + 1, 0, 16);
        instrucciones++;
        if (largo) {
            int tomado = pc != pendiente + (uint64_t)largo;
            if (tomado && pc != destino) return 3;
            uint32_t par[2] = {(uint32_t)pendiente, (uint32_t)destino | ((uint32_t)tomado << 31)};
            fwrite(par, sizeof par, 1, traza);
            saltos++;
        }
        largo = condicional(pc, &destino);
        pendiente = pc;
    }
    printf("%lu %lu\n", instrucciones, saltos);
    return fclose(traza) ? 5 : 0;
}
