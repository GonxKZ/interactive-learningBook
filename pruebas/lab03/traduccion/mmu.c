/*
 * Pregunta a la MMU de esta máquina cómo traduce.
 *
 * Crea una máquina virtual con KVM y un procesador, escribe en su memoria tablas de páginas al azar (con
 * permisos contradictorios entre niveles, páginas de 4 KiB, 2 MiB y 1 GiB, líneas ausentes y bits
 * reservados) y le hace leer, escribir y ejecutar direcciones al azar, desde el modo supervisor y desde
 * el de usuario. Con paginación anidada, las tablas del invitado las recorre el procesador: KVM no
 * interviene. Cada marco contiene su propio número, así que lo leído dice adónde llegó la dirección.
 *
 *   gcc -O2 -Wall -Wextra -o mmu mmu.c && ./mmu <semilla> <conjuntos> <accesos> [sin-vaciar]
 *   ./mmu vieja <veces>
 *
 * Escribe, por cada conjunto de tablas:
 *   T <reglas> <marco>:<línea>:<valor> …    antes (la raíz es el marco 100, en hexadecimal como todo)
 *   A <lectura|escritura|ejecucion> <s|u> <dirección> M <marco>          llegó a ese marco
 *   A <…> F <vector> <código de error> <CR2>                              excepción del procesador
 *   D <marco>:<línea>:<valor> …             después, con los bits que haya encendido el procesador
 *
 * Con «vieja» lee una página, cambia su línea sin avisar a la TLB, vuelve a leerla, la borra de la TLB con
 * INVLPG y la lee otra vez. Escribe «V <veces> <leyó la vieja> <leyó la nueva tras INVLPG>».
 *
 * Necesita permiso de lectura y escritura en /dev/kvm.
 */
#include <errno.h>
#include <fcntl.h>
#include <linux/kvm.h>
#include <stdint.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <sys/ioctl.h>
#include <sys/mman.h>
#include <unistd.h>

#define MARCOS_DE_LA_MAQUINA (3ull << 18) /* 3 GiB: solo se ocupan los marcos que se tocan */
#define BASE_PROPIA 0xffffff8000000000ull /* línea 511 de la raíz: el código y las tablas de este programa */

enum { M_CODIGO = 1, M_CODIGO_USUARIO, M_PILA, M_TABLAS_DEL_PROCESADOR, M_PDPT, M_PD, M_PT, M_LA_ULTIMA_TABLA, RAIZ = 0x100 };
enum { P = 1, RW = 2, US = 4, A = 0x20, D = 0x40, PS = 0x80, G = 0x100 };
#define XD (1ull << 63)

/* Reglas del procesador que cambian lo que se puede hacer: se prueban todas las combinaciones. */
enum { WP = 1, NX = 2, SMEP = 4, SMAP = 8 };

extern const char codigo[], codigo_fin[], entrar_leer[], entrar_escribir[], entrar_ejecutar[];
extern const char bajar_leer[], bajar_escribir[], bajar_ejecutar[];
extern const char trampa_3[], trampa_13[], trampa_14[], trampa_otra[], sin_vaciar[];
extern const char mirar_vieja[];
extern const char usuario[], usuario_fin[], usuario_leer[], usuario_escribir[], usuario_ejecutar[];

/* rdi: dirección que se prueba. r15: si hay que vaciar la TLB antes. r14: base del código de usuario. */
__asm__(".pushsection .rodata\n"
        ".macro vaciar\n"
        "  test %r15, %r15\n  jz 1f\n  mov %cr3, %rbx\n  mov %rbx, %cr3\n1: xor %eax, %eax\n"
        ".endm\n"
        ".macro bajar destino\n"
        "  vaciar\n  push $0x23\n  push $0\n  push $2\n  push $0x2b\n"
        "  lea \\destino-usuario(%r14), %rbx\n  push %rbx\n  iretq\n"
        ".endm\n"
        "codigo:\n"
        "entrar_leer: vaciar\n  mov (%rdi), %rax\n  int3\n"
        "entrar_escribir: vaciar\n  lock xaddq %rax, (%rdi)\n  int3\n"
        "entrar_ejecutar: vaciar\n  jmp *%rdi\n"
        "bajar_leer: bajar usuario_leer\n"
        "bajar_escribir: bajar usuario_escribir\n"
        "bajar_ejecutar: bajar usuario_ejecutar\n"
        "mirar_vieja: mov %cr3, %rbx\n  mov %rbx, %cr3\n"
        "  mov (%rdi), %rax\n  mov %rsi, (%r8)\n  mfence\n  mov (%rdi), %r9\n"
        "  invlpg (%rdi)\n  mov (%rdi), %r10\n  hlt\n"
        "trampa_3: mov $3, %ecx\n  hlt\n"
        "trampa_13: mov $13, %ecx\n  pop %rdx\n  hlt\n"
        "trampa_14: mov $14, %ecx\n  pop %rdx\n  mov %cr2, %r8\n  hlt\n"
        "trampa_otra: mov $99, %ecx\n  hlt\n"
        "codigo_fin:\n"
        "usuario:\n"
        "usuario_leer: mov (%rdi), %rax\n  int3\n"
        "usuario_escribir: lock xaddq %rax, (%rdi)\n  int3\n"
        "usuario_ejecutar: jmp *%rdi\n"
        "usuario_fin:\n"
        ".popsection\n");

