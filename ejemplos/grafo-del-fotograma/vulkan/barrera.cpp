#include <algorithm>
#include <array>
#include <cstddef>
#include <string>
#include <string_view>

#include "maquina.hpp"

constexpr std::uint32_t ANCHO = 1920, ALTO = 1080;
constexpr VkImageUsageFlags USOS = VK_IMAGE_USAGE_COLOR_ATTACHMENT_BIT |
                                   VK_IMAGE_USAGE_SAMPLED_BIT |
                                   VK_IMAGE_USAGE_TRANSFER_SRC_BIT;

std::string con_espacios(std::uint64_t n) {
    std::string s = std::to_string(n);
    if (s.size() < 5) return s;
    for (std::size_t i = s.size(); i > 3;) s.insert(i -= 3, "\u202f");
    return s;
}

// El de un pase de geometría acabado y otro de luces que va a leer el color.
// region: barrera
void de_pintar_a_leer(VkCommandBuffer ordenes, VkImage color) {
    VkImageMemoryBarrier b{};
    b.sType = VK_STRUCTURE_TYPE_IMAGE_MEMORY_BARRIER;
    b.srcAccessMask = VK_ACCESS_COLOR_ATTACHMENT_WRITE_BIT;
    b.dstAccessMask = VK_ACCESS_SHADER_READ_BIT;
    b.oldLayout = VK_IMAGE_LAYOUT_COLOR_ATTACHMENT_OPTIMAL;
    b.newLayout = VK_IMAGE_LAYOUT_SHADER_READ_ONLY_OPTIMAL;
    b.srcQueueFamilyIndex = VK_QUEUE_FAMILY_IGNORED;
    b.dstQueueFamilyIndex = VK_QUEUE_FAMILY_IGNORED;
    b.image = color;
    b.subresourceRange = {VK_IMAGE_ASPECT_COLOR_BIT, 0, 1, 0, 1};

    vkCmdPipelineBarrier(ordenes,
                         VK_PIPELINE_STAGE_COLOR_ATTACHMENT_OUTPUT_BIT,
                         VK_PIPELINE_STAGE_FRAGMENT_SHADER_BIT,
                         0, 0, nullptr, 0, nullptr, 1, &b);
}
// endregion

// La del ejercicio: de pintar el mapa de sombras a leerlo.
// region: sombras
void de_sombras_a_luz(VkCommandBuffer ordenes, VkImage mapa) {
    VkImageMemoryBarrier b{};
    b.sType = VK_STRUCTURE_TYPE_IMAGE_MEMORY_BARRIER;
    b.srcAccessMask = VK_ACCESS_DEPTH_STENCIL_ATTACHMENT_WRITE_BIT;
    b.dstAccessMask = VK_ACCESS_SHADER_READ_BIT;
    b.oldLayout = VK_IMAGE_LAYOUT_DEPTH_STENCIL_ATTACHMENT_OPTIMAL;
    b.newLayout = VK_IMAGE_LAYOUT_SHADER_READ_ONLY_OPTIMAL;
    b.srcQueueFamilyIndex = VK_QUEUE_FAMILY_IGNORED;
    b.dstQueueFamilyIndex = VK_QUEUE_FAMILY_IGNORED;
    b.image = mapa;
    b.subresourceRange = {VK_IMAGE_ASPECT_DEPTH_BIT, 0, 1, 0, 1};

    vkCmdPipelineBarrier(ordenes,
                         VK_PIPELINE_STAGE_EARLY_FRAGMENT_TESTS_BIT |
                             VK_PIPELINE_STAGE_LATE_FRAGMENT_TESTS_BIT,
                         VK_PIPELINE_STAGE_FRAGMENT_SHADER_BIT,
                         0, 0, nullptr, 0, nullptr, 1, &b);
}
// endregion

struct Lado {
    VkPipelineStageFlags etapa;
    VkAccessFlags acceso;
    VkImageLayout forma;
};
constexpr Lado NADA{VK_PIPELINE_STAGE_TOP_OF_PIPE_BIT, 0,
                    VK_IMAGE_LAYOUT_UNDEFINED};
