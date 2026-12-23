#include <inttypes.h>
#include <stdint.h>
#include <stdio.h>

typedef uint64_t uint64;

/* De kernel/riscv.h, en xv6. */
#define PGSHIFT 12
#define PXMASK 0x1FF
#define PXSHIFT(level) (PGSHIFT + (9 * (level)))
#define PX(level, va) ((((uint64)(va)) >> PXSHIFT(level)) & PXMASK)
#define PTE2PA(pte) (((pte) >> 10) << 12)

static void parte(uint64 va) {
    printf("va %010" PRIx64 ": líneas %3" PRIu64 ", %3" PRIu64 ", %3" PRIu64 "\n",
           va, PX(2, va), PX(1, va), PX(0, va));
}

int main(void) {
    parte(0);
    parte(0x3ffffff000);
    uint64 pte = 0x21FCF45B;
    printf("pte %" PRIx64 ": marco %" PRIx64 ", pa %" PRIx64 ", permisos ", pte, pte >> 10, PTE2PA(pte));
    for (int i = 7; i >= 0; i--)
        putchar(pte >> i & 1 ? "VRWXUGAD"[i] : '-');
    putchar('\n');
    return 0;
}
