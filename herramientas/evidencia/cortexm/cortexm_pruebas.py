"""Programas de Cortex-M4 de verdad, para comprobar el arnés: «cortexm cortexm_pruebas.py». Los lanza Vitest."""

import functools
import os
import shutil
import subprocess
import tempfile
import unittest

from cortexm import FLASH, HARDFAULT, R, SRAM, CortexM4, ErrorDelPrograma, LimiteDelArnes
from unicorn import arm_const as a

ENLAZADO = """
ENTRY(reinicio)
MEMORY { FLASH (rx) : ORIGIN = 0x08000000, LENGTH = 512K  SRAM (rwx) : ORIGIN = 0x20000000, LENGTH = 128K }
SECTIONS {
  .text : { KEEP(*(.vectores)) *(.text*) *(.rodata*) } > FLASH
  .data : { datos = .; *(.data*) . = ALIGN(4); fin_datos = .; } > SRAM AT > FLASH
  carga = LOADADDR(.data);
  .bss (NOLOAD) : { bss = .; *(.bss*) . = ALIGN(4); fin_bss = .; } > SRAM
  pila = ORIGIN(SRAM) + LENGTH(SRAM);
}
"""

# Lo que escriben los programas de estas pruebas en los registros del sistema.
REGISTROS = """
#define R32(direccion) (*(volatile unsigned *)(direccion))
#define R8(direccion) (*(volatile unsigned char *)(direccion))
#define PERMITIR(irq) (R32(0xE000E100) = 1u << (irq))
#define PRIORIDAD_IRQ(irq, valor) (R8(0xE000E400 + (irq)) = (valor))
#define PRIORIDAD_SVC(valor) (R8(0xE000ED1F) = (valor))
#define PRIORIDAD_PENDSV(valor) (R8(0xE000ED22) = (valor))
#define PRIORIDAD_SYSTICK(valor) (R8(0xE000ED23) = (valor))
#define SYSTICK_CADA(cuantas) (R32(0xE000E014) = (cuantas) - 1, R32(0xE000E018) = 0, R32(0xE000E010) = 7)
#define ENSAMBLADOR(...) __asm__ volatile(__VA_ARGS__)
"""

# La tabla lleva los vectores que usan las pruebas. Las que no definen un manejador se quedan con uno que no hace nada.
ARRANQUE = """
extern unsigned datos[], fin_datos[], carga[], bss[], fin_bss[], pila[];
int main(void);
#define FLOJO __attribute__((weak))
FLOJO void al_fallar(void) {}
FLOJO void al_svc(void) {}
FLOJO void al_pendsv(void) {}
FLOJO void al_systick(void) {}
FLOJO void al_irq0(void) {}
FLOJO void al_irq3(void) {}
void reinicio(void) {
    for (unsigned *d = datos, *o = carga; d < fin_datos;) *d++ = *o++;
    for (unsigned *b = bss; b < fin_bss;) *b++ = 0;
    main();
    for (;;) {}
}
__attribute__((section(".vectores"), used)) const void *const vectores[] = {
    pila, reinicio, [3] = al_fallar, [11] = al_svc, [14] = al_pendsv, [15] = al_systick, [16] = al_irq0, [19] = al_irq3,
};
"""

ORDEN = (
    'clang --target=thumbv7em-none-eabi -mcpu=cortex-m4 -mfloat-abi=soft -std=c23 -O1 -ffreestanding -nostdlib '
    '-Wall -Wextra -Werror -Wno-unused-command-line-argument -fuse-ld=lld -Wl,-T,enlazado.ld '
    'arranque.c main.c -o programa.elf'
)


@functools.cache
def arranque_compilado(orden):
    """Es el mismo en todas las pruebas, así que se compila una vez."""
    with tempfile.TemporaryDirectory(prefix='estratos-cortexm-') as carpeta:
        with open(os.path.join(carpeta, 'arranque.c'), 'w', encoding='utf-8') as archivo:
            archivo.write(ARRANQUE)
        opciones, _ = orden.split(' arranque.c ')
        subprocess.run([*opciones.split(), '-c', 'arranque.c'], cwd=carpeta, check=True)
        with open(os.path.join(carpeta, 'arranque.o'), 'rb') as archivo:
            return archivo.read()


class ConPrograma(unittest.TestCase):
    def setUp(self):
        self.carpeta = tempfile.mkdtemp(prefix='estratos-cortexm-')
        self.addCleanup(shutil.rmtree, self.carpeta)

    def cargar(self, codigo, orden=ORDEN, **opciones):
        objeto = arranque_compilado(orden)
        for nombre, contenido in (
            ('enlazado.ld', ENLAZADO.encode()),
            ('arranque.o', objeto),
            ('main.c', (REGISTROS + codigo).encode()),
        ):
            with open(os.path.join(self.carpeta, nombre), 'wb') as archivo:
                archivo.write(contenido)
        subprocess.run(orden.replace('arranque.c', 'arranque.o').split(), cwd=self.carpeta, check=True)
        cpu = CortexM4(os.path.join(self.carpeta, 'programa.elf'), **opciones)
        cpu.reiniciar()
        self.cpu = cpu
        return cpu

    def valor(self, nombre):
        return self.cpu.palabra(self.cpu.simbolos[nombre])

    def valores(self, nombre, cuantos):
        return [self.cpu.palabra(self.cpu.simbolos[nombre] + 4 * i) for i in range(cuantos)]

    def falla(self, codigo, que, clase=ErrorDelPrograma, **opciones):
        cpu = self.cargar(codigo, **opciones)
        with self.assertRaisesRegex(clase, que):
            cpu.andar(500)
        return cpu


