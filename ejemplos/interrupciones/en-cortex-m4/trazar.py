"""Saca las trazas de esta carpeta siguiendo los programas instrucción a instrucción.

Uso: PYTHONPATH=<carpeta de cortexm.py> python trazar.py <carpeta con los .elf> <carpeta donde dejar las trazas>
Unicorn ejecuta las instrucciones. De entrar y salir de las excepciones, del reloj y de las prioridades se encarga
cortexm.py. De poner CFSR y BFAR y saltar a HardFault, este archivo.
"""
import contextlib
import struct
import sys

from capstone import CS_ARCH_ARM, CS_MODE_MCLASS, CS_MODE_THUMB, Cs
from unicorn import arm_const as a
from cortexm import SYSTICK, CortexM4, ErrorDelPrograma

elfs, destino = sys.argv[1:3]
cs = Cs(CS_ARCH_ARM, CS_MODE_THUMB | CS_MODE_MCLASS)
APILADAS = ["r0", "r1", "r2", "r3", "r12", "lr", "pc", "xpsr"]
SR, DR, PR, BSRR = 0x40013800, 0x40013804, 0x40010414, 0x40011010
EXTI0, USART1, HARDFAULT = 6, 37, 3


def instruccion(cpu, d):
    i = next(cs.disasm(bytes(cpu.uc.mem_read(d, 4)), d))
    return f"{i.mnemonic} {i.op_str}".strip(), i.size


def abrir(nombre):
    cpu = CortexM4(f"{elfs}/{nombre}.elf")
    cpu.reiniciar()
    return cpu


def en_main(nombre):
    """El programa recién llegado a main, y las direcciones de sus instrucciones."""
    cpu = abrir(nombre)
    d = cpu.simbolos["main"] & ~1
    cpu.andar(hasta=d)
    lugares = []
    while not lugares or instruccion(cpu, lugares[-1])[0] != "bx lr":
        lugares.append(d)
        d += instruccion(cpu, d)[1]
    return cpu, lugares


def reg(cpu, nombre):
    return cpu.leer(getattr(a, f"UC_ARM_REG_{nombre.upper()}"))


def en_cada_hueco(nombre):
    print(f"{'la interrupción se pide antes de':36}{'entra tras':12}total")
    _, lugares = en_main(nombre)
    for k, lugar in enumerate(lugares):
        cpu, _ = en_main(nombre)
        cpu.andar(k)
        cpu.pendientes.add(SYSTICK)
        antes, entradas = cpu.instrucciones, []
        manejador = cpu.simbolos["SysTick_Handler"] & ~1
        cpu.al_ejecutar.append(lambda c, d, t: entradas.append(c.instrucciones - 1) if d == manejador else None)
        cpu.andar(100)
        total = cpu.palabra(cpu.simbolos["total"])
        print(f"{instruccion(cpu, lugar)[0]:36}{entradas[0] - antes:<12}{total}{'' if total == 2 else '   falta una'}")


def ver(cpu, con_lugar="siguiente instrucción, en"):
    print("  " + "  ".join(f"{r}={reg(cpu, r):08x}" for r in ("r0", "r1", "r2", "r3", "sp")))
    pc = cpu.siguiente & ~1
    print(f"  {con_lugar} {pc:08x}: {instruccion(cpu, pc)[0]}")


def entrada():
    cpu, lugares = en_main("contar")
    cpu.andar(3)
    print("El programa acaba de leer total. Registros:")
    ver(cpu)
    cpu.pendientes.add(SYSTICK)
    cpu._entrar_si_toca()
    sp = reg(cpu, "sp")
    print("\nEntra SysTick. En la pila hay ocho palabras más:")
    for i, nombre in enumerate(APILADAS):
        print(f"  {sp + 4 * i:08x}  {cpu.palabra(sp + 4 * i):08x}  {nombre}")
    print(f"  sp={sp:08x}  lr={reg(cpu, 'lr'):08x}")
    print("\nEl manejador, instrucción a instrucción:")
    while True:
        pc = cpu.siguiente & ~1
        texto = instruccion(cpu, pc)[0]
        print(f"  {pc:08x}  {texto}")
        cpu.andar(1)
        if texto == "bx lr":
            break
    print("\nbx lr salta a fffffff9 y las ocho palabras vuelven a su sitio:")
    ver(cpu, "sigue en")
    print(f"  y en la memoria, total vale {cpu.palabra(cpu.simbolos['total'])}")