static uint8_t *ram;
static uint64_t *tabla(uint64_t marco) { return (uint64_t *)(ram + (marco << 12)); }

static _Noreturn void morir(const char *que) {
  perror(que);
  exit(1);
}

/* splitmix64: el mismo azar con la misma semilla en cualquier máquina. */
static uint64_t azar;
static uint64_t tirar(void) {
  uint64_t z = (azar += 0x9e3779b97f4a7c15ull);
  z = (z ^ (z >> 30)) * 0xbf58476d1ce4e5b9ull;
  z = (z ^ (z >> 27)) * 0x94d049bb133111ebull;
  return z ^ (z >> 31);
}
static uint64_t entre(uint64_t n) { return tirar() % n; }
static int de_cada_cien(unsigned veces) { return entre(100) < veces; }

/* Se usan pocas líneas de cada tabla para que las direcciones al azar acierten a menudo con una. */
static const unsigned LINEAS_RAIZ[] = {0, 1, 255, 256, 510};
static const unsigned LINEAS[] = {0, 1, 200, 510, 511};
#define CUANTAS 5
static const uint64_t GIGAS[] = {0x40000, 0x80000}, MEGAS[] = {0x400, 0x600, 0x800, 0xa00};
#define TABLAS_POR_NIVEL 3
static uint64_t marco_de(int nivel, unsigned cual) { return nivel == 0 ? RAIZ : RAIZ + 0x10u * nivel + cual; }
#define DATOS 0x200
#define CUANTOS_DATOS 64

/* Cada marco repite `mov $marco, %eax; int3; nop; nop`: se puede leer y se puede ejecutar. */
static void numerar(uint64_t marco) {
  uint64_t trozo = 0x9090cc00000000b8ull | (marco << 8);
  for (unsigned i = 0; i < 512; i++) tabla(marco)[i] = trozo;
}

static uint64_t linea_al_azar(int nivel) {
  uint64_t v = tirar() & (A | D | G | 0x18 | 0xe00);
  if (!de_cada_cien(4)) v |= P;
  if (!de_cada_cien(12)) v |= RW;
  if (!de_cada_cien(15)) v |= US;
  if (de_cada_cien(8)) v |= XD;
  v |= entre(1 << 11) << 52; /* bits que el procesador ignora, y la clave de protección, apagada en CR4 */
  int grande = (nivel == 1 && de_cada_cien(25)) || (nivel == 2 && de_cada_cien(30));
  if (nivel == 3) {
    v |= (DATOS + entre(CUANTOS_DATOS)) << 12;
    if (de_cada_cien(30)) v |= PS; /* en el último nivel este bit es el PAT */
  } else if (grande) {
    v |= PS | (nivel == 1 ? GIGAS[entre(2)] : MEGAS[entre(4)]) << 12;
    if (de_cada_cien(30)) v |= 1 << 12; /* PAT */
    if (de_cada_cien(3)) v |= 1ull << (13 + entre(nivel == 1 ? 17 : 8));
  } else {
    v |= marco_de(nivel + 1, entre(TABLAS_POR_NIVEL)) << 12;
    if (nivel == 0 && de_cada_cien(2)) v |= PS;
  }
  if (de_cada_cien(1)) v |= 1ull << (48 + entre(4)); /* por encima de los 48 bits físicos de esta máquina */
  return v;
}