class Arrancar(ConPrograma):
    GLOBALES = 'unsigned a = 7, b; int main(void) { return 0; }'

    def test_el_reinicio_toma_la_pila_y_el_principio_de_la_tabla(self):
        cpu = self.cargar(self.GLOBALES)
        self.assertEqual(cpu.leer(a.UC_ARM_REG_SP), SRAM + 128 * 1024)
        self.assertEqual(cpu.siguiente, cpu.simbolos['reinicio'] | 1)

    def test_antes_del_arranque_hay_ruido_y_despues_estan_las_variables(self):
        cpu = self.cargar(self.GLOBALES)
        antes = cpu.palabra(cpu.simbolos['a']), cpu.palabra(cpu.simbolos['b'])
        self.assertNotIn(antes[0], (0, 7))
        self.assertNotEqual(antes[1], 0)
        cpu.andar(hasta=cpu.simbolos['main'])
        self.assertEqual((cpu.palabra(cpu.simbolos['a']), cpu.palabra(cpu.simbolos['b'])), (7, 0))
        self.assertEqual(cpu.siguiente & ~1, cpu.simbolos['main'])

    def test_el_ruido_es_el_mismo_con_la_misma_semilla(self):
        de = lambda semilla: self.cargar(self.GLOBALES, semilla=semilla).palabra(SRAM)
        self.assertEqual(de(1), de(1))
        self.assertNotEqual(de(1), de(2))

    def test_la_flash_se_ve_tambien_en_la_direccion_cero(self):
        cpu = self.cargar(self.GLOBALES)
        self.assertEqual(cpu.palabra(4), cpu.palabra(FLASH + 4))
        self.assertEqual(cpu.palabra(FLASH + 500 * 1024), 0xFFFFFFFF)

    def test_andar_ejecuta_las_instrucciones_que_se_le_piden(self):
        cpu = self.cargar(self.GLOBALES)
        vistas = []
        cpu.al_ejecutar.append(lambda _cpu, direccion, _tamano: vistas.append(direccion))
        cpu.andar(5).andar(3)
        self.assertEqual((cpu.instrucciones, len(vistas)), (8, 8))
        self.assertEqual(vistas[0], cpu.simbolos['reinicio'])


class Memoria(ConPrograma):
    def test_escribir_en_la_flash_se_cuenta_con_su_instruccion(self):
        cpu = self.cargar('int main(void) { *(volatile unsigned *)0x08000000 = 1; return 0; }')
        with self.assertRaisesRegex(ErrorDelPrograma, r'WRITE_PROT.* en la instrucción de 0x0800[0-9a-f]{4}'):
            cpu.andar()

    def test_leer_donde_no_hay_nada_tambien(self):
        cpu = self.cargar('int main(void) { return *(volatile int *)0x60000000; }')
        with self.assertRaisesRegex(ErrorDelPrograma, 'READ_UNMAPPED'):
            cpu.andar()

    def test_un_periferico_ve_lo_que_se_escribe_y_decide_lo_que_se_lee(self):
        cpu = self.cargar(
            """
            #define REGISTRO (*(volatile unsigned *)0x40020010)
            unsigned leido;
            int main(void) { REGISTRO = 0x1234; leido = REGISTRO; return 0; }
            """
        )
        escrito = []
        cpu.al_escribir.append(lambda _cpu, *acceso: escrito.append(acceso))
        cpu.al_leer.append(lambda c, dir_, _tam: c.poner_palabra(dir_, 0x99) if dir_ == 0x40020010 else None)
        cpu.andar(200)
        self.assertIn((0x40020010, 4, 0x1234), escrito)
        self.assertEqual(cpu.palabra(cpu.simbolos['leido']), 0x99)


