// Un x86-64 de verdad recorriendo las tablas de páginas que le escribimos.
//
// Con /dev/kvm se crea una máquina virtual vacía, con 1 MiB de RAM y sin sistema operativo. Las tablas las pone
// quien pregunta, en los primeros 512 KiB. La otra mitad son marcos con datos, en los que cada grupo de ocho bytes
// guarda su propia dirección física. Se ejecuta un solo acceso y se mira adónde ha ido. Si el procesador lanza una
// excepción, la atiende un trozo de código que apunta su número y se para.
//
// Lee órdenes por la entrada, con los números en hexadecimal, y contesta por la salida:
//   c                                 deja la RAM como al principio
//   e <dirección física> <valor>      escribe una entrada
//   a <raíz> <dirección> <l|e|x> <u|s>  lee, escribe o ejecuta, en modo usuario o en modo núcleo
//                                     → «ok <dirección física>», «ok» si era ejecutar, o «#<excepción> <código> <CR2>»
//   q <dirección física>              → el valor que tiene ahora esa entrada
#include <err.h>
#include <fcntl.h>
#include <inttypes.h>
#include <linux/kvm.h>
#include <stdint.h>
#include <stdio.h>
#include <string.h>
#include <sys/ioctl.h>
#include <sys/mman.h>

enum { RAM = 1 << 20, DATOS = RAM / 2, ALTO = 2 << 20, TALLER = 64 << 10 };
// El taller, a partir de 2 MiB: el código que hace el acceso, la GDT, la IDT, las paradas, la TSS, la pila y las
// tablas con las que se ve a sí mismo.
enum { CODIGO = 0, GDT = 0x1000, IDT = 0x2000, PARADAS = 0x3000, TSS = 0x4000, PILA = 0x7000, PDPT = 0x8000, PD = 0x9000 };
// Las dos mitades del taller en el espacio virtual: la primera, para el modo usuario; la segunda, solo para el núcleo.
#define DE_USUARIO 0xffff800000000000u
#define DE_NUCLEO 0xffff808000000000u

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

static void limpia(void) {
    memset(ram, 0, DATOS);
    for (uint64_t i = DATOS; i < RAM; i += 8) memcpy(ram + i, &i, 8);
}

static void prepara(void) {
    int kvm = open("/dev/kvm", O_RDWR | O_CLOEXEC);
    if (kvm < 0) err(1, "/dev/kvm");
    int vm = pide(kvm, KVM_CREATE_VM, 0, "KVM_CREATE_VM");
    ram = memoria(vm, 0, 0, RAM);
    taller = memoria(vm, 1, ALTO, TALLER);
    vcpu = pide(vm, KVM_CREATE_VCPU, 0, "KVM_CREATE_VCPU");
    static struct {
        struct kvm_cpuid2 cabecera;
        struct kvm_cpuid_entry2 lista[256];
    } cpuid = {.cabecera = {.nent = 256}};
    pide(kvm, KVM_GET_SUPPORTED_CPUID, &cpuid, "KVM_GET_SUPPORTED_CPUID");
    pide(vcpu, KVM_SET_CPUID2, &cpuid, "KVM_SET_CPUID2");
    marcha = mmap(NULL, pide(kvm, KVM_GET_VCPU_MMAP_SIZE, 0, "tamaño"), PROT_READ | PROT_WRITE, MAP_SHARED, vcpu, 0);

    memcpy(taller + CODIGO, "\x48\x8b\x03\xcc", 4);       // mov rax, [rbx]; int3
    memcpy(taller + CODIGO + 16, "\x48\x89\x03\xcc", 4);  // mov [rbx], rax; int3
    memcpy(taller + CODIGO + 32, "\xff\xe3", 2);          // jmp rbx
    for (uint64_t i = 0; i < 256; i++) {
        uint64_t parada = DE_NUCLEO + PARADAS + 4 * i, *puerta = (uint64_t *)(taller + IDT + 16 * i);
        if (i < 32) memcpy(taller + PARADAS + 4 * i, (uint8_t[]){0x6a, (uint8_t)i, 0xf4, 0x90}, 4);  // push i; hlt
        // Cualquiera puede llamar a la 3, que es la que usamos para decir «ya está».
        uint64_t tipo = i == 3 ? 0xee : 0x8e;
        puerta[0] = (parada & 0xffff) | 8 << 16 | tipo << 40 | (parada >> 16 & 0xffff) << 48;
        puerta[1] = parada >> 32;
    }
    *(uint64_t *)(taller + TSS + 4) = DE_NUCLEO + PILA;  // la pila al pasar a modo núcleo
    uint64_t *pdpt = (uint64_t *)(taller + PDPT), *pd = (uint64_t *)(taller + PD);
    pdpt[0] = (ALTO + PD) | 7;
    pd[0] = ALTO | 0x87;  // una página de 2 MiB
}

