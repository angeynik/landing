import { reactive } from 'vue';

export const leadModal = reactive({ open: false, type: 'consultation', title: '', subtitle: '', source: '', extra: {} });

export function openLead({ type = 'consultation', title = 'Бесплатная консультация', subtitle = '', source = '', extra = {} } = {}) {
  Object.assign(leadModal, { open: true, type, title, subtitle, source, extra });
}

export function closeLead() {
  leadModal.open = false;
}