class Excepciones(ConPrograma):
    def test_una_interrupcion_apila_ocho_palabras_y_al_volver_todo_sigue_igual(self):
        cpu = self.cargar(
            """
            volatile unsigned veces;
            void al_irq0(void) { veces++; }
            int main(void) { PERMITIR(0); for (;;) ENSAMBLADOR("nop"); }
            """
        )
        cpu.andar(100)
        antes = [cpu.leer(registro) for registro in R[:15]]
        vuelta = cpu.siguiente
        cpu.pedir(0)
        cpu.andar(1)
        marco = antes[13] - 32
        self.assertEqual([cpu.palabra(marco + 4 * i) for i in range(7)], [*antes[:4], antes[12], antes[14], vuelta & ~1])
        self.assertEqual(cpu.palabra(marco + 28) >> 24 & 1, 1)
        self.assertEqual(cpu.leer(a.UC_ARM_REG_LR), 0xFFFFFFF9)
        cpu.andar(hasta=vuelta)
        self.assertEqual([cpu.leer(registro) for registro in R[:15]], antes)
        self.assertEqual(cpu.palabra(cpu.simbolos['veces']), 1)

    def test_el_marco_va_alineado_a_ocho_bytes_aunque_la_pila_no_lo_este(self):
        cpu = self.cargar(
            """
            volatile unsigned veces;
            void al_irq0(void) { veces++; }
            int main(void) { PERMITIR(0); ENSAMBLADOR("sub sp, #4"); for (;;) ENSAMBLADOR("nop"); }
            """
        )
        cpu.andar(100)
        sp, vuelta = cpu.leer(a.UC_ARM_REG_SP), cpu.siguiente
        self.assertEqual(sp % 8, 4)
        cpu.pedir(0)
        cpu.andar(1)
        self.assertEqual(cpu.leer(a.UC_ARM_REG_SP) % 8, 0)
        self.assertEqual(cpu.palabra(sp - 36 + 28) >> 9 & 1, 1)
        cpu.andar(hasta=vuelta)
        self.assertEqual(cpu.leer(a.UC_ARM_REG_SP), sp)

    def en_que_orden(self, prioridades):
        cpu = self.cargar(
            """
            volatile unsigned orden[4], cuantas;
            void al_pendsv(void) { orden[cuantas++] = 14; }
            void al_irq0(void) { orden[cuantas++] = 16; }
            void al_irq3(void) { orden[cuantas++] = 19; }
            volatile int abre;
            int main(void) {
                PRIORIDADES;
                R32(0xE000E100) = 1u << 0 | 1u << 3;
                ENSAMBLADOR("cpsid i");
                R32(0xE000ED04) = 1u << 28;
                while (!abre) {}
                ENSAMBLADOR("cpsie i");
                for (;;) {}
            }
            """.replace('PRIORIDADES', prioridades)
        )
        cpu.andar(100)
        cpu.pedir(3)
        cpu.pedir(0)
        cpu.andar(100)
        self.assertEqual(self.valor('cuantas'), 0)
        cpu.poner_palabra(cpu.simbolos['abre'], 1)
        cpu.andar(200)
        return self.valores('orden', 3)

    def test_con_las_prioridades_de_fabrica_entra_primero_la_de_numero_mas_bajo(self):
        self.assertEqual(self.en_que_orden(''), [14, 16, 19])

    def test_la_de_prioridad_mas_baja_se_adelanta_y_pendsv_puede_ser_la_ultima(self):
        self.assertEqual(self.en_que_orden('PRIORIDAD_PENDSV(0xFF); PRIORIDAD_IRQ(0, 0x40)'), [19, 16, 14])

    def test_systick_interrumpe_cada_tantas_instrucciones(self):
        cpu = self.cargar(
            """
            volatile unsigned tics;
            void al_systick(void) { tics++; }
            int main(void) {
                *(volatile unsigned *)0xE000E014 = 99;
                *(volatile unsigned *)0xE000E010 = 3;
                for (;;) {}
            }
            """
        )
        cpu.andar(1050)
        self.assertEqual(cpu.palabra(cpu.simbolos['tics']), 10)

    def test_svc_y_la_pila_de_las_tareas(self):
        cpu = self.cargar(
            """
            unsigned pila_de_tarea[64];
            volatile unsigned pedido, en_psp;
            __attribute__((naked)) void al_svc(void) {
                __asm__ volatile("mrs r0, psp\\n ldr r1, [r0]\\n ldr r2, =pedido\\n str r1, [r2]\\n"
                                 "ldr r2, =en_psp\\n str r0, [r2]\\n movs r1, #42\\n str r1, [r0]\\n bx lr");
            }
            volatile unsigned respuesta;
            int main(void) {
                __asm__ volatile("msr psp, %0\\n movs r1, #2\\n msr control, r1\\n isb" ::"r"(pila_de_tarea + 64) : "r1");
                register unsigned r0 __asm__("r0") = 5;
                __asm__ volatile("svc #0" : "+r"(r0)::"memory");
                respuesta = r0;
                for (;;) {}
            }
            """
        )
        cpu.andar(2000)
        valor = lambda nombre: cpu.palabra(cpu.simbolos[nombre])
        self.assertEqual((valor('pedido'), valor('respuesta')), (5, 42))
        self.assertEqual(valor('en_psp'), cpu.simbolos['pila_de_tarea'] + 256 - 32)
        self.assertEqual(cpu.leer(a.UC_ARM_REG_CONTROL) & 2, 2)

    def test_una_excepcion_sin_manejador_se_dice(self):
        cpu = self.cargar('int main(void) { PERMITIR(1); for (;;) {} }')
        cpu.pedir(1)
        with self.assertRaisesRegex(ErrorDelPrograma, 'la excepción 17 no tiene manejador'):
            cpu.andar(100)


    def test_una_mas_urgente_interrumpe_a_otra_y_el_procesador_lo_sabe(self):
        cpu = self.cargar(
            """
            volatile unsigned orden[4], cuantas, ipsr[4], activa;
            #define APUNTAR(cual) do { unsigned n; ENSAMBLADOR("mrs %0, ipsr" : "=r"(n)); \\
                ipsr[cuantas] = n; orden[cuantas++] = (cual); } while (0)
            void al_irq3(void) { APUNTAR(1); R32(0xE000E200) = 1u << 0; APUNTAR(3); activa = R32(0xE000ED04); }
            void al_irq0(void) { APUNTAR(2); }
            int main(void) {
                PRIORIDAD_IRQ(3, 0x80);
                PRIORIDAD_IRQ(0, 0x40);
                R32(0xE000E100) = 1u << 0 | 1u << 3;
                for (;;) {}
            }
            """
        )
        cpu.andar(100)
        antes = [cpu.leer(registro) for registro in R[:15]]
        cpu.pedir(3)
        cpu.andar(hasta=cpu.simbolos['al_irq0'])
        self.assertEqual((cpu.activas, cpu.leer(R[14])), ([19, 16], 0xFFFFFFF1))
        self.assertEqual(cpu.palabra(cpu.leer(R[13]) + 28) & 0x1FF, 19)
        cpu.andar(100)
        self.assertEqual((self.valores('orden', 3), self.valores('ipsr', 3)), ([1, 2, 3], [19, 16, 19]))
        self.assertEqual(self.valor('activa') & 0x1FF, 19)
        self.assertEqual((cpu.activa, [cpu.leer(registro) for registro in R[13:15]]), (None, antes[13:15]))

    def test_con_todos_los_bits_en_la_subprioridad_ninguna_interrumpe_a_otra(self):
        cpu = self.cargar(
            """
            volatile unsigned orden[4], cuantas;
            void al_irq3(void) { orden[cuantas++] = 1; R32(0xE000E200) = 1u << 0; orden[cuantas++] = 2; }
            void al_irq0(void) { orden[cuantas++] = 3; }
            int main(void) {
                R32(0xE000ED0C) = 0x05FA0700;
                PRIORIDAD_IRQ(3, 0x80);
                R32(0xE000E100) = 1u << 0 | 1u << 3;
                for (;;) {}
            }
            """
        )
        cpu.andar(100)
        cpu.pedir(3)
        cpu.andar(100)
        self.assertEqual(self.valores('orden', 3), [1, 2, 3])

    CUENTA = 'volatile unsigned veces, visto; void al_irq0(void) { veces++; } int main(void) { %s; for (;;) {} }'

    def test_sin_permiso_en_el_nvic_se_queda_pendiente(self):
        cpu = self.cargar(self.CUENTA % 'visto = 1; while (visto) {} PERMITIR(0)')
        cpu.andar(100)
        cpu.pedir(0)
        cpu.andar(100)
        self.assertEqual((self.valor('veces'), cpu.palabra(0xE000E200)), (0, 1))
        cpu.poner_palabra(cpu.simbolos['visto'], 0)
        cpu.andar(100)
        self.assertEqual((self.valor('veces'), cpu.palabra(0xE000E200)), (1, 0))

    def test_en_el_nvic_los_ceros_no_tocan_nada_y_se_puede_pedir_por_programa(self):
        cpu = self.cargar(
            self.CUENTA % 'PERMITIR(1); PERMITIR(3); PERMITIR(0); R32(0xE000E180) = 1u << 1; visto = R32(0xE000E100); '
            'R32(0xE000E200) = 1u << 5; R32(0xE000E280) = 1u << 5; R32(0xE000E200) = 1u << 0; R32(0xE000EF00) = 0'
        )
        cpu.andar(300)
        self.assertEqual((self.valor('visto'), self.valor('veces'), cpu.pendientes), (0b1001, 2, set()))

    def test_basepri_y_faultmask_cierran_el_paso(self):
        for cierra, veces in (
            ('unsigned b = 0x40; ENSAMBLADOR("msr basepri, %0" :: "r"(b))', 0),
            ('unsigned b = 0x90; ENSAMBLADOR("msr basepri, %0" :: "r"(b))', 1),
            ('ENSAMBLADOR("cpsid f")', 0),
        ):
            with self.subTest(cierra):
                cpu = self.cargar(self.CUENTA.replace('%s', f'PERMITIR(0); PRIORIDAD_IRQ(0, 0x80); {cierra}'))
                cpu.andar(100)
                cpu.pedir(0)
                cpu.andar(100)
                self.assertEqual(self.valor('veces'), veces)

    def test_svc_no_espera(self):
        self.falla('int main(void) { ENSAMBLADOR("cpsid i\\n svc #0"); for (;;) {} }', 'svc en 0x.* HardFault')
        cpu = self.cargar(
            'void al_irq0(void) { ENSAMBLADOR("svc #0"); } int main(void) { PERMITIR(0); for (;;) {} }'
        )
        cpu.andar(100)
        cpu.pedir(0)
        with self.assertRaisesRegex(ErrorDelPrograma, 'svc en 0x.* HardFault'):
            cpu.andar(100)

    def test_las_banderas_ge_vuelven_con_las_demas(self):
        cpu = self.cargar(
            """
            void al_irq0(void) { ENSAMBLADOR("mov r0, #0\\n uadd8 r0, r0, r0" ::: "r0"); }
            volatile unsigned salida;
            extern char aqui[];
            int main(void) {
                unsigned r;
                PERMITIR(0);
                ENSAMBLADOR(".global aqui\\n mov r1, #0xffffffff\\n uadd8 r2, r1, r1\\n aqui: nop\\n mov r2, #0\\n"
                            "sel %0, r1, r2" : "=r"(r) :: "r1", "r2");
                salida = r;
                for (;;) {}
            }
            """
        )
        cpu.andar(hasta=cpu.simbolos['aqui'])
        cpu.pedir(0)
        cpu.andar(60)
        self.assertEqual(self.valor('salida'), 0xFFFFFFFF)

    def test_una_interrupcion_quita_la_marca_de_ldrex(self):
        cpu = self.cargar(
            """
            volatile unsigned total, veces, fallos;
            extern char medio[];
            void al_irq0(void) { veces++; }
            int main(void) {
                PERMITIR(0);
                ENSAMBLADOR("ldr r0, =total\\n movs r3, #0\\n otra: ldrex r1, [r0]\\n .global medio\\n medio: adds r1, #1\\n"
                            "strex r2, r1, [r0]\\n adds r3, r2\\n cmp r2, #0\\n bne otra\\n ldr r0, =fallos\\n str r3, [r0]"
                            ::: "r0", "r1", "r2", "r3", "cc", "memory");
                for (;;) {}
            }
            """
        )
        cpu.andar(hasta=cpu.simbolos['medio'])
        cpu.pedir(0)
        cpu.andar(80)
        self.assertEqual((self.valor('total'), self.valor('fallos'), self.valor('veces')), (1, 1, 1))

    def test_volver_mal_de_una_excepcion_es_un_fallo(self):
        self.falla(
            'int main(void) { ENSAMBLADOR("ldr r0, =0xfffffff9\\n bx r0" ::: "r0"); for (;;) {} }',
            'salta a 0xfffffff9.* no se está atendiendo ninguna',
        )
        for vuelta in ('0xfffffff1', '0xffffffe9'):
            cpu = self.cargar(
                '__attribute__((naked)) void al_irq0(void) { ENSAMBLADOR("ldr r0, =%s\\n bx r0"); }'
                'int main(void) { PERMITIR(0); for (;;) {} }' % vuelta
            )
            cpu.andar(100)
            cpu.pedir(0)
            with self.assertRaisesRegex(ErrorDelPrograma, f'vuelve con {vuelta} y aquí toca 0xfffffff9 o 0xfffffffd'):
                cpu.andar(100)

    def test_un_marco_inventado_sin_el_bit_de_thumb_tambien(self):
        cpu = self.cargar(
            '__attribute__((naked)) void al_irq0(void) { ENSAMBLADOR("movs r0, #0\\n str r0, [sp, #28]\\n bx lr"); }'
            'int main(void) { PERMITIR(0); for (;;) {} }'
        )
        cpu.andar(100)
        cpu.pedir(0)
        with self.assertRaisesRegex(ErrorDelPrograma, 'un xPSR que no puede ser: 0x00000000'):
            cpu.andar(100)