constexpr Lado PINTAR{VK_PIPELINE_STAGE_COLOR_ATTACHMENT_OUTPUT_BIT,
                      VK_ACCESS_COLOR_ATTACHMENT_WRITE_BIT,
                      VK_IMAGE_LAYOUT_COLOR_ATTACHMENT_OPTIMAL};
constexpr Lado LEER{VK_PIPELINE_STAGE_FRAGMENT_SHADER_BIT,
                    VK_ACCESS_SHADER_READ_BIT,
                    VK_IMAGE_LAYOUT_SHADER_READ_ONLY_OPTIMAL};
constexpr Lado COPIAR{VK_PIPELINE_STAGE_TRANSFER_BIT,
                      VK_ACCESS_TRANSFER_READ_BIT,
                      VK_IMAGE_LAYOUT_TRANSFER_SRC_OPTIMAL};
constexpr VkImageSubresourceRange ENTERA{VK_IMAGE_ASPECT_COLOR_BIT, 0, 1, 0, 1};

void barrera(VkCommandBuffer o, VkImage cual, Lado antes, Lado luego,
             VkImageAspectFlags parte = VK_IMAGE_ASPECT_COLOR_BIT) {
    VkImageMemoryBarrier b{.sType = VK_STRUCTURE_TYPE_IMAGE_MEMORY_BARRIER};
    b.srcAccessMask = antes.acceso;
    b.dstAccessMask = luego.acceso;
    b.oldLayout = antes.forma;
    b.newLayout = luego.forma;
    b.srcQueueFamilyIndex = b.dstQueueFamilyIndex = VK_QUEUE_FAMILY_IGNORED;
    b.image = cual;
    b.subresourceRange = ENTERA;
    b.subresourceRange.aspectMask = parte;
    vkCmdPipelineBarrier(o, antes.etapa, luego.etapa, 0, 0, nullptr, 0, nullptr,
                         1, &b);
}

// Un pase que pinta la imagen entera de un color. Le da igual lo que hubiera.
void pinta(const Maquina& m, VkImage cual, VkImageView vista, float tono,
           Lado antes = NADA) {
    antes.forma = VK_IMAGE_LAYOUT_UNDEFINED;
    barrera(m.ordenes, cual, antes, PINTAR);
    VkRenderingAttachmentInfo destino{
        .sType = VK_STRUCTURE_TYPE_RENDERING_ATTACHMENT_INFO};
    destino.imageView = vista;
    destino.imageLayout = VK_IMAGE_LAYOUT_COLOR_ATTACHMENT_OPTIMAL;
    destino.loadOp = VK_ATTACHMENT_LOAD_OP_CLEAR;
    destino.storeOp = VK_ATTACHMENT_STORE_OP_STORE;
    destino.clearValue.color = {{tono, tono, tono, 1}};
    VkRenderingInfo ri{.sType = VK_STRUCTURE_TYPE_RENDERING_INFO};
    ri.renderArea.extent = {ANCHO, ALTO};
    ri.layerCount = 1;
    ri.colorAttachmentCount = 1;
    ri.pColorAttachments = &destino;
    vkCmdBeginRendering(m.ordenes, &ri);
    vkCmdEndRendering(m.ordenes);
}

void copia(const Maquina& m, VkImage de, VkBuffer a, VkDeviceSize en,
           VkImageAspectFlags parte = VK_IMAGE_ASPECT_COLOR_BIT) {
    VkBufferImageCopy cual{};
    cual.bufferOffset = en;
    cual.imageSubresource = {parte, 0, 0, 1};
    cual.imageExtent = {ANCHO, ALTO, 1};
    vkCmdCopyImageToBuffer(m.ordenes, de, VK_IMAGE_LAYOUT_TRANSFER_SRC_OPTIMAL,
                           a, 1, &cual);
}

VkImageView vista_de(const Maquina& m, VkImage cual, VkFormat formato,
                     VkImageAspectFlags parte = VK_IMAGE_ASPECT_COLOR_BIT) {
    VkImageViewCreateInfo ci{.sType = VK_STRUCTURE_TYPE_IMAGE_VIEW_CREATE_INFO};
    ci.image = cual;
    ci.viewType = VK_IMAGE_VIEW_TYPE_2D;
    ci.format = formato;
    ci.subresourceRange = ENTERA;
    ci.subresourceRange.aspectMask = parte;
    VkImageView nueva{};
    exige(vkCreateImageView(m.d, &ci, nullptr, &nueva), "vista");
    return nueva;
}

