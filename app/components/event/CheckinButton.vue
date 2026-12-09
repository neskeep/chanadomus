<script setup lang="ts">
/**
 * Botón de entrada de un invitado en la pantalla de portería.
 * Genérico: la etiqueta llega por prop ("Entrada" la primera vez, "Volver a entrar"
 * en una reentrada) y el estado de carga lo decide quien lo usa. No conoce al invitado
 * ni llama al servidor.
 */
import { LogIn, Loader2 } from 'lucide-vue-next'

interface Props {
  label: string
  /** Nombre accesible completo, para distinguir los botones de una lista (empieza por la etiqueta visible). */
  ariaLabel?: string
  busy?: boolean
}

withDefaults(defineProps<Props>(), { ariaLabel: undefined, busy: false })

const emit = defineEmits<{
  click: []
}>()
</script>

<template>
  <Button
    class="shrink-0 bg-emerald-600 text-white hover:bg-emerald-700"
    :aria-label="ariaLabel"
    :disabled="busy"
    @click="emit('click')"
  >
    <Loader2 v-if="busy" class="mr-1.5 size-4 animate-spin" />
    <LogIn v-else class="mr-1.5 size-4" />
    {{ label }}
  </Button>
</template>