class BloqueIT(ConPrograma):
    PROGRAMA = """
        extern char dentro[];
        __attribute__((naked)) void al_irq0(void) { ENSAMBLADOR("cmp sp, #0\\n bx lr"); }
        int main(void) {
            PERMITIR(0);
            ENSAMBLADOR(".global dentro\\n movs r6, #0\\n movs r7, #0\\n movs r0, #1\\n cmp r0, #%d\\n dentro: itte eq\\n"
                        "moveq r5, #0\\n addeq.w r6, r6, #1\\n movne r7, #1\\n nop" ::: "r0", "r5", "r6", "r7", "cc");
            for (;;) {}
        }
    """

    def en_el_bloque(self, compara):
        cpu = self.cargar(self.PROGRAMA % compara)
        self.dentro = cpu.simbolos['dentro']
        cpu.andar(hasta=self.dentro)
        return cpu

    def test_se_cuentan_todas_y_se_sabe_cuales_se_cumplen(self):
        for compara, cumplen, registros in ((1, [True, True, True, False, True], [1, 0]), (2, [True, False, False, True, True], [0, 1])):
            with self.subTest(compara):
                cpu = self.en_el_bloque(compara)
                vistas = []
                cpu.al_ejecutar.append(lambda c, donde, _bytes: vistas.append((donde - self.dentro, c.se_cumple)))
                cpu.andar(5)
                self.assertEqual(vistas, list(zip([0, 2, 4, 8, 10], cumplen)))
                self.assertEqual([cpu.leer(R[6]), cpu.leer(R[7])], registros)

    def test_las_de_16_bits_no_tocan_las_banderas(self):
        # moveq r5, #0 pondría Z si estuviera fuera del bloque; aquí Z ya estaba y N, C y V se quedan como estaban.
        cpu = self.en_el_bloque(1)
        antes = cpu.leer(a.UC_ARM_REG_XPSR) >> 28
        cpu.andar(2)
        self.assertEqual(cpu.leer(a.UC_ARM_REG_XPSR) >> 28, antes)

    def test_se_puede_interrumpir_entre_dos_y_seguir_donde_estaba(self):
        for pasos, vuelve, estado in ((0, 0, 0), (1, 2, 0x06), (2, 4, 0x0C), (3, 8, 0x18), (4, 10, 0)):
            with self.subTest(pasos):
                cpu = self.en_el_bloque(1)
                cpu.andar(pasos)
                cpu.pedir(0)
                cpu.andar(1)
                marco = cpu.leer(R[13])
                xpsr = cpu.palabra(marco + 28)
                self.assertEqual(cpu.palabra(marco + 24) - self.dentro, vuelve)
                self.assertEqual(xpsr >> 25 & 3 | xpsr >> 8 & 0xFC, estado)
                cpu.andar(8)
                self.assertEqual([cpu.leer(R[i]) for i in (5, 6, 7)], [0, 1, 0])


