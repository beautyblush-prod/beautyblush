export function slugify(text: string) {
  return text
    .toLowerCase()
    .trim()
    .replace(/&/g, 'and')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

// +923001234567, 00923001234567 and 0300 1234567 all become 03001234567
export const normalizePhone = (value: string) => value.replace(/\D/g, '').replace(/^(0092|92)(?=3)/, '0');