// Un búfer que la CPU puede mirar.
struct Salida {
    const Maquina& m;
    VkBuffer bufer{};
    VkDeviceMemory memoria{};
    const std::uint8_t* datos{};

    Salida(const Maquina& maquina, VkDeviceSize bytes) : m{maquina} {
        VkBufferCreateInfo ci{.sType = VK_STRUCTURE_TYPE_BUFFER_CREATE_INFO};
        ci.size = bytes;
        ci.usage = VK_BUFFER_USAGE_TRANSFER_DST_BIT;
        exige(vkCreateBuffer(m.d, &ci, nullptr, &bufer), "búfer");
        VkMemoryRequirements pide{};
        vkGetBufferMemoryRequirements(m.d, bufer, &pide);
        memoria = m.reserva(pide.size, pide.memoryTypeBits,
                            VK_MEMORY_PROPERTY_HOST_VISIBLE_BIT |
                                VK_MEMORY_PROPERTY_HOST_COHERENT_BIT);
        exige(vkBindBufferMemory(m.d, bufer, memoria, 0), "búfer en su sitio");
        void* donde = nullptr;
        exige(vkMapMemory(m.d, memoria, 0, VK_WHOLE_SIZE, 0, &donde), "mirar");
        datos = static_cast<const std::uint8_t*>(donde);
    }
    Salida(const Salida&) = delete;
    ~Salida() {
        vkDestroyBuffer(m.d, bufer, nullptr);
        vkFreeMemory(m.d, memoria, nullptr);
    }
};

VkFence valla_de(const Maquina& m) {
    VkFenceCreateInfo ci{.sType = VK_STRUCTURE_TYPE_FENCE_CREATE_INFO};
    VkFence nueva{};
    exige(vkCreateFence(m.d, &ci, nullptr, &nueva), "valla");
    return nueva;
}

void tamanos(const Maquina& m) {
    struct Una {
        std::string_view nombre;
        VkFormat formato;
        std::uint32_t ancho, alto, bytes;
        VkImageUsageFlags usos;
    };
    const VkImageUsageFlags z = VK_IMAGE_USAGE_DEPTH_STENCIL_ATTACHMENT_BIT |
                                VK_IMAGE_USAGE_SAMPLED_BIT;
    const std::array<Una, 4> unas{{
        {"profundidad", VK_FORMAT_D32_SFLOAT, ANCHO, ALTO, 4, z},
        {"color", VK_FORMAT_R8G8B8A8_UNORM, ANCHO, ALTO, 4, USOS},
        {"oclusión", VK_FORMAT_R8_UNORM, ANCHO, ALTO, 1, USOS},
        {"luz", VK_FORMAT_R16G16B16A16_SFLOAT, ANCHO, ALTO, 8, USOS},
    }};
    std::println("{:<13}{:>14}{:>14}{:>13}", "", "sus píxeles", "pide",
                 "alineada a");
    for (const Una& u : unas) {
        const VkImage i = m.imagen(u.formato, u.ancho, u.alto, u.usos);
        VkMemoryRequirements pide{};
        vkGetImageMemoryRequirements(m.d, i, &pide);
        std::println("{:<13}{:>14}{:>14}{:>13}", u.nombre,
                     con_espacios(std::uint64_t{u.ancho} * u.alto * u.bytes),
                     con_espacios(pide.size), pide.alignment);
        vkDestroyImage(m.d, i, nullptr);
    }
}