class Dormir(ConPrograma):
    def test_wfi_espera_a_la_interrupcion_y_sigue_detras(self):
        cpu = self.cargar(
            'volatile unsigned a, b, veces; void al_irq0(void) { veces++; }'
            'int main(void) { PERMITIR(0); a++; ENSAMBLADOR("wfi"); b++; for (;;) {} }'
        )
        cpu.andar(300)
        self.assertEqual((self.valor('a'), self.valor('b'), cpu.duerme), (1, 0, 'wfi'))
        with self.assertRaisesRegex(ErrorDelPrograma, 'duerme en el wfi de 0x0800.* nadie lo va a despertar'):
            cpu.andar(1)
        cpu.pedir(0)
        cpu.andar(100)
        self.assertEqual((self.valor('a'), self.valor('b'), self.valor('veces')), (1, 1, 1))

    def test_quien_duerme_en_un_bucle_se_puede_despertar_muchas_veces(self):
        cpu = self.cargar(
            'volatile unsigned b, veces; void al_irq0(void) { veces++; }'
            'int main(void) { PERMITIR(0); for (;;) { ENSAMBLADOR("wfi"); b++; } }'
        )
        cpu.andar(500)
        for vuelta in (1, 2, 3):
            cpu.pedir(0)
            cpu.andar(500)
            self.assertEqual((self.valor('b'), self.valor('veces'), cpu.duerme), (vuelta, vuelta, 'wfi'))

    def test_si_se_espera_una_direccion_y_se_duerme_antes_se_dice(self):
        cpu = self.cargar('void al_irq0(void) {} int main(void) { ENSAMBLADOR("wfi"); for (;;) {} }')
        with self.assertRaisesRegex(ErrorDelPrograma, 'nadie lo va a despertar'):
            cpu.andar(hasta=cpu.simbolos['al_irq0'])

    def test_con_systick_da_una_vuelta_por_tic(self):
        cpu = self.cargar(
            """
            volatile unsigned tics, vueltas;
            void al_systick(void) { tics++; }
            int main(void) { SYSTICK_CADA(100); for (;;) { vueltas++; ENSAMBLADOR("wfi"); } }
            """
        )
        cpu.andar(1000)
        self.assertGreater(self.valor('tics'), 20)
        self.assertAlmostEqual(self.valor('tics'), self.valor('vueltas'), delta=1)

    def test_con_primask_wfi_se_despierta_pero_no_entra(self):
        cpu = self.cargar(
            'volatile unsigned sigue, veces; void al_irq0(void) { veces++; }'
            'int main(void) { PERMITIR(0); ENSAMBLADOR("cpsid i\\n wfi"); sigue = 1; for (;;) {} }'
        )
        cpu.andar(100)
        cpu.pedir(0)
        cpu.andar(100)
        self.assertEqual((self.valor('sigue'), self.valor('veces')), (1, 0))

    def test_wfe_no_duerme_si_ya_ha_habido_un_evento(self):
        cpu = self.cargar(
            'volatile unsigned pasa; int main(void) { ENSAMBLADOR("sev\\n wfe"); pasa = 1; '
            'ENSAMBLADOR("yield\\n wfe"); pasa = 2; for (;;) {} }'
        )
        cpu.andar(100)
        self.assertEqual((self.valor('pasa'), cpu.duerme), (1, 'wfe'))