static void escribir_tablas(char letra) {
  printf("%c", letra);
  for (int nivel = 0; nivel < 4; nivel++)
    for (unsigned cual = 0; cual < (nivel ? TABLAS_POR_NIVEL : 1); cual++)
      for (unsigned i = 0; i < CUANTAS; i++) {
        unsigned linea = nivel ? LINEAS[i] : LINEAS_RAIZ[i];
        uint64_t marco = marco_de(nivel, cual);
        printf(" %lx:%x:%lx", marco, linea, tabla(marco)[linea]);
      }
}

static uint64_t direccion_al_azar(void) {
  uint64_t d = (uint64_t)LINEAS_RAIZ[entre(CUANTAS)] << 39 | (uint64_t)LINEAS[entre(CUANTAS)] << 30 |
               (uint64_t)LINEAS[entre(CUANTAS)] << 21 | (uint64_t)LINEAS[entre(CUANTAS)] << 12 | entre(512) << 3;
  if (d >> 47 & 1) d |= 0xffffull << 48;
  if (de_cada_cien(4)) d ^= 1ull << (47 + entre(17));
  /* La línea 511 de la raíz es de este programa. */
  return (d >> 39 & 511) == 511 ? d ^ 1ull << 39 : d;
}

/* Cambia una línea que la TLB acaba de usar y cuenta cuántas veces la sigue usando. */
static void mirar_viejas(int cpu, struct kvm_run *run, long veces) {
  uint64_t marcos[] = {RAIZ, marco_de(1, 0), marco_de(2, 0), marco_de(3, 0)}, *ultima = tabla(marcos[3]);
  for (int nivel = 0; nivel < 3; nivel++) tabla(marcos[nivel])[0] = marcos[nivel + 1] << 12 | P | RW;
  tabla(RAIZ)[511] = M_PDPT << 12 | P | RW | US | A;
  tabla(M_PT)[M_LA_ULTIMA_TABLA] = marcos[3] << 12 | P | RW | A | D;
  long vieja = 0, nueva = 0;
  for (long i = 0; i < veces; i++) {
    ultima[0] = DATOS << 12 | P | RW;
    run->s.regs.regs = (struct kvm_regs){.rip = BASE_PROPIA + (M_CODIGO << 12) + (mirar_vieja - codigo),
                                         .rflags = 2,
                                         .rsi = (DATOS + 1) << 12 | P | RW,
                                         .r8 = BASE_PROPIA + (M_LA_ULTIMA_TABLA << 12)};
    run->kvm_dirty_regs = KVM_SYNC_X86_REGS;
    while (ioctl(cpu, KVM_RUN, 0) < 0)
      if (errno != EINTR) morir("KVM_RUN");
    struct kvm_regs *r = &run->s.regs.regs;
    if (run->exit_reason != KVM_EXIT_HLT || r->rax != tabla(DATOS)[0]) {
      fprintf(stderr, "salida inesperada %u\n", run->exit_reason);
      exit(1);
    }
    vieja += r->r9 == tabla(DATOS)[0];
    nueva += r->r10 == tabla(DATOS + 1)[0];
  }
  printf("V %ld %ld %ld\n", veces, vieja, nueva);
}

static uint64_t puerta(const char *trampa, int dpl, uint64_t *arriba) {
  uint64_t a = BASE_PROPIA + (M_CODIGO << 12) + (trampa - codigo);
  *arriba = a >> 32;
  return (a & 0xffff) | 8ull << 16 | (0x8e00ull | (uint64_t)dpl << 13) << 32 | (a >> 16 & 0xffff) << 48;
}

