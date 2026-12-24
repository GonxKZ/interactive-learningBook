#!/bin/sh
# Con esto se tomó vulkaninfo.txt. Se quedan solo las líneas que lee leer.py: las demás llevan los
# identificadores de cada tarjeta. No se ejecuta con los demás, porque necesita ver las dos GPU.
vulkaninfo 2> /dev/null | grep -E \
    '^GPU[0-9]+:|deviceName  |deviceType  |maxComputeSharedMemorySize|maxComputeWorkGroupInvocations|subgroupSize  |(min|max)SubgroupSize  '