class ElReloj(ConPrograma):
    PROGRAMA = """
        volatile unsigned tics, visto;
        void al_systick(void) { tics++; }
        int main(void) { %s; for (;;) {} }
    """

    def test_el_primer_tic_llega_igual_se_encienda_cuando_se_encienda(self):
        for antes in (0, 40, 80):
            with self.subTest(antes):
                cpu = self.cargar(self.PROGRAMA % ('ENSAMBLADOR("nop");' * antes + 'SYSTICK_CADA(100)'))
                encendido = []
                cpu.al_escribir.append(
                    lambda c, donde, *_: encendido.append(c.instrucciones) if donde == 0xE000E010 else None
                )
                cpu.andar(hasta=cpu.simbolos['al_systick'])
                self.assertEqual(cpu.instrucciones - encendido[0], 100)

    def test_sin_recarga_no_hace_nada(self):
        cpu = self.cargar(self.PROGRAMA % 'SYSTICK_CADA(1)')
        cpu.andar(500)
        self.assertEqual(self.valor('tics'), 0)

    def test_la_recarga_nueva_vale_desde_la_vuelta_siguiente(self):
        cpu = self.cargar(self.PROGRAMA % 'SYSTICK_CADA(100); R32(0xE000E014) = 49')
        cpu.andar(hasta=cpu.simbolos['al_systick'])
        primera = cpu.instrucciones
        cpu.andar(1)
        cpu.andar(hasta=cpu.simbolos['al_systick'])
        self.assertEqual(cpu.instrucciones - primera, 50)

    def test_se_puede_esperar_mirando_countflag_y_leerlo_lo_borra(self):
        cpu = self.cargar(
            self.PROGRAMA
            % """R32(0xE000E014) = 99; R32(0xE000E010) = 5;
                while (!(R32(0xE000E010) & 1u << 16)) {}
                visto = 1 | (R32(0xE000E010) >> 16 & 1) << 1 | (R32(0xE000E018) > 0) << 2"""
        )
        cpu.andar(1000)
        self.assertEqual((self.valor('visto'), self.valor('tics')), (0b101, 0))