static struct kvm_segment segmento(uint8_t tipo, uint16_t selector, uint8_t nivel, uint8_t largo) {
    return (struct kvm_segment){.limit = 0xffffffff, .selector = selector | nivel, .type = tipo, .present = 1,
                                .dpl = nivel, .db = !largo, .l = largo, .s = 1, .g = 1};
}

static void acceso(uint64_t raiz, uint64_t direccion, char que, int usuario) {
    static struct kvm_sregs limpio;
    static int guardado;
    if (!guardado) {
        pide(vcpu, KVM_GET_SREGS, &limpio, "KVM_GET_SREGS");
        guardado = 1;
    }
    uint64_t *pml4 = (uint64_t *)(ram + raiz);
    pml4[256] = (ALTO + PDPT) | 7;  // el taller, para el modo usuario
    pml4[257] = (ALTO + PDPT) | 3;  // y para el modo núcleo
    uint64_t *gdt = (uint64_t *)(taller + GDT);
    gdt[1] = 0x00af9a000000ffff;  // código del núcleo; lo lee la excepción al entrar
    gdt[2] = 0x00cf92000000ffff;

    static uint64_t alterna;
    alterna ^= 8;  // un cambio en CR4 obliga a olvidar las traducciones anteriores
    struct kvm_sregs s = limpio;
    uint8_t nivel = usuario ? 3 : 0;
    s.cs = segmento(11, usuario ? 24 : 8, nivel, 1);
    s.ss = s.ds = s.es = s.fs = s.gs = segmento(3, usuario ? 32 : 16, nivel, 0);
    s.tr = (struct kvm_segment){.base = DE_NUCLEO + TSS, .limit = 103, .selector = 40, .type = 11, .present = 1};
    s.gdt = (struct kvm_dtable){.base = DE_NUCLEO + GDT, .limit = 55};
    s.idt = (struct kvm_dtable){.base = DE_NUCLEO + IDT, .limit = 4095};
    s.cr0 = 0x80010011;             // PG, WP, ET y PE
    s.cr4 = 0x20 | alterna;         // PAE
    s.efer = 0xd00;                 // LME, LMA y NXE
    s.cr3 = raiz;
    s.cr2 = 0;
    pide(vcpu, KVM_SET_SREGS, &s, "KVM_SET_SREGS");
    int salto = que == 'l' ? 0 : que == 'e' ? 16 : 32;
    struct kvm_regs r = {.rip = (usuario ? DE_USUARIO : DE_NUCLEO) + CODIGO + salto, .rbx = direccion,
                         .rax = 0x5a5a5a5a5a5a5a5a, .rsp = DE_NUCLEO + PILA, .rflags = 2};
    pide(vcpu, KVM_SET_REGS, &r, "KVM_SET_REGS");
    pide(vcpu, KVM_RUN, 0, "KVM_RUN");
    if (marcha->exit_reason != KVM_EXIT_HLT) errx(1, "salida inesperada %u", marcha->exit_reason);
    pide(vcpu, KVM_GET_REGS, &r, "KVM_GET_REGS");
    pide(vcpu, KVM_GET_SREGS, &s, "KVM_GET_SREGS");
    pml4[256] = pml4[257] = 0;
    const uint64_t *pila = (const uint64_t *)(taller + (r.rsp - DE_NUCLEO));
    if (pila[0] != 3) {
        printf("#%" PRIu64 " %" PRIx64 " %" PRIx64 "\n", pila[0], pila[1], (uint64_t)s.cr2);
    } else if (que == 'x') {
        puts("ok");
    } else if (que == 'l') {
        printf("ok %" PRIx64 "\n", (uint64_t)r.rax);
    } else {
        for (uint64_t i = DATOS; i < RAM; i += 8)
            if (*(uint64_t *)(ram + i) == 0x5a5a5a5a5a5a5a5a) printf("ok %" PRIx64 "\n", i);
    }
}

int main(void) {
    prepara();
    limpia();
    char orden, que, modo;
    uint64_t a, b;
    while (scanf(" %c", &orden) == 1) {
        if (orden == 'c') {
            limpia();
        } else if (orden == 'e' && scanf("%" SCNx64 " %" SCNx64, &a, &b) == 2 && a < RAM) {
            memcpy(ram + a, &b, 8);
        } else if (orden == 'q' && scanf("%" SCNx64, &a) == 1 && a < RAM) {
            printf("%016" PRIx64 "\n", *(uint64_t *)(ram + a));
        } else if (orden == 'a' && scanf("%" SCNx64 " %" SCNx64 " %c %c", &a, &b, &que, &modo) == 4 && a < DATOS) {
            if (que == 'x') memset(ram + DATOS, 0xcc, DATOS);
            acceso(a, b, que, modo == 'u');
        } else {
            errx(1, "orden rota");
        }
    }
    return 0;
}
