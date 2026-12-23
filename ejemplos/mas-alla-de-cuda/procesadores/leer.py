"""Lo que dice Vulkan de cada procesador de esta máquina, en una tabla."""

from pathlib import Path

CLASES = {"DISCRETE_GPU": "GPU aparte", "INTEGRATED_GPU": "GPU en el procesador", "CPU": "CPU"}

aparatos = []
for linea in Path("vulkaninfo.txt").read_text().splitlines():
    if linea.startswith("GPU"):
        aparatos.append({})
    else:
        nombre, valor = linea.split("=")
        aparatos[-1][nombre.strip()] = valor.strip()

print(f"{'':42}{'qué es':22}{'subgrupo':>9}{'puede ser':>12}{'grupo':>7}{'memoria':>9}")
for a in aparatos:
    clase = CLASES[a["deviceType"].removeprefix("PHYSICAL_DEVICE_TYPE_")]
    menor, mayor = a["minSubgroupSize"], a["maxSubgroupSize"]
    entre = menor if menor == mayor else f"{menor} o {mayor}"
    memoria = int(a["maxComputeSharedMemorySize"]) // 1024
    print(
        f"{a['deviceName']:42}{clase:22}{a['subgroupSize']:>9}{entre:>12}"
        f"{a['maxComputeWorkGroupInvocations']:>7}{memoria:>5} KiB"
    )