class Privilegios(ConPrograma):
    SIN = 'ENSAMBLADOR("movs r1, #1\\n msr control, r1\\n isb" ::: "r1")'

    def test_un_registro_del_sistema_no_se_toca_sin_ellos(self):
        for toca in ('(void)R32(0xE000ED08)', 'PERMITIR(0)'):
            self.falla(f'int main(void) {{ {self.SIN}; {toca}; for (;;) {{}} }}', 'un registro del sistema, sin tener')

    def test_un_manejador_los_tiene_y_al_volver_el_programa_no(self):
        cpu = self.cargar(
            """
            volatile unsigned primask, nivel;
            void al_svc(void) {
                unsigned p, c;
                ENSAMBLADOR("cpsid i\\n mrs %%0, primask\\n cpsie i\\n mrs %%1, control" : "=r"(p), "=r"(c));
                primask = p;
                nivel = c;
            }
            int main(void) { %s; ENSAMBLADOR("svc #0"); for (;;) {} }
            """
            % self.SIN
        )
        cpu.andar(200)
        self.assertEqual((self.valor('primask'), self.valor('nivel'), cpu.leer(a.UC_ARM_REG_CONTROL)), (1, 1, 1))

    def test_sin_ellos_cpsid_no_hace_nada_tampoco_al_volver_de_un_manejador(self):
        for antes in ('', 'ENSAMBLADOR("svc #0")'):
            cpu = self.cargar(
                f'int main(void) {{ {self.SIN}; {antes}; ENSAMBLADOR("cpsid i\\n cpsid f"); for (;;) {{}} }}'
            )
            cpu.andar(200)
            self.assertEqual((cpu.leer(a.UC_ARM_REG_PRIMASK), cpu.leer(a.UC_ARM_REG_FAULTMASK)), (0, 0))

    def test_un_manejador_se_los_puede_devolver_al_programa(self):
        cpu = self.cargar(
            'void al_svc(void) { ENSAMBLADOR("movs r1, #0\\n msr control, r1" ::: "r1"); } volatile unsigned visto = 9;'
            f'int main(void) {{ {self.SIN}; ENSAMBLADOR("svc #0"); visto = R32(0xE000ED08); for (;;) {{}} }}'
        )
        cpu.andar(200)
        self.assertEqual(self.valor('visto'), 0)

    def test_tambien_si_el_programa_usa_su_propia_pila(self):
        cpu = self.cargar(
            """
            unsigned pila_de_tarea[64];
            volatile unsigned en_psp, nivel;
            void al_svc(void) {
                unsigned p, c;
                ENSAMBLADOR("mrs %0, psp\\n mrs %1, control" : "=r"(p), "=r"(c));
                en_psp = p;
                nivel = c;
            }
            int main(void) {
                ENSAMBLADOR("msr psp, %0\\n movs r1, #3\\n msr control, r1\\n isb\\n svc #0" :: "r"(pila_de_tarea + 64) : "r1");
                for (;;) {}
            }
            """
        )
        cpu.andar(1000)
        tope = cpu.simbolos['pila_de_tarea'] + 256
        self.assertEqual((self.valor('en_psp'), self.valor('nivel')), (tope - 32, 1))
        self.assertEqual((cpu.leer(a.UC_ARM_REG_SP), cpu.leer(a.UC_ARM_REG_CONTROL)), (tope, 3))


class LoQueEnElChipEsUnFallo(ConPrograma):
    DURA = ORDEN.replace('-mfloat-abi=soft', '-mfloat-abi=hard -mfpu=fpv4-sp-d16')
    FLOTANTE = 'volatile float x = 1.5f, y; void al_irq0(void) {} int main(void) { %s; y = x * 2.0f; for (;;) {} }'

    def test_ldrd_y_ldm_sin_alinear_y_ldr_si(self):
        for orden in ('ldrd r2, r3, [r0]', 'ldm r0, {r2, r3}', 'strd r2, r3, [r0]', 'stm r0, {r2, r3}'):
            self.falla(
                f'unsigned x[4]; int main(void) {{ ENSAMBLADOR("ldr r0, =x+2\\n {orden}" ::: "r0", "r2", "r3"); return 0; }}',
                'necesita una dirección múltiplo de cuatro',
            )
        cpu = self.cargar(
            'unsigned x[2] = {0x33221100, 0x77665544}, y;'
            'int main(void) { ENSAMBLADOR("ldr r0, =x+1\\n ldr r1, [r0]\\n str r1, [%0]" :: "r"(&y) : "r0", "r1", "memory");'
            'for (;;) {} }'
        )
        cpu.andar(100)
        self.assertEqual(self.valor('y'), 0x44332211)

    def test_la_coma_flotante_sin_encender(self):
        self.falla(self.FLOTANTE % '', 'sin haberla encendido en CPACR', orden=self.DURA)

    def test_encendida_funciona_y_una_excepcion_despues_no_se_sabe_hacer(self):
        cpu = self.cargar(self.FLOTANTE % 'PERMITIR(0); R32(0xE000ED88) |= 0xFu << 20', orden=self.DURA)
        cpu.andar(200)
        self.assertEqual(self.valor('y'), 0x40400000)
        cpu.pedir(0)
        with self.assertRaisesRegex(LimiteDelArnes, '26 palabras en vez de 8'):
            cpu.andar(1)

    def test_instrucciones_de_otros_procesadores(self):
        for codigo in ('.inst.w 0xe8d10faf', '.inst.w 0xfac1f281', '.inst.n 0xde00'):
            self.falla(
                f'unsigned x; int main(void) {{ ENSAMBLADOR("ldr r1, =x\\n {codigo}" ::: "r0", "r1"); for (;;) {{}} }}',
                'una instrucción que no existe en un Cortex-M4',
            )

    def test_saltar_sin_el_bit_de_thumb_y_parar_sin_depurador(self):
        self.falla(
            'int main(void) { ENSAMBLADOR("ldr r0, =0x08000100\\n bx r0" ::: "r0"); for (;;) {} }', 'sin el bit de Thumb'
        )
        self.falla('int main(void) { ENSAMBLADOR("bkpt #0"); for (;;) {} }', 'un bkpt sin que haya un depurador')
        # Solo vuelven de una excepción bx, pop y las que cargan el PC de memoria.
        cpu = self.cargar(
            '__attribute__((naked)) void al_irq0(void) { ENSAMBLADOR("mov pc, lr"); }'
            'int main(void) { PERMITIR(0); for (;;) {} }'
        )
        cpu.andar(100)
        cpu.pedir(0)
        with self.assertRaisesRegex(ErrorDelPrograma, 'salta a una dirección en la que no hay código, en 0x0800'):
            cpu.andar(100)


