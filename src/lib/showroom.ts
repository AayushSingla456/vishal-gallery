export const showroom = {
  phone: "+917015786709",
  address: "6, Aryasamaj Road, Nehru Ground, NIT, Faridabad, Haryana 121001",
  whatsapp: null,
  hours: null,
};
export function formatPhone(phone: string) {
  return phone.replace(/^(\+91)(\d{5})(\d{5})$/, "$1 $2 $3");
}