void compartir(const Maquina& m) {
    constexpr VkDeviceSize BYTES = VkDeviceSize{ANCHO} * ALTO * 4;
    const VkFormat formato = VK_FORMAT_R8G8B8A8_UNORM;
    // region: juntas
    const VkImage una = m.imagen(formato, ANCHO, ALTO, USOS);
    const VkImage otra = m.imagen(formato, ANCHO, ALTO, USOS);
    VkMemoryRequirements pide{};
    vkGetImageMemoryRequirements(m.d, una, &pide);
    const VkDeviceMemory sitio =
        m.reserva(pide.size, pide.memoryTypeBits, 0);
    exige(vkBindImageMemory(m.d, una, sitio, 0), "una");
    exige(vkBindImageMemory(m.d, otra, sitio, 0), "otra");
    // endregion
    const VkImageView va = vista_de(m, una, formato);
    const VkImageView vb = vista_de(m, otra, formato);

    const Salida salida{m, 3 * BYTES};

    m.empieza();
    pinta(m, una, va, 0.2f);
    de_pintar_a_leer(m.ordenes, una);
    barrera(m.ordenes, una, LEER, COPIAR);
    copia(m, una, salida.bufer, 0);
    // La segunda estrena la memoria de la primera cuando se ha copiado.
    VkMemoryBarrier hereda{.sType = VK_STRUCTURE_TYPE_MEMORY_BARRIER};
    hereda.dstAccessMask = VK_ACCESS_COLOR_ATTACHMENT_WRITE_BIT;
    vkCmdPipelineBarrier(m.ordenes, VK_PIPELINE_STAGE_TRANSFER_BIT,
                         VK_PIPELINE_STAGE_COLOR_ATTACHMENT_OUTPUT_BIT, 0, 1,
                         &hereda, 0, nullptr, 0, nullptr);
    pinta(m, otra, vb, 0.8f);
    barrera(m.ordenes, otra, PINTAR, COPIAR);
    copia(m, otra, salida.bufer, BYTES);
    copia(m, una, salida.bufer, 2 * BYTES);
    const VkFence valla = valla_de(m);
    m.manda(valla);
    exige(vkWaitForFences(m.d, 1, &valla, VK_TRUE, UINT64_MAX), "esperar");

    const auto tono = [&](int cual) {
        const auto* p = salida.datos + std::size_t(cual) * BYTES;
        return std::all_of(p, p + BYTES,
                           [&](std::uint8_t v) { return v == *p || v == 255; })
                   ? int{*p}
                   : -1;
    };
    std::println("la primera, recién pintada             {}", tono(0));
    std::println("la segunda, en el mismo sitio          {}", tono(1));
    std::println("la primera, después de la segunda      {}", tono(2));

    vkDestroyFence(m.d, valla, nullptr);
    for (const VkImageView v : {va, vb}) vkDestroyImageView(m.d, v, nullptr);
    for (const VkImage i : {una, otra}) vkDestroyImage(m.d, i, nullptr);
    vkFreeMemory(m.d, sitio, nullptr);
}