int main(int argc, char **argv) {
  int viejas = argc == 3 && !strcmp(argv[1], "vieja");
  if (argc < 4 && !viejas) return fprintf(stderr, "uso: %s <semilla> <conjuntos> <accesos> [sin-vaciar]\n", argv[0]), 2;
  azar = strtoull(argv[1], NULL, 0);
  long conjuntos = atol(argv[2]), accesos = viejas ? 0 : atol(argv[3]);
  int vaciar = argc < 5;

  int kvm = open("/dev/kvm", O_RDWR | O_CLOEXEC);
  if (kvm < 0) morir("/dev/kvm");
  int vm = ioctl(kvm, KVM_CREATE_VM, 0);
  if (vm < 0) morir("KVM_CREATE_VM");
  ram = mmap(NULL, MARCOS_DE_LA_MAQUINA << 12, PROT_READ | PROT_WRITE,
             MAP_PRIVATE | MAP_ANONYMOUS | MAP_NORESERVE, -1, 0);
  if (ram == MAP_FAILED) morir("mmap");
  madvise(ram, MARCOS_DE_LA_MAQUINA << 12, MADV_NOHUGEPAGE);
  struct kvm_userspace_memory_region region = {
      .memory_size = MARCOS_DE_LA_MAQUINA << 12, .userspace_addr = (uintptr_t)ram};
  if (ioctl(vm, KVM_SET_USER_MEMORY_REGION, &region) < 0) morir("KVM_SET_USER_MEMORY_REGION");
  int cpu = ioctl(vm, KVM_CREATE_VCPU, 0);
  if (cpu < 0) morir("KVM_CREATE_VCPU");
  static struct {
    struct kvm_cpuid2 cabecera;
    struct kvm_cpuid_entry2 hojas[256];
  } cpuid = {.cabecera.nent = 256};
  if (ioctl(kvm, KVM_GET_SUPPORTED_CPUID, &cpuid) < 0) morir("KVM_GET_SUPPORTED_CPUID");
  if (ioctl(cpu, KVM_SET_CPUID2, &cpuid) < 0) morir("KVM_SET_CPUID2");
  for (unsigned i = 0; i < cpuid.cabecera.nent; i++) {
    struct kvm_cpuid_entry2 *h = &cpuid.hojas[i];
    if (h->function == 1) fprintf(stderr, "PCID en el invitado: %u\n", h->ecx >> 17 & 1);
    if (h->function == 7 && h->index == 0) fprintf(stderr, "cinco niveles: %u\n", h->ecx >> 16 & 1);
    if (h->function == 0x80000008) fprintf(stderr, "bits físicos: %u\n", h->eax & 255);
  }
  struct kvm_run *run = mmap(NULL, ioctl(kvm, KVM_GET_VCPU_MMAP_SIZE, 0), PROT_READ | PROT_WRITE, MAP_SHARED, cpu, 0);
  if (run == MAP_FAILED) morir("mmap de la CPU");

  for (uint64_t i = 0; i < CUANTOS_DATOS; i++) numerar(DATOS + i);
  for (unsigned m = 0; m < 4; m++)
    for (unsigned t = 0; t < CUANTAS; t++) numerar(MEGAS[m] + LINEAS[t]);
  for (unsigned g = 0; g < 2; g++)
    for (unsigned d = 0; d < CUANTAS; d++)
      for (unsigned t = 0; t < CUANTAS; t++) numerar(GIGAS[g] + LINEAS[d] * 512 + LINEAS[t]);

  /* Lo de este programa: código, pila y las tablas GDT, IDT y TSS, en la línea 511 de la raíz. */
  memcpy(tabla(M_CODIGO), codigo, codigo_fin - codigo);
  memcpy(tabla(M_CODIGO_USUARIO), usuario, usuario_fin - usuario);
  tabla(M_PDPT)[0] = M_PD << 12 | P | RW | US | A;
  tabla(M_PD)[0] = M_PT << 12 | P | RW | US | A;
  for (uint64_t m = M_CODIGO; m <= M_TABLAS_DEL_PROCESADOR; m++)
    tabla(M_PT)[m] = m << 12 | P | RW | A | D | (m == M_CODIGO_USUARIO ? US : 0);
  uint64_t *gdt = tabla(M_TABLAS_DEL_PROCESADOR), base = BASE_PROPIA + (M_TABLAS_DEL_PROCESADOR << 12);
  gdt[1] = 0x00af9b000000ffff; /* 08: código del supervisor */
  gdt[2] = 0x00cf93000000ffff; /* 10: datos */
  gdt[4] = 0x00cff3000000ffff; /* 23: datos de usuario */
  gdt[5] = 0x00affb000000ffff; /* 2b: código de usuario */
  uint64_t *idt = gdt + 64;
  for (int i = 0; i < 32; i++) idt[2 * i] = puerta(trampa_otra, 0, &idt[2 * i + 1]);
  idt[6] = puerta(trampa_3, 3, &idt[7]);
  idt[26] = puerta(trampa_13, 0, &idt[27]);
  idt[28] = puerta(trampa_14, 0, &idt[29]);
  uint64_t pila = BASE_PROPIA + ((M_PILA + 1) << 12);
  memcpy((uint8_t *)(gdt + 256) + 4, &pila, 8); /* RSP0 de la TSS */

  struct kvm_sregs sregs;
  if (ioctl(cpu, KVM_GET_SREGS, &sregs) < 0) morir("KVM_GET_SREGS");
  sregs.cs = (struct kvm_segment){.limit = ~0u, .selector = 8, .type = 11, .present = 1, .s = 1, .l = 1, .g = 1};
  sregs.ds = sregs.es = sregs.ss = sregs.fs = sregs.gs =
      (struct kvm_segment){.limit = ~0u, .selector = 0x10, .type = 3, .present = 1, .db = 1, .s = 1, .g = 1};
  sregs.tr = (struct kvm_segment){.base = base + 2048, .limit = 103, .selector = 0x30, .type = 11, .present = 1};
  sregs.gdt = (struct kvm_dtable){.base = base, .limit = 511};
  sregs.idt = (struct kvm_dtable){.base = base + 512, .limit = 511};
  sregs.cr3 = RAIZ << 12;

  static const char *const NOMBRES[] = {"lectura", "escritura", "ejecucion"};
  const char *entradas[2][3] = {{entrar_leer, entrar_escribir, entrar_ejecutar},
                                {bajar_leer, bajar_escribir, bajar_ejecutar}};
  run->kvm_valid_regs = KVM_SYNC_X86_REGS;
  if (viejas) {
    sregs.cr0 = 0x80010031, sregs.cr4 = 1 << 5, sregs.efer = 0xd00;
    if (ioctl(cpu, KVM_SET_SREGS, &sregs) < 0) morir("KVM_SET_SREGS");
    return mirar_viejas(cpu, run, conjuntos), 0;
  }
  for (long c = 0; c < conjuntos; c++) {
    unsigned reglas = de_cada_cien(50) ? 15 : entre(16);
    for (int nivel = 0; nivel < 4; nivel++)
      for (unsigned cual = 0; cual < (nivel ? TABLAS_POR_NIVEL : 1); cual++)
        for (unsigned i = 0; i < CUANTAS; i++)
          tabla(marco_de(nivel, cual))[nivel ? LINEAS[i] : LINEAS_RAIZ[i]] = linea_al_azar(nivel);
    tabla(RAIZ)[511] = M_PDPT << 12 | P | RW | US | A;
    escribir_tablas('T');
    printf(" %x\n", reglas);
    sregs.cr0 = 0x80000031 | (reglas & WP ? 1 << 16 : 0);
    sregs.cr4 = 1 << 5 | (reglas & SMEP ? 1 << 20 : 0) | (reglas & SMAP ? 1 << 21 : 0);
    sregs.efer = 0x500 | (reglas & NX ? 1 << 11 : 0);
    if (ioctl(cpu, KVM_SET_SREGS, &sregs) < 0) morir("KVM_SET_SREGS");
    for (long a = 0; a < accesos; a++) {
      uint64_t direccion = direccion_al_azar();
      int que = entre(3), de_usuario = entre(2);
      run->s.regs.regs = (struct kvm_regs){
          .rip = BASE_PROPIA + (M_CODIGO << 12) + (entradas[de_usuario][que] - codigo),
          .rsp = pila,
          .rflags = 2,
          .rdi = direccion,
          .r14 = BASE_PROPIA + (M_CODIGO_USUARIO << 12),
          .r15 = vaciar || a == 0};
      run->kvm_dirty_regs = KVM_SYNC_X86_REGS;
      if (ioctl(cpu, KVM_SET_SREGS, &sregs) < 0) morir("KVM_SET_SREGS");
      while (ioctl(cpu, KVM_RUN, 0) < 0)
        if (errno != EINTR) morir("KVM_RUN");
      if (run->exit_reason != KVM_EXIT_HLT) {
        fprintf(stderr, "salida inesperada %u en %lx\n", run->exit_reason, direccion);
        return 1;
      }
      struct kvm_regs *r = &run->s.regs.regs;
      printf("A %s %c %lx ", NOMBRES[que], de_usuario ? 'u' : 's', direccion);
      if (r->rcx == 3)
        printf("M %llx\n", que == 2 ? r->rax : r->rax >> 8 & 0xffffffff);
      else
        printf("F %lld %llx %llx\n", r->rcx, r->rdx, r->rcx == 14 ? r->r8 : 0);
    }
    escribir_tablas('D');
    printf("\n");
  }
  return 0;
}
