// Lo que hay que preparar antes de poder dar una orden a Vulkan: un
// dispositivo, una cola y un búfer donde se graban las órdenes.
#pragma once
#include <cstdint>
#include <cstdlib>
#include <cstring>
#include <print>
#include <span>
#include <vector>

#include "vulkan.h"

inline void exige(VkResult r, const char* que) {
    if (r == VK_SUCCESS) return;
    std::println("{}: error {}", que, static_cast<int>(r));
    std::exit(1);
}

struct Maquina {
    VkInstance instancia{};
    VkPhysicalDevice gpu{};
    VkDevice d{};
    VkQueue cola{};
    VkCommandPool fondo{};
    VkCommandBuffer ordenes{};
    VkPhysicalDeviceMemoryProperties memorias{};

    Maquina() {
        VkApplicationInfo quien{.sType = VK_STRUCTURE_TYPE_APPLICATION_INFO};
        quien.apiVersion = VK_API_VERSION_1_3;
        VkInstanceCreateInfo ci{.sType = VK_STRUCTURE_TYPE_INSTANCE_CREATE_INFO};
        ci.pApplicationInfo = &quien;
        exige(vkCreateInstance(&ci, nullptr, &instancia), "instancia");
        std::uint32_t una = 1;
        const VkResult hay = vkEnumeratePhysicalDevices(instancia, &una, &gpu);
        if (hay != VK_INCOMPLETE) exige(hay, "tarjetas");
        vkGetPhysicalDeviceMemoryProperties(gpu, &memorias);

        const float prioridad = 1;
        VkDeviceQueueCreateInfo dq{
            .sType = VK_STRUCTURE_TYPE_DEVICE_QUEUE_CREATE_INFO};
        dq.queueCount = 1;
        dq.pQueuePriorities = &prioridad;
        VkPhysicalDeviceVulkan13Features nuevas{
            .sType = VK_STRUCTURE_TYPE_PHYSICAL_DEVICE_VULKAN_1_3_FEATURES};
        nuevas.dynamicRendering = VK_TRUE;
        VkPhysicalDeviceTimelineSemaphoreFeatures cuentan{
            .sType =
                VK_STRUCTURE_TYPE_PHYSICAL_DEVICE_TIMELINE_SEMAPHORE_FEATURES};
        cuentan.timelineSemaphore = VK_TRUE;
        nuevas.pNext = &cuentan;
        VkDeviceCreateInfo dc{.sType = VK_STRUCTURE_TYPE_DEVICE_CREATE_INFO};
        dc.pNext = &nuevas;
        dc.queueCreateInfoCount = 1;
        dc.pQueueCreateInfos = &dq;
        exige(vkCreateDevice(gpu, &dc, nullptr, &d), "dispositivo");
        vkGetDeviceQueue(d, 0, 0, &cola);

        VkCommandPoolCreateInfo cp{
            .sType = VK_STRUCTURE_TYPE_COMMAND_POOL_CREATE_INFO};
        exige(vkCreateCommandPool(d, &cp, nullptr, &fondo), "fondo");
        VkCommandBufferAllocateInfo cb{
            .sType = VK_STRUCTURE_TYPE_COMMAND_BUFFER_ALLOCATE_INFO};
        cb.commandPool = fondo;
        cb.commandBufferCount = 1;
        exige(vkAllocateCommandBuffers(d, &cb, &ordenes), "órdenes");
    }
    Maquina(const Maquina&) = delete;
    ~Maquina() {
        vkDeviceWaitIdle(d);
        vkDestroyCommandPool(d, fondo, nullptr);
        vkDestroyDevice(d, nullptr);
        vkDestroyInstance(instancia, nullptr);
    }

    VkImage imagen(VkFormat formato, std::uint32_t ancho, std::uint32_t alto,
                   VkImageUsageFlags usos) const {
        VkImageCreateInfo ci{.sType = VK_STRUCTURE_TYPE_IMAGE_CREATE_INFO};
        ci.imageType = VK_IMAGE_TYPE_2D;
        ci.format = formato;
        ci.extent = {ancho, alto, 1};
        ci.mipLevels = ci.arrayLayers = 1;
        ci.samples = VK_SAMPLE_COUNT_1_BIT;
        ci.tiling = VK_IMAGE_TILING_OPTIMAL;
        ci.usage = usos;
        VkImage nueva{};
        exige(vkCreateImage(d, &ci, nullptr, &nueva), "imagen");
        return nueva;
    }

    VkDeviceMemory reserva(VkDeviceSize bytes, std::uint32_t de_cuales,
                           VkMemoryPropertyFlags que_sea) const {
        for (std::uint32_t i = 0; i < memorias.memoryTypeCount; ++i) {
            const auto suyas = memorias.memoryTypes[i].propertyFlags;
            if (!(de_cuales >> i & 1) || (suyas & que_sea) != que_sea) continue;
            VkMemoryAllocateInfo ai{
                .sType = VK_STRUCTURE_TYPE_MEMORY_ALLOCATE_INFO};
            ai.allocationSize = bytes;
            ai.memoryTypeIndex = i;
            VkDeviceMemory nueva{};
            exige(vkAllocateMemory(d, &ai, nullptr, &nueva), "memoria");
            return nueva;
        }
        std::println("no hay memoria de esa clase");
        std::exit(1);
    }

    void empieza() const {
        VkCommandBufferBeginInfo bi{
            .sType = VK_STRUCTURE_TYPE_COMMAND_BUFFER_BEGIN_INFO};
        exige(vkBeginCommandBuffer(ordenes, &bi), "empezar a grabar");
    }
    void manda(VkFence valla) const {
        exige(vkEndCommandBuffer(ordenes), "acabar de grabar");
        VkSubmitInfo si{.sType = VK_STRUCTURE_TYPE_SUBMIT_INFO};
        si.commandBufferCount = 1;
        si.pCommandBuffers = &ordenes;
        exige(vkQueueSubmit(cola, 1, &si, valla), "mandar");
    }
};