// Un mapa de sombras vacío, pintado como profundidad y copiado fuera.
void sombras(const Maquina& m) {
    constexpr VkDeviceSize BYTES = VkDeviceSize{ANCHO} * ALTO * 4;
    const VkFormat formato = VK_FORMAT_D32_SFLOAT;
    const VkImage mapa = m.imagen(formato, ANCHO, ALTO,
                                  VK_IMAGE_USAGE_DEPTH_STENCIL_ATTACHMENT_BIT |
                                      VK_IMAGE_USAGE_SAMPLED_BIT |
                                      VK_IMAGE_USAGE_TRANSFER_SRC_BIT);
    VkMemoryRequirements pide{};
    vkGetImageMemoryRequirements(m.d, mapa, &pide);
    const VkDeviceMemory sitio = m.reserva(pide.size, pide.memoryTypeBits, 0);
    exige(vkBindImageMemory(m.d, mapa, sitio, 0), "mapa en su sitio");
    const VkImageView vista =
        vista_de(m, mapa, formato, VK_IMAGE_ASPECT_DEPTH_BIT);
    const Salida salida{m, BYTES};

    m.empieza();
    barrera(m.ordenes, mapa, NADA,
            {VK_PIPELINE_STAGE_EARLY_FRAGMENT_TESTS_BIT |
                 VK_PIPELINE_STAGE_LATE_FRAGMENT_TESTS_BIT,
             VK_ACCESS_DEPTH_STENCIL_ATTACHMENT_WRITE_BIT,
             VK_IMAGE_LAYOUT_DEPTH_STENCIL_ATTACHMENT_OPTIMAL},
            VK_IMAGE_ASPECT_DEPTH_BIT);
    VkRenderingAttachmentInfo destino{
        .sType = VK_STRUCTURE_TYPE_RENDERING_ATTACHMENT_INFO};
    destino.imageView = vista;
    destino.imageLayout = VK_IMAGE_LAYOUT_DEPTH_STENCIL_ATTACHMENT_OPTIMAL;
    destino.loadOp = VK_ATTACHMENT_LOAD_OP_CLEAR;
    destino.storeOp = VK_ATTACHMENT_STORE_OP_STORE;
    destino.clearValue.depthStencil = {0.25f, 0};
    VkRenderingInfo ri{.sType = VK_STRUCTURE_TYPE_RENDERING_INFO};
    ri.renderArea.extent = {ANCHO, ALTO};
    ri.layerCount = 1;
    ri.pDepthAttachment = &destino;
    vkCmdBeginRendering(m.ordenes, &ri);
    vkCmdEndRendering(m.ordenes);
    de_sombras_a_luz(m.ordenes, mapa);
    barrera(m.ordenes, mapa, LEER, COPIAR, VK_IMAGE_ASPECT_DEPTH_BIT);
    copia(m, mapa, salida.bufer, 0, VK_IMAGE_ASPECT_DEPTH_BIT);
    const VkFence valla = valla_de(m);
    m.manda(valla);
    exige(vkWaitForFences(m.d, 1, &valla, VK_TRUE, UINT64_MAX), "esperar");

    float una = 0;
    std::memcpy(&una, salida.datos, sizeof una);
    std::println("{}", una == 0.25f ? "el mapa se lee después de pintarlo"
                                    : "el mapa no es el que se pintó");
    vkDestroyFence(m.d, valla, nullptr);
    vkDestroyImageView(m.d, vista, nullptr);
    vkDestroyImage(m.d, mapa, nullptr);
    vkFreeMemory(m.d, sitio, nullptr);
}

void valla(const Maquina& m) {
    const VkFormat formato = VK_FORMAT_R8G8B8A8_UNORM;
    const VkImage i = m.imagen(formato, ANCHO, ALTO, USOS);
    VkMemoryRequirements pide{};
    vkGetImageMemoryRequirements(m.d, i, &pide);
    const VkDeviceMemory sitio = m.reserva(pide.size, pide.memoryTypeBits, 0);
    exige(vkBindImageMemory(m.d, i, sitio, 0), "imagen en su sitio");
    const VkImageView v = vista_de(m, i, formato);
    m.empieza();
    for (int n = 0; n < 500; ++n) pinta(m, i, v, 0.5f, n > 0 ? PINTAR : NADA);
    // region: valla
    const VkFence valla = valla_de(m);
    const auto como_va = [&] {
        const bool ya = vkGetFenceStatus(m.d, valla) == VK_SUCCESS;
        return ya ? "ha acabado" : "no ha acabado";
    };
    m.manda(valla);
    std::println("nada más mandar 500 pases    {}", como_va());
    vkWaitForFences(m.d, 1, &valla, VK_TRUE, UINT64_MAX);
    std::println("después de esperar           {}", como_va());
    // endregion
    vkDestroyFence(m.d, valla, nullptr);
    vkDestroyImageView(m.d, v, nullptr);
    vkDestroyImage(m.d, i, nullptr);
    vkFreeMemory(m.d, sitio, nullptr);
}

