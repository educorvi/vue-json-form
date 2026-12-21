<script setup lang="ts">
const emit = defineEmits<{
    delete: [];
}>();
</script>

<template>
    <SettingsSection
        :title="$t('settings.otherSettings')"
        :description="$t('settings.otherSettingsDescription')"
        icon="ph:dots-three-circle"
    >
        <div class="d-flex align-items-center justify-content-between gap-3">
            <div>
                <h6 class="fw-semibold mb-1">
                    {{ $t('settings.deleteFormTitle') }}
                </h6>
                <p class="small text-secondary mb-0">
                    {{ $t('settings.deleteFormDescription') }}
                </p>
            </div>
            <BButton
                variant="outline-danger"
                size="sm"
                class="text-nowrap"
                @click="emit('delete')"
            >
                <Icon name="ph:trash" :size="16" class="me-1" />
                {{ $t('forms.delete.title') }}
            </BButton>
        </div>
    </SettingsSection>
</template>
