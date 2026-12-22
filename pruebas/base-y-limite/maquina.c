// Un x86 de verdad haciendo las tres cuentas de `ins-base-y-limite`.
//
// Con /dev/kvm se crea una máquina virtual vacía, con 256 KiB de RAM y sin sistema operativo. Para cada
// caso se le ponen a mano los registros de segmento o las tablas de páginas, se ejecuta una sola lectura o
// escritura y se mira a qué byte físico ha ido. Si el procesador lanza una excepción, la atiende un
// trozo de código que apunta su número y se para.
//
// Lee casos por la entrada, uno por línea, y escribe un resultado por línea:
//   s <base> <límite> <tipo> <desplazamiento> <l|e>      un acceso a través de un segmento
//   p <entrada 0> … <entrada 15> <dirección> <l|e>       un acceso a través de una tabla de páginas
// El resultado es la dirección física, «nadie» si ahí no hay memoria, o «#<excepción> <código de error>».
#include <err.h>
#include <fcntl.h>
#include <linux/kvm.h>
#include <stdint.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <sys/ioctl.h>
#include <sys/mman.h>

enum { RAM = 256 << 10, ALTO = 1 << 20, TALLER = 64 << 10 };
// En el taller, a partir de 1 MiB: el código, la GDT, la IDT, las paradas, la pila y las tablas.
enum { CODIGO = 0, GDT = 0x1000, IDT = 0x2000, PARADAS = 0x3000, PILA = 0x5000, DIRECTORIO = 0x6000, TABLA = 0x7000 };

static uint8_t *ram, *taller;
static int vcpu;
static struct kvm_run *marcha;

static int pide(int fd, unsigned long orden, void *dato, const char *que) {
    int r = ioctl(fd, orden, dato);
    if (r < 0) err(1, "%s", que);
    return r;
}

static uint8_t *memoria(int vm, uint32_t ranura, uint64_t donde, size_t cuanto) {
    uint8_t *p = mmap(NULL, cuanto, PROT_READ | PROT_WRITE, MAP_SHARED | MAP_ANONYMOUS, -1, 0);
    if (p == MAP_FAILED) err(1, "mmap");
    struct kvm_userspace_memory_region region = {
        .slot = ranura, .guest_phys_addr = donde, .memory_size = cuanto, .userspace_addr = (uint64_t)p};
    pide(vm, KVM_SET_USER_MEMORY_REGION, &region, "KVM_SET_USER_MEMORY_REGION");
    return p;
}

static void prepara(void) {
    int kvm = open("/dev/kvm", O_RDWR | O_CLOEXEC);
    if (kvm < 0) err(1, "/dev/kvm");
    int vm = pide(kvm, KVM_CREATE_VM, 0, "KVM_CREATE_VM");
    ram = memoria(vm, 0, 0, RAM);
    taller = memoria(vm, 1, ALTO, TALLER);
    vcpu = pide(vm, KVM_CREATE_VCPU, 0, "KVM_CREATE_VCPU");
    marcha = mmap(NULL, pide(kvm, KVM_GET_VCPU_MMAP_SIZE, 0, "tamaño"), PROT_READ | PROT_WRITE, MAP_SHARED, vcpu, 0);

    memcpy(taller + CODIGO, "\x8a\x03\xf4", 3);        // mov al, [ebx]; hlt
    memcpy(taller + CODIGO + 16, "\x88\x03\xf4", 3);   // mov [ebx], al; hlt
    uint64_t *gdt = (uint64_t *)(taller + GDT);
    gdt[1] = 0x00cf9a000000ffff;  // código, todo el espacio
    gdt[2] = 0x00cf92000000ffff;  // datos, todo el espacio
    for (uint32_t i = 0; i < 32; i++) {
        uint32_t parada = ALTO + PARADAS + 4 * i;
        memcpy(taller + PARADAS + 4 * i, (uint8_t[]){0x6a, (uint8_t)i, 0xf4, 0x90}, 4);  // push i; hlt
        uint32_t *puerta = (uint32_t *)(taller + IDT + 8 * i);
        puerta[0] = 8u << 16 | (parada & 0xffff);
        puerta[1] = (parada & 0xffff0000) | 0x8e00;
    }
}

static struct kvm_segment segmento(uint32_t base, uint32_t limite, uint8_t tipo, uint16_t selector) {
    return (struct kvm_segment){.base = base, .limit = limite, .selector = selector, .type = tipo, .present = 1,
                                .db = 1, .s = 1, .g = limite > 0xfffff};
}