// region: cuenta
// Un trabajo que empieza cuando la cuenta llega a `desde`. Cuando acaba, la
// cuenta pasa a `hasta`.
void manda(const Maquina& m, VkSemaphore cuenta, std::uint64_t desde,
           std::uint64_t hasta) {
    VkTimelineSemaphoreSubmitInfo numeros{
        .sType = VK_STRUCTURE_TYPE_TIMELINE_SEMAPHORE_SUBMIT_INFO};
    numeros.waitSemaphoreValueCount = 1;
    numeros.pWaitSemaphoreValues = &desde;
    numeros.signalSemaphoreValueCount = 1;
    numeros.pSignalSemaphoreValues = &hasta;

    const VkPipelineStageFlags todo = VK_PIPELINE_STAGE_ALL_COMMANDS_BIT;
    VkSubmitInfo si{.sType = VK_STRUCTURE_TYPE_SUBMIT_INFO};
    si.pNext = &numeros;
    si.waitSemaphoreCount = 1;
    si.pWaitSemaphores = &cuenta;
    si.pWaitDstStageMask = &todo;
    si.signalSemaphoreCount = 1;
    si.pSignalSemaphores = &cuenta;
    exige(vkQueueSubmit(m.cola, 1, &si, nullptr), "mandar");
}
// endregion

void cuenta(const Maquina& m) {
    VkSemaphoreTypeCreateInfo clase{
        .sType = VK_STRUCTURE_TYPE_SEMAPHORE_TYPE_CREATE_INFO};
    clase.semaphoreType = VK_SEMAPHORE_TYPE_TIMELINE;
    VkSemaphoreCreateInfo ci{.sType = VK_STRUCTURE_TYPE_SEMAPHORE_CREATE_INFO};
    ci.pNext = &clase;
    VkSemaphore s{};
    exige(vkCreateSemaphore(m.d, &ci, nullptr, &s), "semáforo");

    const auto vale = [&] {
        std::uint64_t n = 0;
        exige(vkGetSemaphoreCounterValue(m.d, s, &n), "mirar la cuenta");
        return n;
    };
    const auto espera = [&](std::uint64_t n) {
        VkSemaphoreWaitInfo wi{.sType = VK_STRUCTURE_TYPE_SEMAPHORE_WAIT_INFO};
        wi.semaphoreCount = 1;
        wi.pSemaphores = &s;
        wi.pValues = &n;
        exige(vkWaitSemaphores(m.d, &wi, UINT64_MAX), "esperar");
    };
    const auto pon = [&](std::uint64_t n) {
        VkSemaphoreSignalInfo si{
            .sType = VK_STRUCTURE_TYPE_SEMAPHORE_SIGNAL_INFO};
        si.semaphore = s;
        si.value = n;
        exige(vkSignalSemaphore(m.d, &si), "poner la cuenta");
    };
    // region: tres
    std::println("recién creado                 {:>2}", vale());
    manda(m, s, 0, 1);
    manda(m, s, 1, 2);
    manda(m, s, 10, 11);  // el 10 no lo pone ningún trabajo
    espera(2);
    std::println("la CPU ha esperado al 2       {:>2}", vale());
    pon(10);
    espera(11);
    std::println("ha puesto un 10 y espera al 11 {}", vale());
    // endregion
    vkDestroySemaphore(m.d, s, nullptr);
}

void campos() {
    using B = VkImageMemoryBarrier;
    std::println("sType                 {:>2}", offsetof(B, sType));
    std::println("pNext                 {:>2}", offsetof(B, pNext));
    std::println("srcAccessMask         {:>2}", offsetof(B, srcAccessMask));
    std::println("dstAccessMask         {:>2}", offsetof(B, dstAccessMask));
    std::println("oldLayout             {:>2}", offsetof(B, oldLayout));
    std::println("newLayout             {:>2}", offsetof(B, newLayout));
    std::println("srcQueueFamilyIndex   {:>2}", offsetof(B, srcQueueFamilyIndex));
    std::println("dstQueueFamilyIndex   {:>2}", offsetof(B, dstQueueFamilyIndex));
    std::println("image                 {:>2}", offsetof(B, image));
    std::println("subresourceRange      {:>2}", offsetof(B, subresourceRange));
    std::println("entera                {:>2} bytes", sizeof(B));
}

int main(int cuantos, char** palabras) {
    const std::string_view que = cuantos > 1 ? palabras[1] : "";
    if (que == "campos") return campos(), 0;
    const Maquina m;
    if (que == "tamanos") tamanos(m);
    if (que == "compartir") compartir(m);
    if (que == "sombras") sombras(m);
    if (que == "valla") valla(m);
    if (que == "cuenta") cuenta(m);
}
