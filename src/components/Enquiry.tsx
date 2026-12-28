"use client";
import { useState } from "react";
import Link from "next/link";
export default function Enquiry({
  product,
  variant,
}: {
  product?: string;
  variant?: string;
}) {
  const [message, set] = useState("");
  return (
    <form
      className="enquiry"
      onSubmit={async (e) => {
        e.preventDefault();
        const form = e.currentTarget;
        set("Sending…");
        try {
          const r = await fetch("/api/enquiries", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              ...Object.fromEntries(new FormData(form)),
              product,
              variant,
            }),
          });
          if (r.ok) {
            form.reset();
            set("Thank you. Your enquiry has been received.");
          } else
            set(
              r.status === 429
                ? "Please wait 15 minutes before trying again."
                : r.status === 400
                  ? "Check your name and phone number."
                  : "Unable to save. Please call the showroom.",
            );
        } catch {
          set("Connection lost. Please call to confirm receipt.");
        }
      }}
    >
      <h2>Enquire with us</h2>
      <label>
        Your name
        <input
          required
          minLength={2}
          maxLength={120}
          name="name"
          autoComplete="name"
        />
      </label>
      <label>
        Phone number
        <input
          type="tel"
          required
          name="phone"
          autoComplete="tel"
          maxLength={22}
        />
      </label>
      <label>
        Message
        <textarea name="message" maxLength={3000} rows={3} />
      </label>
      <input hidden name="website" tabIndex={-1} autoComplete="off" />
      <small>
        We use these details to respond to your enquiry.{" "}
        <Link href="/privacy-policy">Privacy policy</Link>
      </small>
      <button className="action" disabled={message === "Sending…"}>
        Send enquiry ↗
      </button>
      <p role="status">{message}</p>
    </form>
  );
}
