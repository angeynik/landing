import { reactive } from 'vue';

export const leadModal = reactive({ open: false, type: 'consultation', title: '', subtitle: '', source: '' });

export function openLead({ type = 'consultation', title = 'Бесплатная консультация', subtitle = '', source = '' } = {}) {
  Object.assign(leadModal, { open: true, type, title, subtitle, source });
}

export function closeLead() {
  leadModal.open = false;
}