def superbucle(guion, final):
    """guion: [(instrucción, letra o None si es el botón)]"""
    cpu = abrir("superbucle")
    pantalla = cpu.simbolos["pantalla"]
    hechos = []
    apuntar = lambda texto: hechos.append((cpu.instrucciones, texto))

    def escribe(_, d, _t, v):
        if d == PR:
            apuntar("  entra EXTI0 y deja una nota")
        elif d == BSRR:
            apuntar("    el bucle enciende la luz")
        elif d == DR:
            apuntar(f"    el bucle manda «{chr(v)}»")
        elif d == cpu.simbolos["perdidas"] and cpu.activa:
            apuntar("    la cola está llena y se pierde")
        elif d == pantalla and cpu.instrucciones > 1500:
            apuntar("    el bucle empieza a dibujar")
        elif d == pantalla + 255 and cpu.instrucciones > 1500:
            apuntar("    termina de dibujar")

    manejador = cpu.simbolos["USART1_IRQHandler"] & ~1
    cpu.al_escribir.append(escribe)
    cpu.al_ejecutar.append(lambda _, d, t: apuntar("  entra USART1 y recoge la letra") if d == manejador else None)
    for cuando, letra in guion:
        cpu.andar(cuando - cpu.instrucciones)
        if letra is None:
            apuntar("alguien pulsa el botón")
            cpu.pedir(EXTI0)
        else:
            apuntar(f"llega «{letra}»")
            cpu.poner_palabra(DR, ord(letra))
            cpu.pedir(USART1)
    cpu.andar(final - cpu.instrucciones)
    print("instrucción  qué ocurre")
    for n, texto in hechos:
        print(f"{n:11}  {texto}")
    print(f"\nletras perdidas: {cpu.palabra(cpu.simbolos['perdidas'])}")


def fallo():
    cpu = abrir("fallo")
    vistas = []
    cpu.al_ejecutar.append(lambda c, d, t: vistas.append(d))
    try:
        cpu.andar(10_000)
    except RuntimeError:
        pass
    culpable = vistas[-1]
    # Lo que haría el procesador: apuntar el motivo y la dirección, apilar y saltar a HardFault.
    cpu.sistema |= {0xE000ED28: 0x8200, 0xE000ED38: reg(cpu, "r3")}
    print(f"{culpable:08x}  {instruccion(cpu, culpable)[0]}   lee una dirección en la que no hay nada")
    cpu.siguiente = culpable
    cpu.pendientes = {HARDFAULT}
    cpu.andar(200)
    for nombre in ("motivo", "direccion", "culpable"):
        print(f"{nombre:9} = 0x{cpu.palabra(cpu.simbolos[nombre]):08x}")


def al_dormirse(nombre):
    """Una letra que llega antes de cada instrucción, desde que main empieza a dar vueltas hasta que se duerme."""
    print(f"{'la letra llega antes de':26}la respuesta sale")
    cpu, k, final = en_marcha(nombre), 0, "ya dormido"
    while True:
        cpu = en_marcha(nombre)
        cpu.andar(k)
        dormido = cpu.duerme is not None
        antes, salidas = cpu.instrucciones, []
        cpu.al_escribir.append(lambda c, d, _t, _v: salidas.append(c.instrucciones - antes) if d == DR else None)
        donde = final if dormido else instruccion(cpu, cpu.siguiente & ~1)[0]
        cpu.poner_palabra(DR, ord("a"))
        cpu.pedir(USART1)
        with contextlib.suppress(ErrorDelPrograma):  # se ha vuelto a dormir y nadie más va a llamar
            cpu.andar(200)
        print(f"{donde:26}{f'a las {salidas[0]} instrucciones' if salidas else 'nunca: se ha dormido con la letra dentro'}")
        if dormido:
            break
        k += 1


def en_marcha(nombre):
    """El programa en la instrucción que hay detrás de dar permiso al puerto serie."""
    cpu = abrir(nombre)
    dado = []
    cpu.al_escribir.append(lambda _c, d, _t, _v: dado.append(d) if d == 0xE000E104 else None)
    while not dado:
        cpu.andar(1)
    cpu.al_escribir.clear()
    return cpu


DESAHOGADO = [(600, None), (700, "h"), (760, "o"), (820, "l"), (880, "a")]
OCUPADO = [(2350, None)] + [(2400 + 90 * i, letra) for i, letra in enumerate("abcdefghi")]
for nombre, hacer in {
    "contar": lambda: en_cada_hueco("contar"),
    "protegido": lambda: en_cada_hueco("contar-protegido"),
    "entrada": entrada,
    "desahogado": lambda: superbucle(DESAHOGADO, 1200),
    "ocupado": lambda: superbucle(OCUPADO, 3710),
    "fallo": fallo,
    "dormir": lambda: al_dormirse("dormir"),
    "dormir-protegido": lambda: al_dormirse("dormir-protegido"),
}.items():
    with open(f"{destino}/traza-{nombre}.txt", "w") as f, contextlib.redirect_stdout(f):
        hacer()
