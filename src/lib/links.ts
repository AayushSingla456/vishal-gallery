export function wa(
  phone: string | null,
  text = "Hello Vishal Gallery, I would like to enquire about your furniture.",
) {
  return phone
    ? "https://wa.me/" +
        phone.replace("+", "") +
        "?text=" +
        encodeURIComponent(text)
    : undefined;
}
export function directions(address: string) {
  return (
    "https://www.google.com/maps/search/?api=1&query=" +
    encodeURIComponent(address)
  );
}
export function price(p: number | null) {
  return p === null
    ? "Ask price"
    : new Intl.NumberFormat("en-IN", {
        currency: "INR",
        style: "currency",
        minimumFractionDigits: 0,
      }).format(p / 100);
}
