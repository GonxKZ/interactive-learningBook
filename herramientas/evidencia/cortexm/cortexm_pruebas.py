"""Programas de Cortex-M4 de verdad, para comprobar el arnés: «cortexm cortexm_pruebas.py». Los lanza Vitest."""

import os
import shutil
import subprocess
import tempfile
import unittest

from cortexm import FLASH, R, SRAM, CortexM4, ErrorDelPrograma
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

# La tabla lleva los vectores que usan las pruebas. Las que no definen un manejador se quedan con uno que no hace nada.
ARRANQUE = """
extern unsigned datos[], fin_datos[], carga[], bss[], fin_bss[], pila[];
int main(void);
#define FLOJO __attribute__((weak))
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
    pila, reinicio, [11] = al_svc, [14] = al_pendsv, [15] = al_systick, [16] = al_irq0, [19] = al_irq3,
};
"""

ORDEN = (
    'clang --target=thumbv7em-none-eabi -mcpu=cortex-m4 -mfloat-abi=soft -std=c23 -O1 -ffreestanding -nostdlib '
    '-Wall -Wextra -Werror -fuse-ld=lld -Wl,-T,enlazado.ld arranque.c main.c -o programa.elf'
)


class ConPrograma(unittest.TestCase):
    def setUp(self):
        self.carpeta = tempfile.mkdtemp(prefix='estratos-cortexm-')
        self.addCleanup(shutil.rmtree, self.carpeta)

    def cargar(self, codigo, **opciones):
        for nombre, texto in (('enlazado.ld', ENLAZADO), ('arranque.c', ARRANQUE), ('main.c', codigo)):
            with open(os.path.join(self.carpeta, nombre), 'w', encoding='utf-8') as archivo:
                archivo.write(texto)
        subprocess.run(ORDEN.split(), cwd=self.carpeta, check=True)
        cpu = CortexM4(os.path.join(self.carpeta, 'programa.elf'), **opciones)
        cpu.reiniciar()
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
            int main(void) { for (;;) __asm__ volatile("nop"); }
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
            int main(void) { __asm__ volatile("sub sp, #4"); for (;;) __asm__ volatile("nop"); }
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

    def test_con_primask_esperan_y_despues_entra_primero_la_de_numero_mas_bajo(self):
        cpu = self.cargar(
            """
            volatile unsigned orden[4], cuantas;
            void al_pendsv(void) { orden[cuantas++] = 14; }
            void al_irq0(void) { orden[cuantas++] = 16; }
            void al_irq3(void) { orden[cuantas++] = 19; }
            volatile int abre;
            int main(void) {
                __asm__ volatile("cpsid i");
                *(volatile unsigned *)0xE000ED04 = 1u << 28;
                while (!abre) {}
                __asm__ volatile("cpsie i");
                for (;;) {}
            }
            """
        )
        cpu.andar(100)
        cpu.pedir(3)
        cpu.pedir(0)
        cpu.andar(100)
        self.assertEqual(cpu.palabra(cpu.simbolos['cuantas']), 0)
        cpu.poner_palabra(cpu.simbolos['abre'], 1)
        cpu.andar(200)
        self.assertEqual([cpu.palabra(cpu.simbolos['orden'] + 4 * i) for i in range(3)], [16, 19, 14])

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
        cpu = self.cargar('int main(void) { for (;;) {} }')
        cpu.pedir(1)
        with self.assertRaisesRegex(ErrorDelPrograma, 'la excepción 17 no tiene manejador'):
            cpu.andar(100)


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