/** Deja el procesador como recién arrancado, en modo protegido, con `datos` en DS. */
static void coloca(struct kvm_segment datos, int paginado, uint32_t direccion, int escribe) {
    static struct kvm_sregs limpio;
    static int guardado;
    if (!guardado) {
        pide(vcpu, KVM_GET_SREGS, &limpio, "KVM_GET_SREGS");
        guardado = 1;
    }
    struct kvm_sregs s = limpio;
    s.cs = segmento(0, 0xffffffff, 11, 8);
    s.ss = s.es = s.fs = s.gs = segmento(0, 0xffffffff, 3, 16);
    s.ds = datos;
    s.gdt = (struct kvm_dtable){.base = ALTO + GDT, .limit = 23};
    s.idt = (struct kvm_dtable){.base = ALTO + IDT, .limit = 255};
    s.cr0 = 0x11 | (paginado ? 0x80010000 : 0);  // PE y ET; con páginas, además PG y WP
    s.cr3 = ALTO + DIRECTORIO;
    s.cr4 = s.efer = 0;
    pide(vcpu, KVM_SET_SREGS, &s, "KVM_SET_SREGS");
    struct kvm_regs r = {.rip = ALTO + CODIGO + (escribe ? 16 : 0), .rbx = direccion, .rax = 0xa5,
                         .rsp = ALTO + PILA, .rflags = 2};
    pide(vcpu, KVM_SET_REGS, &r, "KVM_SET_REGS");
}

/** Ejecuta hasta la parada. Devuelve -1 si todo ha ido bien, -2 si no había memoria, o la excepción. */
static int corre(uint32_t *error, uint8_t *leido) {
    pide(vcpu, KVM_RUN, 0, "KVM_RUN");
    if (marcha->exit_reason == KVM_EXIT_MMIO) {
        pide(vcpu, KVM_RUN, 0, "KVM_RUN");
        return -2;
    }
    if (marcha->exit_reason != KVM_EXIT_HLT) errx(1, "salida inesperada %u", marcha->exit_reason);
    struct kvm_regs r;
    pide(vcpu, KVM_GET_REGS, &r, "KVM_GET_REGS");
    *leido = (uint8_t)r.rax;
    if (r.rip < ALTO + PARADAS) return -1;
    const uint32_t *pila = (const uint32_t *)(taller + (r.rsp - ALTO));
    *error = pila[1];
    return (int)pila[0];
}

static void acceso(struct kvm_segment datos, int paginado, uint32_t direccion, int escribe) {
    uint32_t error = 0, fisica = 0;
    uint8_t leido = 0;
    int r = -1;
    if (escribe) {
        // Con la memoria a cero, el único byte distinto es el que se acaba de escribir.
        memset(ram, 0, RAM);
        coloca(datos, paginado, direccion, 1);
        r = corre(&error, &leido);
        const uint8_t *donde = memchr(ram, 0xa5, RAM);
        if (r == -1 && donde == NULL) errx(1, "la escritura se ha perdido");
        if (donde != NULL) fisica = (uint32_t)(donde - ram);
    } else {
        // Cada byte guarda un trozo de su propia dirección. Con tres lecturas sale entera.
        for (int parte = 0; parte < 3 && r == -1; parte++) {
            for (uint32_t i = 0; i < RAM; i++) ram[i] = (uint8_t)(i >> (8 * parte));
            coloca(datos, paginado, direccion, 0);
            r = corre(&error, &leido);
            fisica |= (uint32_t)leido << (8 * parte);
        }
    }
    if (r == -1) printf("%u\n", fisica);
    else if (r == -2) puts("nadie");
    else printf("#%d %u\n", r, error);
}

int main(void) {
    prepara();
    char modo, operacion;
    while (scanf(" %c", &modo) == 1) {
        if (modo == 's') {
            uint32_t base, limite, tipo, desplazamiento;
            if (scanf("%u %u %u %u %c", &base, &limite, &tipo, &desplazamiento, &operacion) != 5) errx(1, "caso roto");
            struct kvm_segment datos = segmento(base, limite, (uint8_t)tipo, 16);
            if (tipo == 7) datos.db = 0;  // la pila acaba en el desplazamiento 65 535
            acceso(datos, 0, desplazamiento, operacion == 'e');
        } else {
            uint32_t *directorio = (uint32_t *)(taller + DIRECTORIO), *tabla = (uint32_t *)(taller + TABLA), direccion;
            memset(tabla, 0, 4096);
            directorio[0] = (ALTO + TABLA) | 3;
            for (int i = 0; i < 16; i++)
                if (scanf("%u", &tabla[i]) != 1) errx(1, "caso roto");
            for (uint32_t i = 0; i < TALLER / 4096; i++) tabla[256 + i] = (ALTO + 4096 * i) | 3;
            if (scanf("%u %c", &direccion, &operacion) != 2) errx(1, "caso roto");
            acceso(segmento(0, 0xffffffff, 3, 16), 1, direccion, operacion == 'e');
        }
    }
    return 0;
}