class LoQueElArnesNoSabe(ConPrograma):
    def test_se_para_y_dice_que_es_cosa_suya(self):
        for que, dice in (
            ('R32(0x42420310) = 1', 'no hay bit-banding'),
            ('(void)R32(0xE0001004)', 'lee 0xe0001004 en 0x.*del DWT, que cuenta ciclos'),
            ('R32(0xE000ED94) = 1', 'escribe en 0xe000ed94.*de la MPU'),
            ('R32(0xE000ED10) = 4', 'cambia 0xe000ed10.*del sueño profundo'),
            ('R32(0xE000ED0C) = 0x05FA0004', 'pide reiniciarse'),
        ):
            with self.subTest(que):
                self.falla(f'int main(void) {{ {que}; for (;;) {{}} }}', dice, LimiteDelArnes)

    def test_un_guion_puede_hacer_de_ese_registro(self):
        cpu = self.cargar('volatile unsigned ciclos; int main(void) { ciclos = R32(0xE0001004); for (;;) {} }')
        cpu.poner_palabra(0xE0001004, 0)
        cpu.al_leer.append(lambda c, donde, _: c.poner_palabra(donde, 1234) if donde == 0xE0001004 else None)
        cpu.andar(100)
        self.assertEqual(self.valor('ciclos'), 1234)

    def test_un_guion_puede_hacer_de_un_fallo_y_el_programa_lo_borra(self):
        cpu = self.cargar(
            """
            volatile unsigned motivo, despues;
            void al_fallar(void) { motivo = R32(0xE000ED28); R32(0xE000ED28) = 1u << 9; despues = R32(0xE000ED28); }
            int main(void) { ENSAMBLADOR("cpsid i"); for (;;) {} }
            """
        )
        cpu.andar(100)
        cpu.poner_palabra(0xE000ED28, 0x8200)
        cpu.pendientes.add(HARDFAULT)
        cpu.andar(50)
        self.assertEqual((self.valor('motivo'), self.valor('despues')), (0x8200, 0x8000))

    def test_pedir_por_programa_una_interrupcion_que_no_existe_no_hace_nada(self):
        cpu = self.cargar('int main(void) { R32(0xE000EF00) = 300; for (;;) {} }')
        cpu.andar(100)
        self.assertEqual(cpu.pendientes, set())

    def test_los_registros_que_si_tiene_empiezan_como_en_el_chip(self):
        cpu = self.cargar('int main(void) { return 0; }')
        self.assertEqual([cpu.palabra(0xE000ED00), cpu.palabra(0xE000ED14)], [0x410FC240, 0x200])

    def test_reiniciar_lo_deja_todo_como_al_principio(self):
        cpu = self.cargar(f'int main(void) {{ PERMITIR(0); ENSAMBLADOR("cpsid i"); {Privilegios.SIN}; for (;;) {{}} }}')
        cpu.andar(100)
        cpu.pedir(0)
        cpu.reiniciar()
        self.assertEqual((cpu.pendientes, cpu.permitidas, cpu.instrucciones), (set(), set(), 0))
        self.assertEqual((cpu.leer(a.UC_ARM_REG_PRIMASK), cpu.leer(a.UC_ARM_REG_CONTROL)), (0, 0))


class LoQueNoSePuedeCargar(ConPrograma):
    def test_otro_archivo(self):
        ruta = os.path.join(self.carpeta, 'nota.txt')
        with open(ruta, 'w', encoding='utf-8') as archivo:
            archivo.write('hola')
        with self.assertRaisesRegex(ErrorDelPrograma, 'no es un ejecutable ELF de 32 bits para ARM'):
            CortexM4(ruta)

    def test_andar_sin_reiniciar(self):
        self.cargar('int main(void) { return 0; }')
        cpu = CortexM4(os.path.join(self.carpeta, 'programa.elf'))
        with self.assertRaisesRegex(ErrorDelPrograma, r'reiniciar\(\) antes'):
            cpu.andar()


if __name__ == '__main__':
    unittest.main()
